-- Öğretmen topluluğu — mağaza (App Store 1.2, Google Play kullanıcı içeriği) için moderasyon (2026-12-11).
--   * ENGELLE de moderatöre kayıt bırakır: engelleme bir profil bildirimi olarak topluluk_bildirim'e düşer (neden 'Engelledi').
--   * Moderatör komutları — UYGULAMADAN ÇAĞRILAMAZ (anon / authenticated yetkisi yok); yalnız Supabase SQL düzenleyicisinden
--     (postgres) çalıştırılır:
--       select * from public.topluluk_mod_bildirimler();            -- son bildirimler, içerikleriyle
--       select public.topluluk_mod_mesaj_kaldir('<mesaj id>', 'neden');   -- pano ya da sohbet mesajını kaldırır
--       select public.topluluk_mod_cikar('<kullanıcı id>', 'neden');      -- öğretmeni topluluktan çıkarır (yasak)
--       select public.topluluk_mod_yasak_kaldir('<kullanıcı id>');
--   * Yasaklı öğretmen topluluğa hiç erişemez (topluluk_ogretmen hata verir), profili gizlenir, pano mesajları silinir,
--     fotoğrafı profilden kalkar (kovadaki dosya panelden silinir: Storage → topluluk-foto → <kullanıcı id>).
--   * Her moderatör işlemi topluluk_mod_islem'e yazılır (kaldırılan metnin kopyasıyla), EN ÇOK 1 YIL (gizlilik politikası;
--     eskiler her mesaj kaldırmada silinir); kullanıcı kimliği yalnız metin olarak tutulur.
-- Yalnız topluluk fonksiyonları; yayındaki 1.0.x/1.1.x bunları kullanmaz.

alter table public.topluluk_profil
  add column if not exists yasakli_at timestamptz,
  add column if not exists yasak_neden text check (yasak_neden is null or char_length(yasak_neden) <= 300);

create table if not exists public.topluluk_mod_islem (
  id uuid primary key default gen_random_uuid(),
  islem text not null,
  hedef text,
  metin text,
  neden text,
  created_at timestamptz not null default now()
);
alter table public.topluluk_mod_islem enable row level security;
revoke all on public.topluluk_mod_islem from anon, authenticated;

-- Topluluğa giriş: öğretmen + yasaklı değil.
create or replace function public.topluluk_ogretmen()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := auth.uid();
begin
  if u is null or not exists (select 1 from public.teachers t where t.id = u) then
    raise exception 'Topluluk yalnız giriş yapmış öğretmenler içindir.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.topluluk_profil p where p.user_id = u and p.yasakli_at is not null) then
    raise exception 'Topluluk kurallarına uyulmadığı için topluluk erişimin kaldırıldı.' using errcode = 'P0001';
  end if;
  return u;
end $$;

-- Engelle: engel + moderatöre kayıt.
create or replace function public.topluluk_engelle(p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  if p_user = u then return; end if;
  insert into public.topluluk_engel (user_id, engellenen) values (u, p_user) on conflict do nothing;
  insert into public.topluluk_bildirim (user_id, hedef_user, neden) values (u, p_user, 'Engelledi') on conflict do nothing;
end $$;

-- ---- Moderatör komutları (yalnız SQL düzenleyicisi) ----

create or replace function public.topluluk_mod_bildirimler(p_gun int default 30)
returns table (bildirim_id uuid, tarih timestamptz, bildiren uuid, bildiren_ad text, tur text, neden text,
               hedef_user uuid, hedef_ad text, icerik_id uuid, icerik text)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id, b.created_at, b.user_id, tb.display_name,
         case when b.mesaj_id is not null then 'pano' when b.dm_id is not null then 'sohbet' else 'profil' end,
         b.neden,
         coalesce(m.user_id, d.gonderen, b.hedef_user),
         th.display_name,
         coalesce(b.mesaj_id, b.dm_id),
         coalesce(m.metin, d.metin)
  from public.topluluk_bildirim b
  left join public.topluluk_mesaj m on m.id = b.mesaj_id
  left join public.topluluk_dm d on d.id = b.dm_id
  left join public.teachers tb on tb.id = b.user_id
  left join public.teachers th on th.id = coalesce(m.user_id, d.gonderen, b.hedef_user)
  where b.created_at > now() - make_interval(days => greatest(1, p_gun))
  order by b.created_at desc;
$$;

create or replace function public.topluluk_mod_mesaj_kaldir(p_id uuid, p_neden text default null)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  eski text;
begin
  delete from public.topluluk_mod_islem where created_at < now() - interval '1 year'; -- gizlilik: en çok 1 yıl
  delete from public.topluluk_mesaj where id = p_id returning metin into eski;
  if found then
    insert into public.topluluk_mod_islem (islem, hedef, metin, neden) values ('pano-kaldir', p_id::text, eski, p_neden);
    return 'Pano mesajı kaldırıldı.';
  end if;
  delete from public.topluluk_dm where id = p_id returning metin into eski;
  if found then
    insert into public.topluluk_mod_islem (islem, hedef, metin, neden) values ('sohbet-kaldir', p_id::text, eski, p_neden);
    return 'Sohbet mesajı kaldırıldı.';
  end if;
  return 'Mesaj bulunamadı.';
end $$;

create or replace function public.topluluk_mod_cikar(p_user uuid, p_neden text default null)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  n int;
begin
  insert into public.topluluk_profil (user_id) values (p_user) on conflict (user_id) do nothing;
  update public.topluluk_profil
     set yasakli_at = now(), yasak_neden = left(p_neden, 300), aktif = false, foto = null, updated_at = now()
   where user_id = p_user;
  delete from public.topluluk_mesaj where user_id = p_user;
  get diagnostics n = row_count;
  insert into public.topluluk_mod_islem (islem, hedef, metin, neden)
    values ('cikar', p_user::text, n || ' pano mesajı silindi', p_neden);
  return 'Öğretmen topluluktan çıkarıldı; ' || n || ' pano mesajı silindi. Fotoğraf dosyasını Storage → topluluk-foto → '
    || p_user::text || ' klasöründen sil.';
end $$;

create or replace function public.topluluk_mod_yasak_kaldir(p_user uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  update public.topluluk_profil set yasakli_at = null, yasak_neden = null, updated_at = now() where user_id = p_user;
  insert into public.topluluk_mod_islem (islem, hedef) values ('yasak-kaldir', p_user::text);
  return 'Yasak kaldırıldı (öğretmen isterse yeniden katılır).';
end $$;

revoke all on function public.topluluk_mod_bildirimler(int), public.topluluk_mod_mesaj_kaldir(uuid, text),
  public.topluluk_mod_cikar(uuid, text), public.topluluk_mod_yasak_kaldir(uuid) from public, anon, authenticated;
revoke all on function public.topluluk_ogretmen(), public.topluluk_engelle(uuid) from public, anon;
grant execute on function public.topluluk_engelle(uuid) to authenticated;
