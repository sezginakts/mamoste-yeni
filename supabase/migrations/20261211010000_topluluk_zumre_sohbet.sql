-- Öğretmen topluluğu, 2. adım (2026-12-11, kullanıcı kararı; DENEME — yalnız deneme sunucusuna uygulanır):
--   * Topluluk profilinde okul (kurum kodu) + İL + İLÇE + BRANŞ. Branş öğretmenin topluluktaki branşıdır (uygulamadaki
--     ders listesinden bağımsız seçilir); bütün panolar bu branşla çalışır.
--   * Dört pano (seviye): 'okul' (okul zümresi) · 'ilce' (ilçe zümresi) · 'il' (il zümresi) · 'turkiye' (tüm branş).
--     Eski 'zumre' → 'okul', 'brans' → 'turkiye'. Her seviyenin ÜYE listesi görülür (zümrende kimler var).
--   * Birebir SOHBET (yalnız yazı, bağlantısız, süzgeçli). Öğretmen "Mesaja kapalı" diyebilir; engelleme iki yönlü
--     sohbeti de kapatır. Sohbet mesajı da BİLDİRİLEBİLİR (App Store 1.2).
-- 20261211000000_topluluk.sql'in fonksiyonlarının bir kısmı yeni imzayla yeniden yazılır (o migration da yalnız deneme
-- sunucusunda; yayındaki uygulama bunların hiçbirini kullanmaz).

alter table public.topluluk_profil
  add column if not exists il text check (il is null or char_length(il) <= 40),
  add column if not exists ilce text check (ilce is null or char_length(ilce) <= 60),
  add column if not exists brans text check (brans is null or char_length(brans) <= 40),
  add column if not exists mesaj_kapali boolean not null default false;

alter table public.topluluk_mesaj
  add column if not exists il text,
  add column if not exists ilce text;
alter table public.topluluk_mesaj drop constraint if exists topluluk_mesaj_kanal_check;
alter table public.topluluk_mesaj drop constraint if exists topluluk_mesaj_check;
update public.topluluk_mesaj set kanal = case kanal when 'zumre' then 'okul' when 'brans' then 'turkiye' else kanal end;
alter table public.topluluk_mesaj add constraint topluluk_mesaj_kanal_check check (kanal in ('okul', 'ilce', 'il', 'turkiye'));
create index if not exists topluluk_mesaj_yer_idx on public.topluluk_mesaj (brans, il, ilce, created_at desc);

-- Birebir sohbet.
create table if not exists public.topluluk_dm (
  id uuid primary key default gen_random_uuid(),
  gonderen uuid not null references auth.users(id) on delete cascade,
  alici uuid not null references auth.users(id) on delete cascade,
  metin text not null check (char_length(metin) between 1 and 1000),
  okundu_at timestamptz,
  created_at timestamptz not null default now(),
  check (gonderen <> alici)
);
create index if not exists topluluk_dm_alici_idx on public.topluluk_dm (alici, created_at desc);
create index if not exists topluluk_dm_gonderen_idx on public.topluluk_dm (gonderen, created_at desc);
alter table public.topluluk_dm enable row level security;
revoke all on public.topluluk_dm from anon, authenticated;

alter table public.topluluk_bildirim add column if not exists dm_id uuid references public.topluluk_dm(id) on delete cascade;
alter table public.topluluk_bildirim drop constraint if exists topluluk_bildirim_check;
alter table public.topluluk_bildirim add constraint topluluk_bildirim_check check (num_nonnulls(mesaj_id, hedef_user, dm_id) = 1);
create unique index if not exists topluluk_bildirim_dm_uq on public.topluluk_bildirim (user_id, dm_id) where dm_id is not null;

-- Eski imzalar (yeni imzalarla değişenler).
drop function if exists public.topluluk_benim();
drop function if exists public.topluluk_profil_kaydet(text, text, text);
drop function if exists public.topluluk_akis(text, text, timestamptz, int);
drop function if exists public.topluluk_yaz(text, text, text);

-- İki öğretmen arasında engel var mı (iki yön)?
create or replace function public.topluluk_engelli(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.topluluk_engel e where (e.user_id = a and e.engellenen = b) or (e.user_id = b and e.engellenen = a));
$$;

create or replace function public.topluluk_benim()
returns table (okul_kodu text, okul_adi text, il text, ilce text, brans text, foto text, kurallar boolean, mesaj_kapali boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  return query
    select p.okul_kodu, p.okul_adi, p.il, p.ilce, p.brans, p.foto, p.kurallar_at is not null, p.mesaj_kapali
    from public.topluluk_profil p where p.user_id = u;
end $$;

-- Okul + il + ilçe + branş (zümre kimliği). Fotoğraf ayrı fonksiyonda.
create or replace function public.topluluk_profil_kaydet(p_okul_kodu text, p_okul_adi text, p_il text, p_ilce text, p_brans text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  kod text := nullif(btrim(coalesce(p_okul_kodu, '')), '');
  br text := nullif(btrim(coalesce(p_brans, '')), '');
begin
  if kod is null or kod !~ '^[0-9]{3,8}$' then
    raise exception 'Okulu listeden seç.' using errcode = 'P0001';
  end if;
  if br is null then
    raise exception 'Branşını seç.' using errcode = 'P0001';
  end if;
  insert into public.topluluk_profil (user_id, okul_kodu, okul_adi, il, ilce, brans, updated_at)
  values (u, kod, nullif(left(btrim(coalesce(p_okul_adi, '')), 120), ''), nullif(left(btrim(coalesce(p_il, '')), 40), ''),
          nullif(left(btrim(coalesce(p_ilce, '')), 60), ''), left(br, 40), now())
  on conflict (user_id) do update
    set okul_kodu = excluded.okul_kodu, okul_adi = excluded.okul_adi, il = excluded.il, ilce = excluded.ilce,
        brans = excluded.brans, updated_at = now();
end $$;

create or replace function public.topluluk_foto_kaydet(p_foto text)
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
  insert into public.topluluk_profil (user_id, foto) values (u, f)
  on conflict (user_id) do update set foto = excluded.foto, updated_at = now();
end $$;

create or replace function public.topluluk_mesaj_ayari(p_kapali boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  insert into public.topluluk_profil (user_id, mesaj_kapali) values (u, coalesce(p_kapali, false))
  on conflict (user_id) do update set mesaj_kapali = coalesce(p_kapali, false), updated_at = now();
end $$;

-- Çağıranın profili (kurulum tamam olmalı).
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
  if pr.user_id is null or pr.okul_kodu is null or pr.brans is null then
    raise exception 'profil-yok' using errcode = 'P0001';
  end if;
  return pr;
end $$;

-- Bir seviyede benimle aynı yerde mi? (okul / ilçe / il / Türkiye; hep aynı branş)
create or replace function public.topluluk_ayni_yer(p_kanal text, ben public.topluluk_profil, o_okul text, o_il text, o_ilce text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_kanal
    when 'okul' then o_okul = ben.okul_kodu
    when 'ilce' then o_il = ben.il and o_ilce = ben.ilce
    when 'il' then o_il = ben.il
    when 'turkiye' then true
    else false end;
$$;

create or replace function public.topluluk_akis(p_kanal text, p_once timestamptz default null, p_limit int default 50)
returns table (id uuid, user_id uuid, ad text, avatar text, foto text, okul_adi text, ilce text, il text, metin text, created_at timestamptz, benim boolean)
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
    select m.id, m.user_id, t.display_name, t.avatar, pr.foto, pr.okul_adi, m.ilce, m.il, m.metin, m.created_at, m.user_id = ben.user_id
    from public.topluluk_mesaj m
    join public.teachers t on t.id = m.user_id
    left join public.topluluk_profil pr on pr.user_id = m.user_id
    where m.kanal = p_kanal
      and m.brans = ben.brans
      and public.topluluk_ayni_yer(p_kanal, ben, m.okul_kodu, m.il, m.ilce)
      and not m.gizli
      and (p_once is null or m.created_at < p_once)
      and not public.topluluk_engelli(ben.user_id, m.user_id)
      and not exists (select 1 from public.topluluk_bildirim b where b.user_id = ben.user_id and b.mesaj_id = m.id)
    order by m.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;

-- Ortak metin denetimi (pano + sohbet).
create or replace function public.topluluk_metin_denetle(p text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  m text := btrim(coalesce(p, ''));
begin
  if char_length(m) < 1 or char_length(m) > 1000 then
    raise exception 'Mesaj 1–1000 karakter olmalı.' using errcode = 'P0001';
  end if;
  if m ~* '(https?://|www\.)' then
    raise exception 'Toplulukta bağlantı paylaşılamaz.' using errcode = 'P0001';
  end if;
  if public.topluluk_uygunsuz(m) then
    raise exception 'Mesajda uygunsuz bir söz var.' using errcode = 'P0001';
  end if;
  return m;
end $$;

create or replace function public.topluluk_yaz(p_kanal text, p_metin text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  ben public.topluluk_profil := public.topluluk_profilim_tam();
  m text := public.topluluk_metin_denetle(p_metin);
  yeni uuid;
begin
  if ben.kurallar_at is null then
    raise exception 'Önce topluluk kurallarını kabul et.' using errcode = 'P0001';
  end if;
  if p_kanal not in ('okul', 'ilce', 'il', 'turkiye') then
    raise exception 'Geçersiz pano.' using errcode = 'P0001';
  end if;
  if p_kanal in ('ilce', 'il') and (ben.il is null or (p_kanal = 'ilce' and ben.ilce is null)) then
    raise exception 'profil-yok' using errcode = 'P0001';
  end if;
  perform public.check_rate('topluluk:' || ben.user_id::text, 20, 600);
  insert into public.topluluk_mesaj (user_id, kanal, brans, okul_kodu, il, ilce, metin)
  values (ben.user_id, p_kanal, ben.brans, ben.okul_kodu, ben.il, ben.ilce, m)
  returning topluluk_mesaj.id into yeni;
  return yeni;
end $$;

-- Bir seviyedeki üyeler (aynı branş; okul / ilçe / il; Türkiye'de en çok 300). Engelliler listede yok.
create or replace function public.topluluk_uyeler(p_kanal text)
returns table (user_id uuid, ad text, avatar text, foto text, okul_adi text, ilce text, il text, benim boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ben public.topluluk_profil := public.topluluk_profilim_tam();
begin
  return query
    select p.user_id, t.display_name, t.avatar, p.foto, p.okul_adi, p.ilce, p.il, p.user_id = ben.user_id
    from public.topluluk_profil p
    join public.teachers t on t.id = p.user_id
    where p.brans = ben.brans
      and p.okul_kodu is not null
      and public.topluluk_ayni_yer(p_kanal, ben, p.okul_kodu, p.il, p.ilce)
      and not public.topluluk_engelli(ben.user_id, p.user_id)
    order by (p.user_id = ben.user_id) desc, t.display_name nulls last
    limit 300;
end $$;

-- Bir öğretmenin topluluk profili (profiline dokununca). Engelliyse ad dışında bir şey dönmez.
create or replace function public.topluluk_uye(p_user uuid)
returns table (user_id uuid, ad text, avatar text, foto text, okul_adi text, ilce text, il text, brans text, mesaj_kapali boolean, engelledim boolean, engellendim boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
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
    from public.teachers t left join public.topluluk_profil p on p.user_id = t.id
    where t.id = p_user;
end $$;

-- ---- Sohbet ----
create or replace function public.topluluk_dm_gonder(p_alici uuid, p_metin text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  ben public.topluluk_profil;
  m text := public.topluluk_metin_denetle(p_metin);
  yeni uuid;
begin
  select * into ben from public.topluluk_profil p where p.user_id = u;
  if ben.kurallar_at is null then
    raise exception 'Önce topluluk kurallarını kabul et.' using errcode = 'P0001';
  end if;
  if p_alici = u or not exists (select 1 from public.teachers t where t.id = p_alici) then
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

-- Sohbetlerim: karşı taraf başına son mesaj + okunmamış sayısı. Engellilerle sohbet listede yok.
create or replace function public.topluluk_dm_sohbetler()
returns table (diger uuid, ad text, avatar text, foto text, son_metin text, son_at timestamptz, son_benim boolean, okunmamis int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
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
    left join public.topluluk_profil p on p.user_id = s.o
    where not public.topluluk_engelli(u, s.o)
    order by s.created_at desc;
end $$;

-- Bir sohbetin mesajları (eskiden yeniye, en çok 200). Okunmamış gelenler okundu olur.
create or replace function public.topluluk_dm_mesajlar(p_diger uuid)
returns table (id uuid, benim boolean, metin text, created_at timestamptz, okundu boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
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
  return (select count(*)::int from public.topluluk_dm d where d.alici = u and d.okundu_at is null and not public.topluluk_engelli(u, d.gonderen));
end $$;

-- Sohbet mesajını bildir: bildiren artık görmez; kayıt incelemeye kalır.
create or replace function public.topluluk_dm_bildir(p_id uuid, p_neden text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  if not exists (select 1 from public.topluluk_dm d where d.id = p_id and d.alici = u) then
    raise exception 'Bu mesaj bildirilemez.' using errcode = 'P0001';
  end if;
  insert into public.topluluk_bildirim (user_id, dm_id, neden) values (u, p_id, left(p_neden, 200)) on conflict do nothing;
end $$;

revoke all on function public.topluluk_engelli(uuid, uuid), public.topluluk_benim(), public.topluluk_profil_kaydet(text, text, text, text, text),
  public.topluluk_foto_kaydet(text), public.topluluk_mesaj_ayari(boolean), public.topluluk_profilim_tam(),
  public.topluluk_ayni_yer(text, public.topluluk_profil, text, text, text), public.topluluk_akis(text, timestamptz, int),
  public.topluluk_metin_denetle(text), public.topluluk_yaz(text, text), public.topluluk_uyeler(text), public.topluluk_uye(uuid),
  public.topluluk_dm_gonder(uuid, text), public.topluluk_dm_sohbetler(), public.topluluk_dm_mesajlar(uuid),
  public.topluluk_dm_okunmamis(), public.topluluk_dm_bildir(uuid, text) from public, anon;
grant execute on function public.topluluk_benim(), public.topluluk_profil_kaydet(text, text, text, text, text),
  public.topluluk_foto_kaydet(text), public.topluluk_mesaj_ayari(boolean), public.topluluk_akis(text, timestamptz, int),
  public.topluluk_yaz(text, text), public.topluluk_uyeler(text), public.topluluk_uye(uuid),
  public.topluluk_dm_gonder(uuid, text), public.topluluk_dm_sohbetler(), public.topluluk_dm_mesajlar(uuid),
  public.topluluk_dm_okunmamis(), public.topluluk_dm_bildir(uuid, text) to authenticated;
