-- Okul: soru havuzu, deneme sınavı ve otomatik tekrar soruları (DENEME UYGULAMASINDA hazırlandı).
-- Sırayla uygulanır: … → 20261107000000_progress_points_quiz → bu dosya.
--
-- YAYINDAKİ SÜRÜMLERLE UYUM: yalnızca EKLEME. Mevcut tablo/sütun/fonksiyon/kısıt silinmez ya da değişmez.
-- Deneme sınavı ve tekrar testi sunucuda ödev olarak kind='task' + payload.qs ile durur (test ödeviyle aynı yol):
-- eski öğrenci sürümü onları görev olarak görür, açıklamadaki "uygulamayı güncelle" notunu okur.
--   * questions: soru havuzu (öğretmen okur; öğrenci soruları ödevin içinde alır).
--   * classes.review_auto / review_count: sınıfa otomatik tekrar soruları açık mı, kaç soru.
--   * review_schedule: öğretmen uygulamasının yüklediği yaklaşan dersler (ders bitiş anı + öğrenme çıktıları).
--   * class_question_seen: sınıfa daha önce gönderilen havuz soruları (tekrar sorusu yinelenmesin).
--   * run_review_schedule(): zamanı gelen dersler için havuzdan soru seçip ödev açar (pg_cron her 10 dakikada).

-- ---------------------------------------------------------------------------
-- Soru havuzu
-- ---------------------------------------------------------------------------

create table public.questions (
  id text primary key check (char_length(id) between 3 and 80),
  ders text not null check (char_length(ders) between 2 and 30),
  sinif smallint not null check (sinif between 1 and 12),
  unite smallint,
  cikti text check (cikti is null or char_length(cikti) <= 30),
  zorluk smallint not null default 2 check (zorluk between 1 and 3),
  metin text not null default '' check (char_length(metin) <= 4000),
  soru text not null check (char_length(soru) between 1 and 1000),
  siklar jsonb not null check (jsonb_typeof(siklar) = 'array' and jsonb_array_length(siklar) between 2 and 5),
  cevap smallint not null check (cevap between 0 and 4),
  aktif boolean not null default true,
  kaynak text,
  created_at timestamptz not null default now()
);
create index questions_ders_idx on public.questions (ders, sinif, cikti);

alter table public.questions enable row level security;
create policy "öğretmen etkin soruları okur" on public.questions
  for select to authenticated using (aktif);
revoke all on public.questions from anon, authenticated;
grant select on public.questions to authenticated;

-- ---------------------------------------------------------------------------
-- Otomatik tekrar ayarı (sınıf başına)
-- ---------------------------------------------------------------------------

alter table public.classes
  add column review_auto boolean not null default false,
  add column review_count smallint not null default 5 check (review_count between 1 and 20);
grant update (review_auto, review_count) on public.classes to authenticated;

-- ---------------------------------------------------------------------------
-- Yaklaşan dersler (öğretmen uygulaması yükler: ders programı + yıllık plan cihazdadır)
-- ---------------------------------------------------------------------------

create table public.review_schedule (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  at timestamptz not null,
  ders text not null check (char_length(ders) between 2 and 30),
  sinif smallint not null check (sinif between 1 and 12),
  ciktilar text[] not null default '{}' check (cardinality(ciktilar) <= 20),
  baslik text check (baslik is null or char_length(baslik) <= 80),
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'gonderildi', 'bos', 'atlandi')),
  homework_id uuid references public.homeworks (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (class_id, at)
);
create index review_schedule_due_idx on public.review_schedule (durum, at);

alter table public.review_schedule enable row level security;
create policy "öğretmen kendi sınıflarının ders takvimi" on public.review_schedule
  for all to authenticated
  using (public.owns_class(class_id))
  with check (public.owns_class(class_id));
revoke all on public.review_schedule from anon, authenticated;
grant select, insert, update, delete on public.review_schedule to authenticated;

create table public.class_question_seen (
  class_id uuid not null references public.classes (id) on delete cascade,
  question_id text not null references public.questions (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (class_id, question_id)
);
alter table public.class_question_seen enable row level security;
create policy "öğretmen kendi sınıfına gidenleri görür" on public.class_question_seen
  for select to authenticated using (public.owns_class(class_id));
revoke all on public.class_question_seen from anon, authenticated;
grant select on public.class_question_seen to authenticated;

-- ---------------------------------------------------------------------------
-- Zamanı gelen derslere tekrar soruları
-- ---------------------------------------------------------------------------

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
begin
  for r in
    select rs.id, rs.class_id, rs.at, rs.ders, rs.sinif, rs.ciktilar, rs.baslik, c.review_count
      from public.review_schedule rs
      join public.classes c on c.id = rs.class_id
     where rs.durum = 'bekliyor' and rs.at <= now() and rs.at > now() - interval '2 days' and c.review_auto
     order by rs.at
     for update of rs skip locked
  loop
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', q.id,
             'q', case when q.metin <> '' then q.metin || E'\n\n' || q.soru else q.soru end,
             'opts', q.siklar, 'a', q.cevap, 'ders', q.ders, 'cikti', q.cikti)), '[]'::jsonb)
      into qs
      from (
        select x.* from public.questions x
         -- Öğrenme çıktısı koduyla; kodu olmayan derslerde (Din, İngilizce) ünite numarasıyla ('u:3').
         where x.aktif and x.ders = r.ders and x.sinif = r.sinif
           and (x.cikti = any (r.ciktilar) or ('u:' || x.unite) = any (r.ciktilar))
           and not exists (select 1 from public.class_question_seen s where s.class_id = r.class_id and s.question_id = x.id)
         order by random()
         limit r.review_count
      ) q;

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

  -- Zamanında gönderilemeyen (ayar kapalı ya da sunucu uyuyordu) eski satırlar kapanır.
  update public.review_schedule set durum = 'atlandi'
   where durum = 'bekliyor' and at <= now() - interval '2 days';
  return n;
end $$;

revoke execute on function public.run_review_schedule() from public, anon, authenticated;

-- Her 10 dakikada bir çalıştır (Supabase'de pg_cron var; yerel testte yoksa sessizce geçilir).
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('tekrar-sorulari', '*/10 * * * *', 'select public.run_review_schedule()');
exception when others then
  raise notice 'pg_cron kurulamadı, tekrar soruları elle çalıştırılmalı: %', sqlerrm;
end $$;
