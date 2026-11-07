-- Okul: soru havuzları ayrılır (deneme / test / tekrar) ve zorluk 4 düzeye çıkar (4 = çok zor).
-- Sırayla uygulanır: … → 20261108000000_question_bank_review → bu dosya. Yalnız 20261108'in eklediği tabloya dokunur
-- (yayındaki uygulama bu tabloyu kullanmaz).
--   * questions.amac: deneme (aylık LGS denemesi) · test (haftalık / konu testi) · tekrar (ders sonrası).
--     Bir soru yalnız kendi havuzunda kullanılır: deneme sorusu teste ya da tekrara çıkmaz.
--   * Tekrar testi: 10 soru = 3 kolay + 4 orta + 2 zor + 1 çok zor, kolaydan zora sıralı.
--     Bir düzeyde soru yetmezse eksik, yakın düzeylerden tamamlanır; sıra yine kolaydan zora.

alter table public.questions
  add column amac text not null default 'deneme' check (amac in ('deneme', 'test', 'tekrar'));
alter table public.questions drop constraint if exists questions_zorluk_check;
alter table public.questions add constraint questions_zorluk_check check (zorluk between 1 and 4);
create index questions_amac_idx on public.questions (amac, ders, sinif);

alter table public.classes alter column review_count set default 10;

create or replace function public.run_review_schedule()
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r record;
  qs jsonb;
  hid uuid;
  n integer := 0;
  t integer;
  k1 integer;
  k2 integer;
  k4 integer;
  k3 integer;
begin
  for r in
    select rs.id, rs.class_id, rs.at, rs.ders, rs.sinif, rs.ciktilar, rs.baslik, c.review_count
      from public.review_schedule rs
      join public.classes c on c.id = rs.class_id
     where rs.durum = 'bekliyor' and rs.at <= now() and rs.at > now() - interval '2 days' and c.review_auto
     order by rs.at
     for update of rs skip locked
  loop
    -- Kota: 10 soruda 3 kolay, 4 orta, 2 zor, 1 çok zor (başka sayıda orantılı).
    t := greatest(1, r.review_count);
    k1 := round(t * 0.3);
    k2 := round(t * 0.4);
    k4 := case when t >= 4 then 1 else 0 end;
    k3 := greatest(0, t - k1 - k2 - k4);

    with aday as (
      select x.*, row_number() over (partition by x.zorluk order by random()) as rn
        from public.questions x
       where x.aktif and x.amac = 'tekrar' and x.ders = r.ders and x.sinif = r.sinif
         and (x.cikti = any (r.ciktilar) or ('u:' || x.unite) = any (r.ciktilar))
         and not exists (select 1 from public.class_question_seen s where s.class_id = r.class_id and s.question_id = x.id)
    ), secilen as (
      select a.* from aday a
       where (a.zorluk = 1 and a.rn <= k1) or (a.zorluk = 2 and a.rn <= k2)
          or (a.zorluk = 3 and a.rn <= k3) or (a.zorluk = 4 and a.rn <= k4)
    ), ek as (
      select a.* from aday a
       where not exists (select 1 from secilen s where s.id = a.id)
       order by a.zorluk, random()
       limit greatest(0, t - (select count(*) from secilen))
    ), hepsi as (
      select * from secilen union all select * from ek
    )
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', h.id,
             'q', case when h.metin <> '' then h.metin || E'\n\n' || h.soru else h.soru end,
             'opts', h.siklar, 'a', h.cevap, 'ders', h.ders, 'cikti', h.cikti, 'z', h.zorluk)
             order by h.zorluk, h.rn), '[]'::jsonb)
      into qs
      from hepsi h;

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
