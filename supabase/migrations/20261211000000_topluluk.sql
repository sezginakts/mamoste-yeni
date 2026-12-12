-- Öğretmen topluluğu (2026-12-11, kullanıcı kararı; DENEME — yalnız deneme sunucusuna uygulanır):
--   * YALNIZ ÖĞRETMENLER (giriş yapmış, teachers tablosunda kaydı olan hesap). Öğrenci ve veli hesapsız (anon) olduğu
--     için hiçbir fonksiyonu çalıştıramaz, hiçbir tabloyu okuyamaz.
--   * İki pano: "zumre" = aynı okul (MEB kurum kodu) + aynı branş; "brans" = Türkiye'deki aynı branşın bütün öğretmenleri.
--   * Yalnız YAZI. Resim / video / dosya yok; bağlantı (http, www) kabul edilmez.
--   * Tek resim istisnası: öğretmenin PROFİL FOTOĞRAFI — yalnız öğretmenler görür (Storage "topluluk-foto", özel kova).
--     Öğrencinin gördüğü öğretmen avatarı (teachers.avatar, emoji) DEĞİŞMEZ.
--   * App Store 1.2 (kullanıcı içeriği): kurallar kabul edilmeden yazılamaz, uygunsuz söz süzgeci, mesaj ve profil
--     BİLDİR (3 farklı öğretmen bildirince mesaj gizlenir / fotoğraf kalkar), ENGELLE (engellenenin mesajları görünmez).
-- Yalnız EKLEME: yayındaki 1.0.x/1.1.x hiçbir şeyini değiştirmez. Tablolara doğrudan erişim yok, her şey fonksiyonlarla.

create table if not exists public.topluluk_profil (
  user_id uuid primary key references auth.users(id) on delete cascade,
  okul_kodu text check (okul_kodu is null or okul_kodu ~ '^[0-9]{3,8}$'),
  okul_adi text check (okul_adi is null or char_length(okul_adi) <= 120),
  foto text check (foto is null or char_length(foto) <= 200),
  kurallar_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.topluluk_mesaj (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kanal text not null check (kanal in ('zumre', 'brans')),
  brans text not null check (char_length(brans) between 1 and 40),
  okul_kodu text,
  metin text not null check (char_length(metin) between 1 and 1000),
  gizli boolean not null default false,
  created_at timestamptz not null default now(),
  check (kanal = 'brans' or okul_kodu is not null)
);
create index if not exists topluluk_mesaj_akis_idx on public.topluluk_mesaj (kanal, brans, okul_kodu, created_at desc);

-- Bildirim: mesaj ya da profil (fotoğraf / ad). Aynı öğretmen aynı şeyi bir kez bildirir.
create table if not exists public.topluluk_bildirim (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mesaj_id uuid references public.topluluk_mesaj(id) on delete cascade,
  hedef_user uuid references auth.users(id) on delete cascade,
  neden text check (neden is null or char_length(neden) <= 200),
  created_at timestamptz not null default now(),
  check ((mesaj_id is null) <> (hedef_user is null))
);
create unique index if not exists topluluk_bildirim_mesaj_uq on public.topluluk_bildirim (user_id, mesaj_id) where mesaj_id is not null;
create unique index if not exists topluluk_bildirim_profil_uq on public.topluluk_bildirim (user_id, hedef_user) where hedef_user is not null;

create table if not exists public.topluluk_engel (
  user_id uuid not null references auth.users(id) on delete cascade,
  engellenen uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, engellenen),
  check (user_id <> engellenen)
);

alter table public.topluluk_profil enable row level security;
alter table public.topluluk_mesaj enable row level security;
alter table public.topluluk_bildirim enable row level security;
alter table public.topluluk_engel enable row level security;
revoke all on public.topluluk_profil, public.topluluk_mesaj, public.topluluk_bildirim, public.topluluk_engel from anon, authenticated;

-- Çağıran öğretmen mi? (giriş yapmış + teachers kaydı var). Değilse hata.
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
  return u;
end $$;

-- Uygunsuz söz süzgeci (küçük, kaba sözler; tam liste değil — bildirim asıl güvence).
create or replace function public.topluluk_uygunsuz(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(coalesce(p, '')) ~ '\m(amk|amq|orospu|orosbu|piç|siktir|sikerim|sikeyim|sik|yarrak|göt|pezevenk|ibne|kahpe|kaltak|amcık|amcik|şerefsiz|serefsiz)\M';
$$;

-- Benim profilim (okul + fotoğraf + kurallar).
create or replace function public.topluluk_benim()
returns table (okul_kodu text, okul_adi text, foto text, kurallar boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  return query
    select p.okul_kodu, p.okul_adi, p.foto, p.kurallar_at is not null
    from public.topluluk_profil p where p.user_id = u;
end $$;

-- Okul (zümre için) ve fotoğraf. p_foto: kovadaki yol, "<kullanıcı kimliği>/..." olmalı; boş = fotoğraf yok.
create or replace function public.topluluk_profil_kaydet(p_okul_kodu text, p_okul_adi text, p_foto text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  f text := nullif(btrim(coalesce(p_foto, '')), '');
begin
  if f is not null and split_part(f, '/', 1) <> u::text then
    raise exception 'Geçersiz fotoğraf.' using errcode = 'P0001';
  end if;
  insert into public.topluluk_profil (user_id, okul_kodu, okul_adi, foto, updated_at)
  values (u, nullif(btrim(coalesce(p_okul_kodu, '')), ''), nullif(left(btrim(coalesce(p_okul_adi, '')), 120), ''), f, now())
  on conflict (user_id) do update
    set okul_kodu = excluded.okul_kodu, okul_adi = excluded.okul_adi, foto = excluded.foto, updated_at = now();
end $$;

create or replace function public.topluluk_kurallari_kabul()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  insert into public.topluluk_profil (user_id, kurallar_at) values (u, now())
  on conflict (user_id) do update set kurallar_at = now();
end $$;

-- Akış: en yeni üstte. Zümrede çağıranın okul kodu kullanılır (okul seçilmemişse hata 'okul-yok').
-- Gizlenen, benim bildirdiğim ve benim engellediğim / beni engellemiş öğretmenin mesajları gelmez.
create or replace function public.topluluk_akis(p_kanal text, p_brans text, p_once timestamptz default null, p_limit int default 50)
returns table (id uuid, user_id uuid, ad text, avatar text, foto text, okul_adi text, metin text, created_at timestamptz, benim boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  kod text;
begin
  if p_kanal = 'zumre' then
    select p.okul_kodu into kod from public.topluluk_profil p where p.user_id = u;
    if kod is null then
      raise exception 'okul-yok' using errcode = 'P0001';
    end if;
  elsif p_kanal <> 'brans' then
    raise exception 'Geçersiz pano.' using errcode = 'P0001';
  end if;
  return query
    select m.id, m.user_id, t.display_name, t.avatar, pr.foto, pr.okul_adi, m.metin, m.created_at, m.user_id = u
    from public.topluluk_mesaj m
    join public.teachers t on t.id = m.user_id
    left join public.topluluk_profil pr on pr.user_id = m.user_id
    where m.kanal = p_kanal
      and m.brans = p_brans
      and (p_kanal = 'brans' or m.okul_kodu = kod)
      and not m.gizli
      and (p_once is null or m.created_at < p_once)
      and not exists (select 1 from public.topluluk_engel e where (e.user_id = u and e.engellenen = m.user_id) or (e.user_id = m.user_id and e.engellenen = u))
      and not exists (select 1 from public.topluluk_bildirim b where b.user_id = u and b.mesaj_id = m.id)
    order by m.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;

create or replace function public.topluluk_yaz(p_kanal text, p_brans text, p_metin text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  pr public.topluluk_profil;
  m text := btrim(coalesce(p_metin, ''));
  yeni uuid;
begin
  select * into pr from public.topluluk_profil p where p.user_id = u;
  if pr.kurallar_at is null then
    raise exception 'Önce topluluk kurallarını kabul et.' using errcode = 'P0001';
  end if;
  if p_kanal not in ('zumre', 'brans') then
    raise exception 'Geçersiz pano.' using errcode = 'P0001';
  end if;
  if p_kanal = 'zumre' and pr.okul_kodu is null then
    raise exception 'okul-yok' using errcode = 'P0001';
  end if;
  if char_length(m) < 1 or char_length(m) > 1000 then
    raise exception 'Mesaj 1–1000 karakter olmalı.' using errcode = 'P0001';
  end if;
  if m ~* '(https?://|www\.)' then
    raise exception 'Toplulukta bağlantı paylaşılamaz.' using errcode = 'P0001';
  end if;
  if public.topluluk_uygunsuz(m) then
    raise exception 'Mesajda uygunsuz bir söz var.' using errcode = 'P0001';
  end if;
  perform public.check_rate('topluluk:' || u::text, 20, 600);
  insert into public.topluluk_mesaj (user_id, kanal, brans, okul_kodu, metin)
  values (u, p_kanal, p_brans, case when p_kanal = 'zumre' then pr.okul_kodu end, m)
  returning topluluk_mesaj.id into yeni;
  return yeni;
end $$;

create or replace function public.topluluk_sil(p_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  delete from public.topluluk_mesaj m where m.id = p_id and m.user_id = u;
end $$;

-- Mesaj bildir: 3 farklı öğretmen bildirince mesaj herkesten gizlenir. Bildiren artık o mesajı görmez.
create or replace function public.topluluk_bildir(p_mesaj uuid, p_neden text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  insert into public.topluluk_bildirim (user_id, mesaj_id, neden) values (u, p_mesaj, left(p_neden, 200))
  on conflict do nothing;
  if (select count(*) from public.topluluk_bildirim b where b.mesaj_id = p_mesaj) >= 3 then
    update public.topluluk_mesaj set gizli = true where id = p_mesaj;
  end if;
end $$;

-- Profil (fotoğraf / ad) bildir: 3 farklı öğretmen bildirince fotoğraf kalkar.
create or replace function public.topluluk_profil_bildir(p_user uuid, p_neden text)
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
  insert into public.topluluk_bildirim (user_id, hedef_user, neden) values (u, p_user, left(p_neden, 200))
  on conflict do nothing;
  if (select count(*) from public.topluluk_bildirim b where b.hedef_user = p_user) >= 3 then
    update public.topluluk_profil set foto = null where user_id = p_user;
  end if;
end $$;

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
end $$;

create or replace function public.topluluk_engel_kaldir(p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  delete from public.topluluk_engel e where e.user_id = u and e.engellenen = p_user;
end $$;

create or replace function public.topluluk_engellediklerim()
returns table (user_id uuid, ad text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  return query
    select e.engellenen, t.display_name from public.topluluk_engel e left join public.teachers t on t.id = e.engellenen
    where e.user_id = u order by e.created_at desc;
end $$;

revoke all on function public.topluluk_ogretmen(), public.topluluk_uygunsuz(text), public.topluluk_benim(),
  public.topluluk_profil_kaydet(text, text, text), public.topluluk_kurallari_kabul(),
  public.topluluk_akis(text, text, timestamptz, int), public.topluluk_yaz(text, text, text), public.topluluk_sil(uuid),
  public.topluluk_bildir(uuid, text), public.topluluk_profil_bildir(uuid, text), public.topluluk_engelle(uuid),
  public.topluluk_engel_kaldir(uuid), public.topluluk_engellediklerim() from public, anon;
grant execute on function public.topluluk_benim(), public.topluluk_profil_kaydet(text, text, text), public.topluluk_kurallari_kabul(),
  public.topluluk_akis(text, text, timestamptz, int), public.topluluk_yaz(text, text, text), public.topluluk_sil(uuid),
  public.topluluk_bildir(uuid, text), public.topluluk_profil_bildir(uuid, text), public.topluluk_engelle(uuid),
  public.topluluk_engel_kaldir(uuid), public.topluluk_engellediklerim() to authenticated;

-- Profil fotoğrafı kovası: özel (herkese açık bağlantı yok), en çok 1 MB, yalnız resim.
-- Okuma: yalnız öğretmenler. Yazma: öğretmen yalnız kendi klasörüne ("<kullanıcı kimliği>/...").
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('topluluk-foto', 'topluluk-foto', false, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "topluluk foto: ogretmen okur" on storage.objects for select to authenticated
  using (bucket_id = 'topluluk-foto' and exists (select 1 from public.teachers t where t.id = auth.uid()));
create policy "topluluk foto: kendi klasorune yukler" on storage.objects for insert to authenticated
  with check (bucket_id = 'topluluk-foto' and (storage.foldername(name))[1] = auth.uid()::text
              and exists (select 1 from public.teachers t where t.id = auth.uid()));
create policy "topluluk foto: kendi dosyasini gunceller" on storage.objects for update to authenticated
  using (bucket_id = 'topluluk-foto' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "topluluk foto: kendi dosyasini siler" on storage.objects for delete to authenticated
  using (bucket_id = 'topluluk-foto' and (storage.foldername(name))[1] = auth.uid()::text);
