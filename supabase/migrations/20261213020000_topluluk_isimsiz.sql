-- Öğretmen topluluğu (2026-12-13, kullanıcı kararı): İSİMSİZ ÜYELER.
-- Topluluk ekranını hiç açmamış ama uygulamayı kullanan öğretmen, il zümresinde ve "Tüm branşlar"da isimsiz durur:
-- "Diyarbakır · TVT öğretmeni" (ad, fotoğraf, okul, ilçe YOK; mesaj gönderilemez, profili açılmaz).
-- Okul ve ilçe zümresinde isimsiz üye GÖSTERİLMEZ (küçük yerde kişi belli olur — kullanıcı kararı).
--   * Uygulama açılınca evrak "Okul bilgileri"ndeki İL + öndeki ders (branş) gönderilir (topluluk_isimsiz_bildir).
--     Yalnız bu iki bilgi tutulur (veri en aza indirildi). Okul kodu, ilçe, ad tutulmaz.
--   * Öğretmen topluluğa katılınca (topluluk_profil satırı olunca) isimsiz kaydı kullanılmaz ve silinir; topluluk
--     ayarlarından gizlenmiş öğretmen de isimsiz görünmez (profil satırı var).
--   * Hesap silinince kayıt da silinir (auth.users cascade).
-- Yalnız ekleme: yeni tablo + iki yeni fonksiyon; mevcut fonksiyonlar değişmez (yayındaki 1.0.x / 1.1.x etkilenmez).

create table if not exists public.topluluk_isimsiz (
  user_id uuid primary key references auth.users (id) on delete cascade,
  il text not null check (char_length(il) between 2 and 40),
  brans text not null check (char_length(brans) between 1 and 40),
  updated_at timestamptz not null default now()
);
alter table public.topluluk_isimsiz enable row level security;
revoke all on public.topluluk_isimsiz from anon, authenticated;

-- Uygulama açılışında: il + branş. Topluluğa katılmış (profil satırı olan) öğretmenin isimsiz kaydı silinir.
create or replace function public.topluluk_isimsiz_bildir(p_il text, p_brans text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
  il text := btrim(coalesce(p_il, ''));
  br text := btrim(coalesce(p_brans, ''));
begin
  if exists (select 1 from public.topluluk_profil p where p.user_id = u) or char_length(il) < 2 or char_length(br) < 1 then
    delete from public.topluluk_isimsiz i where i.user_id = u;
    return;
  end if;
  insert into public.topluluk_isimsiz (user_id, il, brans, updated_at) values (u, left(il, 40), left(br, 40), now())
  on conflict (user_id) do update set il = excluded.il, brans = excluded.brans, updated_at = now();
end $$;

-- İsimsiz üyeler, (il, branş) başına sayı. 'il' kanalı: çağıranın ili + branşı; 'turkiye': hepsi. Öbür kanallar: boş.
-- Topluluk profili olan (katılmış ya da gizlenmiş) öğretmen sayılmaz; çağıranın kendisi de sayılmaz.
create or replace function public.topluluk_isimsizler(p_kanal text)
returns table (il text, brans text, sayi int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ben public.topluluk_profil := public.topluluk_profilim_okur();
begin
  if p_kanal not in ('il', 'turkiye') then
    return;
  end if;
  return query
    select i.il, i.brans, count(*)::int
    from public.topluluk_isimsiz i
    where i.user_id <> ben.user_id
      and not exists (select 1 from public.topluluk_profil p where p.user_id = i.user_id)
      and (p_kanal = 'turkiye' or (lower(i.il) = lower(ben.il) and i.brans = ben.brans))
    group by i.il, i.brans
    order by count(*) desc, i.il, i.brans
    limit 300;
end $$;

revoke all on function public.topluluk_isimsiz_bildir(text, text), public.topluluk_isimsizler(text) from public, anon;
grant execute on function public.topluluk_isimsiz_bildir(text, text), public.topluluk_isimsizler(text) to authenticated;
