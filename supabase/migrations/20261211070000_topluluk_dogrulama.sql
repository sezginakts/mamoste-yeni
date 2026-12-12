-- Öğretmen topluluğu (2026-12-11, kullanıcı kararı): KESTİRME ÖĞRETMEN DOĞRULAMASI (resmî değil; amaç gelişigüzel girişi önlemek).
--   * Giriş şartı (uygulamada denetlenir): ders programında en az 5 ders + saatler girilmiş.
--   * Deneme süresi: topluluğu İLK aktif ettiği günden 90 gün. Bu sürede topluluk açık; uygulamanın topluluk DIŞINDAKİ
--     bölümlerini kullandığı GÜNLER sayılır (yalnız tarih; ne yaptığı tutulmaz) → topluluk_kullanim.
--   * 20 farklı güne ulaşınca öğretmen DOĞRULANIR (dogrulandi_at) ve sayaç verisi hemen SİLİNİR; bir daha sayılmaz.
--   * 90 gün dolup 20 güne ulaşmadıysa topluluk KİLİTLENİR ('dogrulama-bekliyor'); sayaç sürer, 20. günde kilit kendiliğinden açılır.
-- Yalnız topluluk fonksiyonları değişir; yayındaki 1.0.x/1.1.x bunları kullanmaz.

alter table public.topluluk_profil
  add column if not exists deneme_bas timestamptz,
  add column if not exists dogrulandi_at timestamptz;

-- Daha önce aktif etmiş olanların deneme süresi bugünden başlar.
update public.topluluk_profil set deneme_bas = coalesce(aktif_at, now()) where aktif and deneme_bas is null and dogrulandi_at is null;

create table if not exists public.topluluk_kullanim (
  user_id uuid not null references auth.users(id) on delete cascade,
  gun date not null,
  primary key (user_id, gun)
);
alter table public.topluluk_kullanim enable row level security;
revoke all on public.topluluk_kullanim from anon, authenticated;

-- Kilitli mi: doğrulanmamış + deneme süresi (90 gün) dolmuş.
create or replace function public.topluluk_kilitli(p public.topluluk_profil)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p.dogrulandi_at is null and p.deneme_bas is not null and p.deneme_bas < now() - interval '90 days';
$$;

-- Uygulama, öğretmen topluluk dışında bir ekran kullandığında günde bir kez çağırır.
-- Yalnız topluluğu aktif etmiş ve henüz doğrulanmamış öğretmen için gün yazılır; 20 güne ulaşınca doğrulanır, sayaç silinir.
create or replace function public.topluluk_kullandim()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  pr public.topluluk_profil;
begin
  select * into pr from public.topluluk_profil p where p.user_id = u;
  if pr.user_id is null or pr.deneme_bas is null or pr.dogrulandi_at is not null then
    return;
  end if;
  insert into public.topluluk_kullanim (user_id, gun) values (u, (now() at time zone 'Europe/Istanbul')::date) on conflict do nothing;
  if (select count(*) from public.topluluk_kullanim k where k.user_id = u) >= 20 then
    update public.topluluk_profil set dogrulandi_at = now() where user_id = u;
    delete from public.topluluk_kullanim k where k.user_id = u;
  end if;
end $$;

-- Aktif et: ilk kez aktif edilince deneme süresi başlar.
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
    insert into public.topluluk_profil (user_id, aktif, aktif_at, kurallar_at, deneme_bas) values (u, true, now(), now(), now())
    on conflict (user_id) do update set aktif = true, aktif_at = now(),
      kurallar_at = coalesce(public.topluluk_profil.kurallar_at, now()),
      deneme_bas = coalesce(public.topluluk_profil.deneme_bas, now()),
      updated_at = now();
  else
    update public.topluluk_profil set aktif = false, updated_at = now() where user_id = u;
  end if;
end $$;

-- Aktif mi (başkalarına görünür mü): aktif + kilitli değil.
create or replace function public.topluluk_aktif_mi(p uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.topluluk_profil p2 where p2.user_id = p and p2.aktif and not public.topluluk_kilitli(p2));
$$;

create or replace function public.topluluk_ogretmen_aktif()
returns uuid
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
  if public.topluluk_kilitli(pr) then
    raise exception 'dogrulama-bekliyor' using errcode = 'P0001';
  end if;
  return u;
end $$;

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
  if public.topluluk_kilitli(pr) then
    raise exception 'dogrulama-bekliyor' using errcode = 'P0001';
  end if;
  if pr.okul_kodu is null or pr.brans is null then
    raise exception 'profil-yok' using errcode = 'P0001';
  end if;
  return pr;
end $$;

-- Akış, üyeler, sohbet: kilitli öğretmenler (topluluk_aktif_mi false) görünmez.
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
    join public.topluluk_profil pr on pr.user_id = m.user_id and pr.aktif and not public.topluluk_kilitli(pr)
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
    where p.aktif and not public.topluluk_kilitli(p)
      and (p_kanal = 'turkiye' or p.brans = ben.brans)
      and p.okul_kodu is not null
      and p.brans is not null
      and public.topluluk_ayni_yer(p_kanal, ben, p.okul_kodu, p.il, p.ilce)
      and not public.topluluk_engelli(ben.user_id, p.user_id)
    order by (p.user_id = ben.user_id) desc, t.display_name nulls last
    limit 300;
end $$;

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
    where t.id = p_user and ((p.aktif and not public.topluluk_kilitli(p)) or t.id = u);
end $$;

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
        and not public.topluluk_dm_gorunmez(u, d.id)
    ), son as (
      select distinct on (k.o) k.o, case when k.silindi_at is null then k.metin else 'Bu mesaj silindi' end as metin,
             k.created_at, k.gonderen = u as benim
      from k order by k.o, k.created_at desc
    )
    select s.o, t.display_name, t.avatar, p.foto, s.metin, s.created_at, s.benim,
           (select count(*)::int from k where k.o = s.o and k.alici = u and k.okundu_at is null)
    from son s
    join public.teachers t on t.id = s.o
    join public.topluluk_profil p on p.user_id = s.o and p.aktif and not public.topluluk_kilitli(p)
    where not public.topluluk_engelli(u, s.o)
    order by s.created_at desc;
end $$;

-- Benim durumum: doğrulama bilgisi eklendi (kalan gün, sayılan gün, kilit).
drop function if exists public.topluluk_benim();
create or replace function public.topluluk_benim()
returns table (okul_kodu text, okul_adi text, il text, ilce text, brans text, foto text, kurallar boolean, mesaj_kapali boolean, aktif boolean,
               dogrulandi boolean, kilitli boolean, deneme_kalan_gun int, kullanim_gun int, gereken_gun int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  return query
    select p.okul_kodu, p.okul_adi, p.il, p.ilce, p.brans, p.foto, p.kurallar_at is not null, p.mesaj_kapali, p.aktif,
           p.dogrulandi_at is not null, public.topluluk_kilitli(p),
           case when p.deneme_bas is null or p.dogrulandi_at is not null then null
                else greatest(0, 90 - floor(extract(epoch from (now() - p.deneme_bas)) / 86400)::int) end,
           (select count(*)::int from public.topluluk_kullanim k where k.user_id = u),
           20
    from public.topluluk_profil p where p.user_id = u;
end $$;

revoke all on function public.topluluk_kilitli(public.topluluk_profil), public.topluluk_kullandim(), public.topluluk_aktif_et(boolean),
  public.topluluk_aktif_mi(uuid), public.topluluk_ogretmen_aktif(), public.topluluk_profilim_tam(),
  public.topluluk_akis(text, timestamptz, int), public.topluluk_uyeler(text), public.topluluk_uye(uuid),
  public.topluluk_dm_sohbetler(), public.topluluk_benim() from public, anon;
grant execute on function public.topluluk_kullandim(), public.topluluk_aktif_et(boolean), public.topluluk_akis(text, timestamptz, int),
  public.topluluk_uyeler(text), public.topluluk_uye(uuid), public.topluluk_dm_sohbetler(), public.topluluk_benim() to authenticated;
