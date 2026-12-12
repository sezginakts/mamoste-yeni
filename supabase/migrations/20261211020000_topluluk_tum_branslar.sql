-- Öğretmen topluluğu, 3. adım (2026-12-11, kullanıcı kararı; DENEME — yalnız deneme sunucusuna uygulanır):
-- "Türkiye" panosu "Tüm branşlar" oldu: Türkiye'deki BÜTÜN branşların öğretmenlerinin ortak yeri (branş süzgeci yok).
-- Kanal kimliği 'turkiye' aynen kalır. Akış ve üye listesi yazanın / üyenin branşını da döndürür (tüm branşlarda gösterilir).

drop function if exists public.topluluk_akis(text, timestamptz, int);
drop function if exists public.topluluk_uyeler(text);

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
    left join public.topluluk_profil pr on pr.user_id = m.user_id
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
    where (p_kanal = 'turkiye' or p.brans = ben.brans)
      and p.okul_kodu is not null
      and p.brans is not null
      and public.topluluk_ayni_yer(p_kanal, ben, p.okul_kodu, p.il, p.ilce)
      and not public.topluluk_engelli(ben.user_id, p.user_id)
    order by (p.user_id = ben.user_id) desc, t.display_name nulls last
    limit 300;
end $$;

revoke all on function public.topluluk_akis(text, timestamptz, int), public.topluluk_uyeler(text) from public, anon;
grant execute on function public.topluluk_akis(text, timestamptz, int), public.topluluk_uyeler(text) to authenticated;
