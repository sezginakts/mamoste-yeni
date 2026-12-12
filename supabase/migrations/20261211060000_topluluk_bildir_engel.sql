-- Öğretmen topluluğu (2026-12-11, kullanıcı kararı): BİLDİR = bildiren ile bildirilen arasında karşılıklı ENGEL.
--   * Pano mesajı, sohbet mesajı ya da profil bildirilince bildirim kaydı kalır (moderatör inceler) ve bildiren, bildirilen
--     öğretmeni engellemiş olur: birbirlerini panoda, üye listesinde, sohbette görmez, etkileşemez (topluluk_engelli iki yönlü).
--   * "3 bildirimde mesaj herkesten gizlenir / fotoğraf kalkar" kuralı KALKTI: öğretmen yalnız bildirenlerden gizlenir.
--   * Bildirilen öğretmene uyarı mesajı GİTMEZ. Bildiren, Engellediklerim'den engeli kaldırabilir.
-- Yalnız topluluk fonksiyonları değişir; yayındaki 1.0.x/1.1.x bunları kullanmaz.

create or replace function public.topluluk_bildir(p_mesaj uuid, p_neden text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  yazan uuid;
begin
  select m.user_id into yazan from public.topluluk_mesaj m where m.id = p_mesaj;
  if yazan is null then
    raise exception 'Mesaj bulunamadı.' using errcode = 'P0001';
  end if;
  insert into public.topluluk_bildirim (user_id, mesaj_id, neden) values (u, p_mesaj, left(p_neden, 200))
  on conflict do nothing;
  if yazan <> u then
    insert into public.topluluk_engel (user_id, engellenen) values (u, yazan) on conflict do nothing;
  end if;
end $$;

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
  insert into public.topluluk_engel (user_id, engellenen) values (u, p_user) on conflict do nothing;
end $$;

create or replace function public.topluluk_dm_bildir(p_id uuid, p_neden text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  yazan uuid;
begin
  select d.gonderen into yazan from public.topluluk_dm d where d.id = p_id and d.alici = u;
  if yazan is null then
    raise exception 'Bu mesaj bildirilemez.' using errcode = 'P0001';
  end if;
  insert into public.topluluk_bildirim (user_id, dm_id, neden) values (u, p_id, left(p_neden, 200)) on conflict do nothing;
  insert into public.topluluk_engel (user_id, engellenen) values (u, yazan) on conflict do nothing;
end $$;

revoke all on function public.topluluk_bildir(uuid, text), public.topluluk_profil_bildir(uuid, text), public.topluluk_dm_bildir(uuid, text) from public, anon;
grant execute on function public.topluluk_bildir(uuid, text), public.topluluk_profil_bildir(uuid, text), public.topluluk_dm_bildir(uuid, text) to authenticated;
