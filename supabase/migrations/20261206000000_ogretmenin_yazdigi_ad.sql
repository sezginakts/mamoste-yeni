-- Öğretmenin yazdığı ad (2026-12-06, kullanıcı kararı): öğrenci takma adı kaldırıldı; öğrenci uygulamasında
-- öğretmenin listesindeki ad + numara görünür (öğrenci değiştiremez, öğretmenin kafası karışmasın).
-- Yalnız EKLEME — 1.0.x uyumlu: hiçbir tablo/sütun/fonksiyon silinmez, student_classes'ın dönüş biçimi değişmez.
-- Ad yalnız o sınıfın öğretmenine (RLS: kendi sınıfı) ve o öğrencinin cihazına (student_names, cihaz anahtarıyla) görünür;
-- sıralama (student_stars) adı ASLA döndürmez.

alter table public.students add column if not exists ad text check (ad is null or char_length(ad) <= 60);

-- Öğretmen kendi sınıfındaki öğrencinin adını okur/yazar (satır erişimi mevcut RLS: yalnız kendi sınıfı).
grant select (ad) on public.students to authenticated;
grant insert (ad) on public.students to authenticated;
grant update (ad) on public.students to authenticated;

-- Öğrenci cihazı: her dersteki kendi adı ve numarası (yalnız kendi satırları).
create or replace function public.student_names(p_token text)
returns table (student_id uuid, class_id uuid, number text, ad text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  h text := public.sha256_hex(coalesce(p_token, ''));
begin
  if not exists (select 1 from public.students st where st.token_hash = h) then
    raise exception 'Bu cihaz sınıfa bağlı değil. Öğretmeninden bağlama kodu iste.' using errcode = 'P0001';
  end if;
  return query
    select st.id, st.class_id, st.number, st.ad
      from public.students st
     where st.token_hash = h;
end $$;

revoke execute on function public.student_names(text) from public;
grant execute on function public.student_names(text) to anon, authenticated;
