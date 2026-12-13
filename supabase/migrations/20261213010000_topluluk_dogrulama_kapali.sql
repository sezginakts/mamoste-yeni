-- Öğretmen topluluğu (2026-12-13, kullanıcı kararı: "7 gün şartını şimdilik kaldır, henüz sayfada doğru düzgün öğretmen yok"):
-- doğrulama kilidi KAPALI. Kimse "dogrulama-bekliyor" ile askıya alınmaz, kullanım günü artık yazılmaz.
-- Yalnız fonksiyon gövdeleri değişir (imza, dönüş biçimi aynı); tablo ve sütunlar durur — şart geri gelirse
-- 20261211070000 / 20261211071000'deki gövdeler yeni bir migration'la geri konur.
-- Topluluğa "katılma" artık uygulamada okul + branş seçilince yapılır (topluluk_aktif_et(true)); sunucu değişmedi.

create or replace function public.topluluk_kilitli(p public.topluluk_profil)
returns boolean
language sql
stable
set search_path = ''
as $$
  select false;
$$;

create or replace function public.topluluk_kullandim()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform public.topluluk_ogretmen();
end $$;

revoke all on function public.topluluk_kullandim() from public, anon;
grant execute on function public.topluluk_kullandim() to authenticated;
