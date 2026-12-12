-- Öğretmen topluluğu, 4. adım (2026-12-11, kullanıcı kararı): topluluk profili VARSAYILAN GİZLİ.
-- Öğretmen topluluğa ilk girdiğinde kimse onu görmez (üye listesi, profil, pano, sohbet). "Topluluğu aktif et" deyip
-- uyarı penceresini onaylayınca (bu aynı zamanda kuralların kabulüdür) profili öbür öğretmenlere görünür olur.
-- Aktif etmeyen öğretmen panoları okuyamaz, yazamaz, mesaj gönderemez / alamaz (gizliyken iz bırakmaz).
-- Sonra "Topluluktan çık" ile yeniden gizlenebilir: profili, mesajları ve sohbetleri öbürlerinden gizlenir (silinmez).
-- Yalnız topluluk fonksiyonları değişir; yayındaki 1.0.x/1.1.x bunları kullanmaz.

alter table public.topluluk_profil
  add column if not exists aktif boolean not null default false,
  add column if not exists aktif_at timestamptz;

create or replace function public.topluluk_aktif_mi(p uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.topluluk_profil p2 where p2.user_id = p and p2.aktif);
$$;

-- Çağıran öğretmen + aktif. Değilse 'aktif-degil'.
create or replace function public.topluluk_ogretmen_aktif()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  if not public.topluluk_aktif_mi(u) then
    raise exception 'aktif-degil' using errcode = 'P0001';
  end if;
  return u;
end $$;

-- Aktif et / gizle. Aktif etmek kuralların kabulüdür.
create or replace function public.topluluk_aktif_et(p_aktif boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  if coalesce(p_aktif, false) then
    insert into public.topluluk_profil (user_id, aktif, aktif_at, kurallar_at) values (u, true, now(), now())
    on conflict (user_id) do update set aktif = true, aktif_at = now(), kurallar_at = coalesce(public.topluluk_profil.kurallar_at, now()), updated_at = now();
  else
    update public.topluluk_profil set aktif = false, updated_at = now() where user_id = u;
  end if;
end $$;

drop function if exists public.topluluk_benim();
create or replace function public.topluluk_benim()
returns table (okul_kodu text, okul_adi text, il text, ilce text, brans text, foto text, kurallar boolean, mesaj_kapali boolean, aktif boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  return query
    select p.okul_kodu, p.okul_adi, p.il, p.ilce, p.brans, p.foto, p.kurallar_at is not null, p.mesaj_kapali, p.aktif
    from public.topluluk_profil p where p.user_id = u;
end $$;

-- Profil tam mı + aktif mi.
create or replace function public.topluluk_profilim_tam()
returns public.topluluk_profil
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  pr public.topluluk_profil;
begin
  select * into pr from public.topluluk_profil p where p.user_id = u;
  if pr.user_id is null or not pr.aktif then
    raise exception 'aktif-degil' using errcode = 'P0001';
  end if;
  if pr.okul_kodu is null or pr.brans is null then
    raise exception 'profil-yok' using errcode = 'P0001';
  end if;
  return pr;
end $$;

-- Akış: yalnız aktif öğretmenlerin mesajları.
create or replace function public.topluluk_akis(p_kanal text, p_once timestamptz default null, p_limit int default 50)
returns table (id uuid, user_id uuid, ad text, avatar text, foto text, okul_adi text, ilce text, il text, brans text, metin text, created_at timestamptz, benim boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ben public.topluluk_profil := public.topluluk_profilim_tam();
begin
  if p_kanal not in ('okul', 'ilce', 'il', 'turkiye') then
    raise exception 'Geçersiz pano.' using errcode = 'P0001';
  end if;
  return query
    select m.id, m.user_id, t.display_name, t.avatar, pr.foto, pr.okul_adi, m.ilce, m.il, m.brans, m.metin, m.created_at, m.user_id = ben.user_id
    from public.topluluk_mesaj m
    join public.teachers t on t.id = m.user_id
    join public.topluluk_profil pr on pr.user_id = m.user_id and pr.aktif
    where m.kanal = p_kanal
      and (p_kanal = 'turkiye' or m.brans = ben.brans)
      and public.topluluk_ayni_yer(p_kanal, ben, m.okul_kodu, m.il, m.ilce)
      and not m.gizli
      and (p_once is null or m.created_at < p_once)
      and not public.topluluk_engelli(ben.user_id, m.user_id)
      and not exists (select 1 from public.topluluk_bildirim b where b.user_id = ben.user_id and b.mesaj_id = m.id)
    order by m.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;

-- Üyeler: yalnız aktifler.
create or replace function public.topluluk_uyeler(p_kanal text)
returns table (user_id uuid, ad text, avatar text, foto text, okul_adi text, ilce text, il text, brans text, benim boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ben public.topluluk_profil := public.topluluk_profilim_tam();
begin
  return query
    select p.user_id, t.display_name, t.avatar, p.foto, p.okul_adi, p.ilce, p.il, p.brans, p.user_id = ben.user_id
    from public.topluluk_profil p
    join public.teachers t on t.id = p.user_id
    where p.aktif
      and (p_kanal = 'turkiye' or p.brans = ben.brans)
      and p.okul_kodu is not null
      and p.brans is not null
      and public.topluluk_ayni_yer(p_kanal, ben, p.okul_kodu, p.il, p.ilce)
      and not public.topluluk_engelli(ben.user_id, p.user_id)
    order by (p.user_id = ben.user_id) desc, t.display_name nulls last
    limit 300;
end $$;

-- Bir öğretmenin profili: çağıran aktif olmalı; gizli (aktif olmayan) öğretmen bulunamaz (kendisi hariç).
create or replace function public.topluluk_uye(p_user uuid)
returns table (user_id uuid, ad text, avatar text, foto text, okul_adi text, ilce text, il text, brans text, mesaj_kapali boolean, engelledim boolean, engellendim boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
  ben_eng boolean := exists (select 1 from public.topluluk_engel e where e.user_id = u and e.engellenen = p_user);
  o_eng boolean := exists (select 1 from public.topluluk_engel e where e.user_id = p_user and e.engellenen = u);
begin
  return query
    select t.id, t.display_name,
           case when ben_eng or o_eng then null else t.avatar end,
           case when ben_eng or o_eng then null else p.foto end,
           case when ben_eng or o_eng then null else p.okul_adi end,
           case when ben_eng or o_eng then null else p.ilce end,
           case when ben_eng or o_eng then null else p.il end,
           case when ben_eng or o_eng then null else p.brans end,
           coalesce(p.mesaj_kapali, false), ben_eng, o_eng
    from public.teachers t join public.topluluk_profil p on p.user_id = t.id
    where t.id = p_user and (p.aktif or t.id = u);
end $$;

create or replace function public.topluluk_dm_gonder(p_alici uuid, p_metin text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
  m text := public.topluluk_metin_denetle(p_metin);
  yeni uuid;
begin
  if p_alici = u or not public.topluluk_aktif_mi(p_alici) then
    raise exception 'Bu öğretmene mesaj gönderilemez.' using errcode = 'P0001';
  end if;
  if public.topluluk_engelli(u, p_alici) then
    raise exception 'Bu öğretmenle mesajlaşamazsın.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.topluluk_profil p where p.user_id = p_alici and p.mesaj_kapali) then
    raise exception 'Bu öğretmen mesaja kapalı.' using errcode = 'P0001';
  end if;
  perform public.check_rate('topluluk-dm:' || u::text, 60, 600);
  insert into public.topluluk_dm (gonderen, alici, metin) values (u, p_alici, m) returning topluluk_dm.id into yeni;
  return yeni;
end $$;

-- Sohbetler: çağıran aktif; topluluktan çıkmış öğretmenle sohbet listede görünmez.
create or replace function public.topluluk_dm_sohbetler()
returns table (diger uuid, ad text, avatar text, foto text, son_metin text, son_at timestamptz, son_benim boolean, okunmamis int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
begin
  return query
    with k as (
      select case when d.gonderen = u then d.alici else d.gonderen end as o, d.*
      from public.topluluk_dm d
      where (d.gonderen = u or d.alici = u)
        and not exists (select 1 from public.topluluk_bildirim b where b.user_id = u and b.dm_id = d.id)
    ), son as (
      select distinct on (k.o) k.o, k.metin, k.created_at, k.gonderen = u as benim from k order by k.o, k.created_at desc
    )
    select s.o, t.display_name, t.avatar, p.foto, s.metin, s.created_at, s.benim,
           (select count(*)::int from k where k.o = s.o and k.alici = u and k.okundu_at is null)
    from son s
    join public.teachers t on t.id = s.o
    join public.topluluk_profil p on p.user_id = s.o and p.aktif
    where not public.topluluk_engelli(u, s.o)
    order by s.created_at desc;
end $$;

create or replace function public.topluluk_dm_mesajlar(p_diger uuid)
returns table (id uuid, benim boolean, metin text, created_at timestamptz, okundu boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
begin
  update public.topluluk_dm d set okundu_at = now() where d.alici = u and d.gonderen = p_diger and d.okundu_at is null;
  return query
    select x.id, x.benim, x.metin, x.created_at, x.okundu from (
      select d.id, d.gonderen = u as benim, d.metin, d.created_at, d.okundu_at is not null as okundu
      from public.topluluk_dm d
      where ((d.gonderen = u and d.alici = p_diger) or (d.gonderen = p_diger and d.alici = u))
        and not exists (select 1 from public.topluluk_bildirim b where b.user_id = u and b.dm_id = d.id)
      order by d.created_at desc
      limit 200
    ) x order by x.created_at;
end $$;

-- Okunmamış: gizliyken 0 (hata yok; başlıktaki rozet her durumda sorar).
create or replace function public.topluluk_dm_okunmamis()
returns int
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  if not public.topluluk_aktif_mi(u) then return 0; end if;
  return (select count(*)::int from public.topluluk_dm d
          where d.alici = u and d.okundu_at is null and public.topluluk_aktif_mi(d.gonderen) and not public.topluluk_engelli(u, d.gonderen));
end $$;

revoke all on function public.topluluk_aktif_mi(uuid), public.topluluk_ogretmen_aktif(), public.topluluk_aktif_et(boolean),
  public.topluluk_benim(), public.topluluk_profilim_tam(), public.topluluk_akis(text, timestamptz, int), public.topluluk_uyeler(text),
  public.topluluk_uye(uuid), public.topluluk_dm_gonder(uuid, text), public.topluluk_dm_sohbetler(),
  public.topluluk_dm_mesajlar(uuid), public.topluluk_dm_okunmamis() from public, anon;
grant execute on function public.topluluk_aktif_et(boolean), public.topluluk_benim(), public.topluluk_akis(text, timestamptz, int),
  public.topluluk_uyeler(text), public.topluluk_uye(uuid), public.topluluk_dm_gonder(uuid, text), public.topluluk_dm_sohbetler(),
  public.topluluk_dm_mesajlar(uuid), public.topluluk_dm_okunmamis() to authenticated;
