-- Soru çakışmaları (2026-11-08)
-- Bazı sorular aynı testte birlikte çıkmamalı: birinin metni öbürünün cevabını veriyor
-- (ör. "Bu antlaşmanın adı nedir?" ile metni "Mondros'tan sonra…" diye başlayan soru).
--   * questions.catisir: birlikte çıkmaması gereken soruların kimlikleri (iki yönlü; havuz aracı simetrik yazar).
--   * run_review_schedule: otomatik tekrar testi çakışan iki soruyu birlikte seçmez. Kota mantığı aynı
--     (10 soruda 3 kolay, 4 orta, 2 zor, 1 çok zor; eksik düzey öbür düzeylerden, sıra kolaydan zora).
-- Yalnız ekleme: tablo/fonksiyon imzası değişmez, eski uygulamalar etkilenmez (sütun varsayılanı boş dizi).

alter table public.questions add column if not exists catisir text[] not null default '{}';

create or replace function public.run_review_schedule()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r record;
  c record;
  qs jsonb;
  hid uuid;
  n integer := 0;
  t integer;
  kota integer[];
  say integer[];
  z integer;
  secilen text[];
  yasak text[];
begin
  for r in
    select rs.id, rs.class_id, rs.at, rs.ders, rs.sinif, rs.ciktilar, rs.baslik, c2.review_count
      from public.review_schedule rs
      join public.classes c2 on c2.id = rs.class_id
     where rs.durum = 'bekliyor' and rs.at <= now() and rs.at > now() - interval '2 days' and c2.review_auto
     order by rs.at
     for update of rs skip locked
  loop
    -- Kota: 10 soruda 3 kolay, 4 orta, 2 zor, 1 çok zor (başka sayıda orantılı).
    t := greatest(1, r.review_count);
    kota := array[round(t * 0.3)::int, round(t * 0.4)::int, 0, case when t >= 4 then 1 else 0 end];
    kota[3] := greatest(0, t - kota[1] - kota[2] - kota[4]);
    say := array[0, 0, 0, 0];
    secilen := '{}';
    yasak := '{}';

    -- 1) Düzey kotalarıyla, rastgele sırada; çakışan soru atlanır.
    for c in
      select x.id, x.zorluk, x.catisir
        from public.questions x
       where x.aktif and x.amac = 'tekrar' and x.ders = r.ders and x.sinif = r.sinif
         and (x.cikti = any (r.ciktilar) or ('u:' || x.unite) = any (r.ciktilar))
         and not exists (select 1 from public.class_question_seen s where s.class_id = r.class_id and s.question_id = x.id)
       order by random()
    loop
      z := least(greatest(c.zorluk, 1), 4);
      continue when say[z] >= kota[z];
      continue when c.id = any (yasak) or c.catisir && secilen;
      secilen := secilen || c.id;
      yasak := yasak || c.catisir;
      say[z] := say[z] + 1;
    end loop;

    -- 2) Bir düzeyde soru yetmezse öbür düzeylerden (kolaydan zora), yine çakışmasız.
    if cardinality(secilen) < t then
      for c in
        select x.id, x.zorluk, x.catisir
          from public.questions x
         where x.aktif and x.amac = 'tekrar' and x.ders = r.ders and x.sinif = r.sinif
           and (x.cikti = any (r.ciktilar) or ('u:' || x.unite) = any (r.ciktilar))
           and not exists (select 1 from public.class_question_seen s where s.class_id = r.class_id and s.question_id = x.id)
           and not (x.id = any (secilen))
         order by x.zorluk, random()
      loop
        exit when cardinality(secilen) >= t;
        continue when c.id = any (yasak) or c.catisir && secilen;
        secilen := secilen || c.id;
        yasak := yasak || c.catisir;
      end loop;
    end if;

    select coalesce(jsonb_agg(jsonb_build_object(
             'id', h.id,
             'q', case when h.metin <> '' then h.metin || E'\n\n' || h.soru else h.soru end,
             'opts', h.siklar, 'a', h.cevap, 'ders', h.ders, 'cikti', h.cikti, 'z', h.zorluk)
             order by h.zorluk, array_position(secilen, h.id)), '[]'::jsonb)
      into qs
      from public.questions h
     where h.id = any (secilen);

    if jsonb_array_length(qs) = 0 then
      update public.review_schedule set durum = 'bos' where id = r.id;
      continue;
    end if;

    insert into public.homeworks (class_id, title, kind, body, payload, due_date)
    values (
      r.class_id,
      left(coalesce(nullif(r.baslik, ''), 'Günün tekrar soruları'), 80),
      'task',
      '🔁 ' || jsonb_array_length(qs) || ' soruluk tekrar testi. Çözmek için uygulamayı güncelle (App Store / Google Play).',
      jsonb_build_object('qs', qs, 'src', 'tekrar', 'auto', true, 'ciktilar', to_jsonb(r.ciktilar)),
      ((r.at at time zone 'Europe/Istanbul')::date + 2)
    )
    returning id into hid;

    insert into public.class_question_seen (class_id, question_id)
    select r.class_id, e->>'id' from jsonb_array_elements(qs) e
    on conflict do nothing;

    update public.review_schedule set durum = 'gonderildi', homework_id = hid where id = r.id;
    n := n + 1;
  end loop;

  update public.review_schedule set durum = 'atlandi'
   where durum = 'bekliyor' and at <= now() - interval '2 days';
  return n;
end $$;

revoke execute on function public.run_review_schedule() from public, anon, authenticated;
