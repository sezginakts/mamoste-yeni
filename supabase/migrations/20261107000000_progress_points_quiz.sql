-- Okul: ödevde kısmi ilerleme, öğretmen puanının (⭐) sunucuya taşınması ve haftalık sınıf sıralaması.
-- Sırayla uygulanır: … → 20261101000000_student_delete_data → bu dosya.
--
-- YAYINDAKİ SÜRÜMLERLE UYUM: yalnızca EKLEME yapılır. Mevcut tablo/sütun/fonksiyon/kısıt silinmez ya da değişmez,
-- RLS daraltılmaz. Eski uygulama bu tabloları hiç kullanmaz; ödevini eskisi gibi student_submit ile gönderir.
-- Test ödevi (etkinlik havuzlarından) için sunucuda değişiklik YOK: kind='task' + payload.qs olarak saklanır;
-- eski öğrenci sürümü onu görev olarak görür ve açıklamadaki "uygulamayı güncelle" notunu okur.
--   * homework_progress: öğrenci her sorudan sonra ilerlemesini yazar (yarıda bıraksa da emeği görünür).
--   * class_points: öğretmenin ders içi puanları (gün + etiket başına tek satır; eksiler öğrenciye GÖSTERİLMEZ).
--   * classes.leaderboard: haftalık sınıf sıralaması açık mı (öğretmen kapatabilir; varsayılan açık).
--   * student_save_progress / student_stars: öğrenci fonksiyonları (cihaz anahtarıyla).
--   * student_delete_my_data: yeni ilerleme kayıtlarını da siler (imza aynı).

-- ---------------------------------------------------------------------------
-- Kısmi ilerleme
-- ---------------------------------------------------------------------------

create table public.homework_progress (
  homework_id uuid not null references public.homeworks (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  results jsonb not null default '{}'::jsonb
    check (jsonb_typeof(results) = 'object' and pg_column_size(results) <= 20000),
  done smallint not null default 0 check (done between 0 and 500),
  total smallint not null default 0 check (total between 0 and 500),
  updated_at timestamptz not null default now(),
  primary key (homework_id, student_id)
);
create index homework_progress_student_idx on public.homework_progress (student_id);

alter table public.homework_progress enable row level security;
create policy "öğretmen kendi sınıflarının ilerlemesini okur" on public.homework_progress
  for select to authenticated
  using (exists (select 1 from public.homeworks h where h.id = homework_id and public.owns_class(h.class_id)));
revoke all on public.homework_progress from anon, authenticated;
grant select on public.homework_progress to authenticated;

-- Öğrenci ilerlemesini yazar (her sorudan sonra; aynı satır güncellenir).
create or replace function public.student_save_progress(
  p_student_id uuid, p_token text, p_homework_id uuid, p_results jsonb, p_done integer, p_total integer
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  s public.students := public.verify_student(p_student_id, p_token);
begin
  if not exists (
    select 1 from public.homeworks h
     where h.id = p_homework_id and h.class_id = s.class_id
       and (h.target_student_id is null or h.target_student_id = s.id)
  ) then
    raise exception 'Ödev bulunamadı.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_results) <> 'object' or pg_column_size(p_results) > 20000 then
    raise exception 'İlerleme biçimi hatalı.' using errcode = 'P0001';
  end if;
  insert into public.homework_progress (homework_id, student_id, results, done, total, updated_at)
  values (p_homework_id, s.id, p_results, greatest(0, least(coalesce(p_done, 0), 500)),
          greatest(0, least(coalesce(p_total, 0), 500)), now())
  on conflict (homework_id, student_id) do update
     set results = excluded.results, done = excluded.done, total = excluded.total, updated_at = now();
end $$;

revoke execute on function public.student_save_progress(uuid, text, uuid, jsonb, integer, integer) from public;
grant execute on function public.student_save_progress(uuid, text, uuid, jsonb, integer, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Öğretmen puanı (ders içi)
-- ---------------------------------------------------------------------------

create table public.class_points (
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  day date not null,
  tag text not null check (char_length(tag) between 1 and 30),
  delta smallint not null check (delta between -50 and 50 and delta <> 0),
  updated_at timestamptz not null default now(),
  primary key (student_id, day, tag)
);
create index class_points_class_idx on public.class_points (class_id, day);

alter table public.class_points enable row level security;
create policy "öğretmen kendi sınıflarının puanları" on public.class_points
  for all to authenticated
  using (public.owns_class(class_id))
  with check (
    public.owns_class(class_id)
    and exists (select 1 from public.students s where s.id = student_id and s.class_id = class_points.class_id)
  );
revoke all on public.class_points from anon, authenticated;
grant select, insert, update, delete on public.class_points to authenticated;

-- ---------------------------------------------------------------------------
-- Haftalık sıralama ayarı
-- ---------------------------------------------------------------------------

alter table public.classes add column leaderboard boolean not null default true;
grant update (leaderboard) on public.classes to authenticated;

-- ---------------------------------------------------------------------------
-- Yıldız (⭐) hesabı
--   cevaplanan soru başına 1, doğru cevap başına +1, biten ödev başına 5, görev puanı (0–100) / 20,
--   öğretmenin ARTI puanları. Eksi puanlar sıralamaya da öğrenciye de yansımaz (yalnız öğretmen görür).
--   Hafta: pazartesi 00:00 (Türkiye saati).
-- ---------------------------------------------------------------------------

create or replace function public.week_start()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select (date_trunc('week', now() at time zone 'Europe/Istanbul')) at time zone 'Europe/Istanbul' $$;

-- Bir öğrenci üyeliğinin yıldızı: since null → tüm zamanlar.
create or replace function public.member_stars(p_student_id uuid, p_since timestamptz)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with work as (
    -- Her ödev için en güncel kayıt: ilerleme varsa o (son sürüm onu da yazar), yoksa son gönderim.
    select coalesce(p.results, sb.results, '{}'::jsonb) as res,
           (sb.submitted_at is not null) as finished,
           coalesce(sb.score, 0) as score,
           greatest(p.updated_at, sb.submitted_at) as at
      from public.homeworks h
      join public.students st on st.id = p_student_id and h.class_id = st.class_id
      left join public.homework_progress p on p.homework_id = h.id and p.student_id = st.id
      left join lateral (
        select x.results, x.submitted_at, x.score
          from public.submissions x
         where x.homework_id = h.id and x.student_id = st.id
         order by x.submitted_at desc limit 1
      ) sb on true
     where p.homework_id is not null or sb.submitted_at is not null
  )
  select coalesce((
    select sum(
             (select count(*) from jsonb_each(w.res))
             + (select count(*) from jsonb_each(w.res) e where e.value = '1'::jsonb)
             + case when w.finished then 5 else 0 end
             + (w.score / 20)
           )::integer
      from work w
     where p_since is null or w.at >= p_since
  ), 0)
  + coalesce((
    select sum(cp.delta)::integer
      from public.class_points cp
     where cp.student_id = p_student_id and cp.delta > 0
       and (p_since is null or cp.day >= (p_since at time zone 'Europe/Istanbul')::date)
  ), 0)
$$;
revoke execute on function public.member_stars(uuid, timestamptz) from public, anon, authenticated;

-- Öğrencinin bütün dersleri: yıldızları (hafta / toplam), öğretmenin artı puanları (etikete göre) ve
-- sıralama açıksa sınıfın haftalık ilk 5'i + kendi sırası. Yalnız takma ad ve avatar görünür.
create or replace function public.student_stars(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  h text := public.sha256_hex(coalesce(p_token, ''));
  ws timestamptz := public.week_start();
  out jsonb := '[]'::jsonb;
  m record;
  board jsonb;
  my_rank integer;
  n integer;
begin
  if not exists (select 1 from public.students st where st.token_hash = h) then
    raise exception 'Bu cihaz sınıfa bağlı değil. Öğretmeninden bağlama kodu iste.' using errcode = 'P0001';
  end if;
  for m in
    select st.id as sid, c.id as cid, c.name as cname, c.branch, c.leaderboard
      from public.students st join public.classes c on c.id = st.class_id
     where st.token_hash = h
  loop
    board := null;
    my_rank := null;
    n := null;
    if m.leaderboard then
      with ranked as (
        select s2.id, s2.nickname, s2.avatar, public.member_stars(s2.id, ws) as stars
          from public.students s2
         where s2.class_id = m.cid and s2.joined_at is not null
      ), ordered as (
        select r.*, rank() over (order by r.stars desc) as rk from ranked r
      )
      select jsonb_agg(jsonb_build_object('nk', coalesce(o.nickname, ''), 'avatar', coalesce(o.avatar, ''),
                                          'stars', o.stars, 'rank', o.rk, 'me', o.id = m.sid) order by o.rk, o.nickname)
               filter (where o.rk <= 5 and o.stars > 0),
             max(o.rk) filter (where o.id = m.sid),
             count(*)
        into board, my_rank, n
        from ordered o;
    end if;
    out := out || jsonb_build_array(jsonb_build_object(
      'student_id', m.sid,
      'class_name', m.cname,
      'branch', m.branch,
      'week', public.member_stars(m.sid, ws),
      'total', public.member_stars(m.sid, null),
      'plus', coalesce((
        select jsonb_object_agg(t.tag, t.s) from (
          select cp.tag, sum(cp.delta)::integer as s
            from public.class_points cp
           where cp.student_id = m.sid and cp.delta > 0
           group by cp.tag) t), '{}'::jsonb),
      'leaderboard', m.leaderboard,
      'board', coalesce(board, '[]'::jsonb),
      'my_rank', my_rank,
      'class_size', n
    ));
  end loop;
  return out;
end $$;

revoke execute on function public.student_stars(text) from public;
grant execute on function public.student_stars(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Verilerimi sil: ilerleme kayıtları da silinir (imza ve dönüş aynı).
-- Öğretmenin puanları öğretmenin verisidir, numarayla birlikte kalır.
-- ---------------------------------------------------------------------------

create or replace function public.student_delete_my_data(p_token text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  h text := public.sha256_hex(coalesce(p_token, ''));
  n integer;
begin
  perform public.check_rate('forget:' || left(h, 12), 10, 600);
  if not exists (select 1 from public.students st where st.token_hash = h) then
    raise exception 'Bu cihaz sınıfa bağlı değil.' using errcode = 'P0001';
  end if;
  delete from public.submissions su
   using public.students st
   where su.student_id = st.id and st.token_hash = h;
  delete from public.homework_progress hp
   using public.students st
   where hp.student_id = st.id and st.token_hash = h;
  delete from public.device_links dl
   using public.students st
   where dl.student_id = st.id and st.token_hash = h;
  update public.students st
     set nickname = null, avatar = null, push_token = null, joined_at = null, token_hash = null
   where st.token_hash = h;
  get diagnostics n = row_count;
  return n;
end $$;
