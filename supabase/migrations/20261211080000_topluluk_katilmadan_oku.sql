-- Öğretmen topluluğu (2026-12-11, kullanıcı kararı): KATILMADAN OKUMA.
--   * Topluluğa katılmamış (aktif değil) öğretmen okulunu + branşını seçtiyse panoları ve üye listesini OKUYABİLİR,
--     öğretmen profillerini açabilir; YAZAMAZ, sohbet edemez, kimse onu göremez (üye listesinde, panoda yok).
--   * "Topluluğa katıl" (topluluk_aktif_et) topluluk ayarlarından; yazma / sohbet yine aktif + kilitsiz öğretmene.
--   * Askıdaki (kilitli) öğretmen okuyamaz da.

create or replace function public.topluluk_profilim_okur()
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
  if pr.aktif and public.topluluk_kilitli(pr) then
    raise exception 'dogrulama-bekliyor' using errcode = 'P0001';
  end if;
  return pr;
end $$;

create or replace function public.topluluk_akis(p_kanal text, p_once timestamptz default null, p_limit int default 50)
returns table (id uuid, user_id uuid, ad text, avatar text, foto text, okul_adi text, ilce text, il text, brans text, metin text, created_at timestamptz, benim boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ben public.topluluk_profil := public.topluluk_profilim_okur();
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
  ben public.topluluk_profil := public.topluluk_profilim_okur();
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

-- Profil: katılmamış öğretmen de açabilir (yalnız görür); görünen yalnız aktif + kilitsiz öğretmenler (ve kendisi).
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
    from public.teachers t join public.topluluk_profil p on p.user_id = t.id
    where t.id = p_user and ((p.aktif and not public.topluluk_kilitli(p)) or t.id = u);
end $$;

revoke all on function public.topluluk_profilim_okur(), public.topluluk_akis(text, timestamptz, int), public.topluluk_uyeler(text), public.topluluk_uye(uuid) from public, anon;
grant execute on function public.topluluk_akis(text, timestamptz, int), public.topluluk_uyeler(text), public.topluluk_uye(uuid) to authenticated;
