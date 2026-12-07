-- Veli takibi (2026-12-07, kullanıcı kararı).
--   * Veli hesap açmaz, şifre yok: öğrenci kendi profilinden 10 dakikalık tek kullanımlık "veli kodu" üretir,
--     veli kendi telefonunda (öğrenci uygulamasında "Veliyim") kodu yazar → cihaza veli anahtarı verilir.
--   * Veli ödev ayrıntısı görmez: yalnız her dersin genel durumu (ödev yapılmış / geç / eksik / bekleyen,
--     soru başarısı, öğretmenin artıları). Eksiler veliye de yansımaz (öğrenciye yansımadığı gibi).
--   * Öğretmen → veli mesajı (toplantı, sorun bildirimi…). Veli mesaj BAŞLATAMAZ; her mesaja yalnız BİR kez
--     kısa geri bildirim verir. Öğretmen her velinin "iletildi / görüldü / geri bildirim"ini görür.
--   * Bir öğrenciye en çok 4 veli cihazı bağlanır; öğrenci bağlı velileri görür ve kaldırabilir.
--   * Öğrenci "Verilerimi sil" derse (token_hash null) veli o öğrenciyi artık göremez: veli görünümü hep
--     öğrencinin GÜNCEL cihaz anahtarı üzerinden açılır.
-- Yalnız EKLEME — 1.0.x / 1.1.0 uyumlu: var olan tablo/sütun/fonksiyona dokunulmaz.

-- ---------------------------------------------------------------------------
-- Tablolar
-- ---------------------------------------------------------------------------

create table public.parents (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  push_token text check (push_token is null or char_length(push_token) <= 200),
  created_at timestamptz not null default now()
);

-- Veli ↔ öğrenci üyeliği (öğrencinin bağlandığı andaki bütün dersleri; sonradan katıldığı dersler de
-- aynı cihaz anahtarı üzerinden görünür).
create table public.parent_links (
  parent_id uuid not null references public.parents (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, student_id)
);
create index parent_links_student_idx on public.parent_links (student_id);

-- Öğrencinin ürettiği veli kodu (özet saklanır; 10 dk, tek kullanım).
create table public.parent_codes (
  id uuid primary key default gen_random_uuid(),
  student_token_hash text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index parent_codes_code_idx on public.parent_codes (code_hash);

-- Öğretmenden veliye mesaj (öğrenci başına).
create table public.parent_messages (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 600),
  created_at timestamptz not null default now()
);
create index parent_messages_student_idx on public.parent_messages (student_id, created_at desc);
create index parent_messages_class_idx on public.parent_messages (class_id);

-- Her velinin mesajla durumu: iletildi (uygulama mesajı çekti), görüldü (açtı), geri bildirim (bir kez).
create table public.parent_receipts (
  message_id uuid not null references public.parent_messages (id) on delete cascade,
  parent_id uuid not null references public.parents (id) on delete cascade,
  delivered_at timestamptz,
  seen_at timestamptz,
  reply text check (reply is null or char_length(reply) between 1 and 300),
  reply_at timestamptz,
  primary key (message_id, parent_id)
);
create index parent_receipts_parent_idx on public.parent_receipts (parent_id);

-- ---------------------------------------------------------------------------
-- Yetki: veli (anon) hiçbir tabloya doğrudan dokunamaz; öğretmen yalnız kendi sınıfı.
-- ---------------------------------------------------------------------------

alter table public.parents enable row level security;
alter table public.parent_links enable row level security;
alter table public.parent_codes enable row level security;
alter table public.parent_messages enable row level security;
alter table public.parent_receipts enable row level security;

revoke all on public.parents, public.parent_links, public.parent_codes, public.parent_messages, public.parent_receipts
  from anon, authenticated;

create policy "öğretmen kendi sınıfının veli bağlantılarını görür" on public.parent_links
  for select to authenticated
  using (exists (select 1 from public.students s where s.id = student_id and public.owns_class(s.class_id)));
grant select (parent_id, student_id, created_at) on public.parent_links to authenticated;

create policy "öğretmen kendi sınıfının veli mesajları" on public.parent_messages
  for all to authenticated
  using (public.owns_class(class_id))
  with check (
    public.owns_class(class_id)
    and exists (select 1 from public.students s where s.id = student_id and s.class_id = parent_messages.class_id)
  );
grant select, insert (class_id, student_id, body), delete on public.parent_messages to authenticated;

create policy "öğretmen kendi mesajlarının durumunu görür" on public.parent_receipts
  for select to authenticated
  using (exists (select 1 from public.parent_messages m where m.id = message_id and public.owns_class(m.class_id)));
grant select (message_id, parent_id, delivered_at, seen_at, reply, reply_at) on public.parent_receipts to authenticated;

-- ---------------------------------------------------------------------------
-- Yardımcı: veli anahtarını doğrula
-- ---------------------------------------------------------------------------

create or replace function public.verify_parent(p_token text)
returns public.parents
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p public.parents;
begin
  select * into p from public.parents x where x.token_hash = public.sha256_hex(coalesce(p_token, ''));
  if not found then
    raise exception 'Bu telefon veli olarak bağlı değil. Çocuğundan yeni veli kodu iste.' using errcode = 'P0001';
  end if;
  return p;
end $$;

-- Velinin görebildiği öğrenci üyelikleri: bağlı öğrencilerin GÜNCEL cihaz anahtarını taşıyan bütün satırlar.
create or replace function public.parent_student_ids(p_parent_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select st.id
    from public.students st
   where st.token_hash is not null
     and st.token_hash in (
       select s.token_hash from public.parent_links pl join public.students s on s.id = pl.student_id
        where pl.parent_id = p_parent_id and s.token_hash is not null)
$$;

-- ---------------------------------------------------------------------------
-- Öğrenci: veli kodu üret, bağlı velileri gör, kaldır
-- ---------------------------------------------------------------------------

create or replace function public.student_parent_code(p_token text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  h text := public.sha256_hex(coalesce(p_token, ''));
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text := '';
begin
  if not exists (select 1 from public.students st where st.token_hash = h) then
    raise exception 'Önce bir derse katılmalısın.' using errcode = 'P0001';
  end if;
  perform public.check_rate('pcode:' || left(h, 12), 10, 3600);
  for i in 1..8 loop
    code := code || substr(alphabet, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % length(alphabet)), 1);
  end loop;
  update public.parent_codes c set used_at = now() where c.student_token_hash = h and c.used_at is null;
  insert into public.parent_codes (student_token_hash, code_hash, expires_at)
  values (h, public.sha256_hex(code), now() + interval '10 minutes');
  return code;
end $$;

create or replace function public.student_parents(p_token text)
returns table (parent_id uuid, linked_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  h text := public.sha256_hex(coalesce(p_token, ''));
begin
  if not exists (select 1 from public.students st where st.token_hash = h) then
    raise exception 'Bu cihaz sınıfa bağlı değil.' using errcode = 'P0001';
  end if;
  return query
    select pl.parent_id, min(pl.created_at)
      from public.parent_links pl join public.students st on st.id = pl.student_id
     where st.token_hash = h
     group by pl.parent_id
     order by 2;
end $$;

create or replace function public.student_remove_parent(p_token text, p_parent_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  h text := public.sha256_hex(coalesce(p_token, ''));
begin
  if not exists (select 1 from public.students st where st.token_hash = h) then
    raise exception 'Bu cihaz sınıfa bağlı değil.' using errcode = 'P0001';
  end if;
  delete from public.parent_links pl
   using public.students st
   where pl.student_id = st.id and st.token_hash = h and pl.parent_id = p_parent_id;
end $$;

-- ---------------------------------------------------------------------------
-- Veli
-- ---------------------------------------------------------------------------

-- Kodu yaz: yeni veli anahtarı (ya da var olan veli cihazına yeni çocuk ekle). Döner: anahtar.
create or replace function public.parent_link(p_code text, p_parent_token text default null)
returns table (token text, error text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.parent_codes;
  p public.parents;
  t text;
  n integer;
begin
  perform public.check_rate('plink', 300, 600);
  select * into c from public.parent_codes x
   where x.code_hash = public.sha256_hex(upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')))
     and x.used_at is null and x.expires_at > now()
   order by x.created_at desc limit 1;
  if not found then
    return query select null::text, 'Kod geçersiz ya da süresi dolmuş. Çocuğundan yeni kod iste.';
    return;
  end if;
  if not exists (select 1 from public.students st where st.token_hash = c.student_token_hash) then
    return query select null::text, 'Öğrenci bulunamadı.';
    return;
  end if;

  if p_parent_token is not null then
    select * into p from public.parents x where x.token_hash = public.sha256_hex(p_parent_token);
  end if;
  if p.id is null then
    t := encode(extensions.gen_random_bytes(24), 'hex');
    insert into public.parents (token_hash) values (public.sha256_hex(t)) returning * into p;
  else
    t := p_parent_token;
  end if;

  select count(distinct pl.parent_id) into n
    from public.parent_links pl join public.students st on st.id = pl.student_id
   where st.token_hash = c.student_token_hash and pl.parent_id <> p.id;
  if n >= 4 then
    return query select null::text, 'Bu öğrenciye en çok 4 veli telefonu bağlanabilir. Öğrenci profilinden birini kaldırabilir.';
    return;
  end if;

  update public.parent_codes x set used_at = now() where x.id = c.id;
  insert into public.parent_links (parent_id, student_id)
    select p.id, st.id from public.students st where st.token_hash = c.student_token_hash
  on conflict do nothing;
  return query select t, null::text;
end $$;

-- Velinin ekranı: her ders için genel durum + öğretmen mesajları. Çekilen mesajlar "iletildi" olur.
create or replace function public.parent_feed(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.parents := public.verify_parent(p_token);
  bugun date := (now() at time zone 'Europe/Istanbul')::date;
  dersler jsonb;
  mesajlar jsonb;
begin
  -- Görünen bütün mesajlar için durum satırı aç (iletildi).
  insert into public.parent_receipts (message_id, parent_id, delivered_at)
    select m.id, p.id, now()
      from public.parent_messages m
     where m.student_id in (select public.parent_student_ids(p.id))
  on conflict (message_id, parent_id) do update
     set delivered_at = coalesce(public.parent_receipts.delivered_at, excluded.delivered_at);

  with uye as (
    select st.id, st.number, st.class_id, st.joined_at, c.name as class_name, c.branch, t.display_name as teacher_name
      from public.students st
      join public.classes c on c.id = st.class_id
      join public.teachers t on t.id = c.teacher_id
     where st.id in (select public.parent_student_ids(p.id))
  ),
  odev as (
    select u.id as sid, h.id, h.due_date,
           sb.submitted_at,
           (sb.submitted_at at time zone 'Europe/Istanbul')::date as teslim_gunu,
           sb.results
      from uye u
      join public.homeworks h on h.class_id = u.class_id and (h.target_student_id is null or h.target_student_id = u.id)
      left join lateral (
        select x.submitted_at, x.results
          from public.submissions x
         where x.homework_id = h.id and x.student_id = u.id
         order by x.submitted_at desc limit 1
      ) sb on true
  ),
  ozet as (
    select o.sid,
           count(*) as toplam,
           count(*) filter (where o.submitted_at is not null and (o.due_date is null or o.teslim_gunu <= o.due_date)) as zamaninda,
           count(*) filter (where o.submitted_at is not null and o.due_date is not null and o.teslim_gunu > o.due_date) as gec,
           count(*) filter (where o.submitted_at is null and o.due_date is not null and o.due_date < bugun) as eksik,
           count(*) filter (where o.submitted_at is null and (o.due_date is null or o.due_date >= bugun)) as bekleyen,
           max(o.submitted_at) as son_teslim
      from odev o group by o.sid
  ),
  dogru as (
    select o.sid,
           count(*) filter (where jsonb_typeof(r.value) = 'number') as soru,
           count(*) filter (where jsonb_typeof(r.value) = 'number' and r.value::text::numeric > 0) as dogru
      from odev o, jsonb_each(case when jsonb_typeof(o.results) = 'object' then o.results else '{}'::jsonb end) r
     group by o.sid
  ),
  arti as (
    select cp.student_id as sid,
           coalesce(sum(cp.delta) filter (where cp.delta > 0), 0) as toplam,
           coalesce(sum(cp.delta) filter (where cp.delta > 0 and cp.day >= (public.week_start() at time zone 'Europe/Istanbul')::date), 0) as hafta
      from public.class_points cp
     where cp.student_id in (select u.id from uye u)
     group by cp.student_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'student_id', u.id, 'class_name', u.class_name, 'branch', u.branch, 'teacher_name', u.teacher_name,
           'number', u.number,
           'odev_toplam', coalesce(oz.toplam, 0), 'zamaninda', coalesce(oz.zamaninda, 0), 'gec', coalesce(oz.gec, 0),
           'eksik', coalesce(oz.eksik, 0), 'bekleyen', coalesce(oz.bekleyen, 0), 'son_teslim', oz.son_teslim,
           'soru', coalesce(d.soru, 0), 'dogru', coalesce(d.dogru, 0),
           'arti', coalesce(a.toplam, 0), 'arti_hafta', coalesce(a.hafta, 0)
         ) order by u.branch, u.class_name), '[]'::jsonb)
    into dersler
    from uye u
    left join ozet oz on oz.sid = u.id
    left join dogru d on d.sid = u.id
    left join arti a on a.sid = u.id;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', m.id, 'student_id', m.student_id, 'class_name', c.name, 'branch', c.branch,
           'teacher_name', t.display_name, 'body', m.body, 'created_at', m.created_at,
           'seen_at', r.seen_at, 'reply', r.reply, 'reply_at', r.reply_at
         ) order by m.created_at desc), '[]'::jsonb)
    into mesajlar
    from public.parent_messages m
    join public.classes c on c.id = m.class_id
    join public.teachers t on t.id = c.teacher_id
    left join public.parent_receipts r on r.message_id = m.id and r.parent_id = p.id
   where m.student_id in (select public.parent_student_ids(p.id))
     and m.created_at > now() - interval '180 days';

  return jsonb_build_object('dersler', dersler, 'mesajlar', mesajlar);
end $$;

-- Veli mesajı açtı.
create or replace function public.parent_seen(p_token text, p_message_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.parents := public.verify_parent(p_token);
begin
  if not exists (select 1 from public.parent_messages m
                  where m.id = p_message_id and m.student_id in (select public.parent_student_ids(p.id))) then
    raise exception 'Mesaj bulunamadı.' using errcode = 'P0001';
  end if;
  insert into public.parent_receipts (message_id, parent_id, delivered_at, seen_at)
  values (p_message_id, p.id, now(), now())
  on conflict (message_id, parent_id) do update
     set seen_at = coalesce(public.parent_receipts.seen_at, now()),
         delivered_at = coalesce(public.parent_receipts.delivered_at, now());
end $$;

-- Veli geri bildirimi: her mesaja yalnız BİR kez, en çok 300 karakter.
create or replace function public.parent_reply(p_token text, p_message_id uuid, p_reply text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.parents := public.verify_parent(p_token);
  r text := nullif(left(trim(coalesce(p_reply, '')), 300), '');
begin
  if r is null then
    raise exception 'Geri bildirim boş olamaz.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.parent_messages m
                  where m.id = p_message_id and m.student_id in (select public.parent_student_ids(p.id))) then
    raise exception 'Mesaj bulunamadı.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.parent_receipts x
              where x.message_id = p_message_id and x.parent_id = p.id and x.reply is not null) then
    raise exception 'Bu mesaja zaten geri bildirim verdin.' using errcode = 'P0001';
  end if;
  insert into public.parent_receipts (message_id, parent_id, delivered_at, seen_at, reply, reply_at)
  values (p_message_id, p.id, now(), now(), r, now())
  on conflict (message_id, parent_id) do update
     set reply = excluded.reply, reply_at = now(),
         seen_at = coalesce(public.parent_receipts.seen_at, now()),
         delivered_at = coalesce(public.parent_receipts.delivered_at, now());
end $$;

create or replace function public.parent_set_push_token(p_token text, p_push_token text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.parents := public.verify_parent(p_token);
begin
  update public.parents x set push_token = nullif(left(trim(coalesce(p_push_token, '')), 200), '') where x.id = p.id;
end $$;

-- Veli bağlantısını kaldır (velinin kendi telefonundan): veli kaydı ve durumları silinir.
create or replace function public.parent_unlink(p_token text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.parents := public.verify_parent(p_token);
begin
  delete from public.parents x where x.id = p.id;
end $$;

-- ---------------------------------------------------------------------------
-- Bildirim: öğretmen mesaj gönderince bağlı velilerin telefonuna
-- ---------------------------------------------------------------------------

create or replace function public.notify_parent_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  msgs jsonb;
  c public.classes;
begin
  select * into c from public.classes cl where cl.id = new.class_id;
  select jsonb_agg(jsonb_build_object(
           'to', x.push_token,
           'title', '✉️ Öğretmenden mesaj · ' || public.branch_label(c.branch),
           'body', left(new.body, 140),
           'sound', 'default',
           'data', jsonb_build_object('type', 'veli-mesaj', 'messageId', new.id)))
    into msgs
    from public.parents x
   where x.push_token is not null
     and x.id in (select pl.parent_id from public.parent_links pl join public.students s on s.id = pl.student_id
                   where s.token_hash is not null
                     and s.token_hash = (select st.token_hash from public.students st where st.id = new.student_id));
  if msgs is not null then
    begin
      perform net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        body := msgs,
        headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
      );
    exception when others then
      null; -- bildirim gitmese de mesaj kaydedilir
    end;
  end if;
  return new;
end $$;

create trigger parent_messages_notify
  after insert on public.parent_messages
  for each row execute function public.notify_parent_message();

-- ---------------------------------------------------------------------------
-- Fonksiyon yetkileri
-- ---------------------------------------------------------------------------

revoke execute on function public.verify_parent(text) from public, anon, authenticated;
revoke execute on function public.parent_student_ids(uuid) from public, anon, authenticated;
revoke execute on function public.notify_parent_message() from public, anon, authenticated;

revoke execute on function public.student_parent_code(text) from public;
revoke execute on function public.student_parents(text) from public;
revoke execute on function public.student_remove_parent(text, uuid) from public;
revoke execute on function public.parent_link(text, text) from public;
revoke execute on function public.parent_feed(text) from public;
revoke execute on function public.parent_seen(text, uuid) from public;
revoke execute on function public.parent_reply(text, uuid, text) from public;
revoke execute on function public.parent_set_push_token(text, text) from public;
revoke execute on function public.parent_unlink(text) from public;

grant execute on function public.student_parent_code(text) to anon, authenticated;
grant execute on function public.student_parents(text) to anon, authenticated;
grant execute on function public.student_remove_parent(text, uuid) to anon, authenticated;
grant execute on function public.parent_link(text, text) to anon, authenticated;
grant execute on function public.parent_feed(text) to anon, authenticated;
grant execute on function public.parent_seen(text, uuid) to anon, authenticated;
grant execute on function public.parent_reply(text, uuid, text) to anon, authenticated;
grant execute on function public.parent_set_push_token(text, text) to anon, authenticated;
grant execute on function public.parent_unlink(text) to anon, authenticated;
