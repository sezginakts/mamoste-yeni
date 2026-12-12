-- Öğretmen topluluğu (2026-12-11, kullanıcı kararı): doğrulama eşiği 20 → 7 FARKLI GÜN (90 günlük deneme süresi içinde).
-- Gerekçe (kullanıcı): uygulamanın amacı pratik kullanım; öğretmen her gün başka bölümlere girmeyebilir.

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
  if (select count(*) from public.topluluk_kullanim k where k.user_id = u) >= 7 then
    update public.topluluk_profil set dogrulandi_at = now() where user_id = u;
    delete from public.topluluk_kullanim k where k.user_id = u;
  end if;
end $$;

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
           7
    from public.topluluk_profil p where p.user_id = u;
end $$;

revoke all on function public.topluluk_kullandim(), public.topluluk_benim() from public, anon;
grant execute on function public.topluluk_kullandim(), public.topluluk_benim() to authenticated;
