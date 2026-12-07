-- Kurum lisansı yönetimi (2026-12-08): SQL yazmadan okul / öğretmen eklemek için "Kurum paneli" (tools/kurum/panel.html).
-- Panel yalnız giriş yapmış YÖNETİCİYLE çalışır: kurum_yoneticileri tablosundaki hesap. Yönetici eklemek yalnız SQL'den:
--   insert into public.kurum_yoneticileri (user_id) select id from auth.users where email = '<senin e-postan>';
-- Uygulama (öğretmen / öğrenci / veli) bu fonksiyonların hiçbirini kullanmaz. Yalnız EKLEME.

create table if not exists public.kurum_yoneticileri (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.kurum_yoneticileri enable row level security;
revoke all on public.kurum_yoneticileri from anon, authenticated;

create or replace function public.kurum_yonetici_mi()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from public.kurum_yoneticileri where user_id = auth.uid())
$$;

create or replace function public.kurum_yetki()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.kurum_yonetici_mi() then
    raise exception 'Bu işlem için yönetici hesabıyla giriş yapmalısın.';
  end if;
end $$;

-- Bir öğretmen satırı hangi hesaba denk geliyor (teacher_license() ile aynı kural: user_id ya da doğrulanmış e-posta).
create or replace function public.kurum_uye_hesabi(p_email text, p_user_id uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select u.id from auth.users u
  where u.id = p_user_id or (u.email_confirmed_at is not null and lower(u.email) = p_email)
  order by (u.id = p_user_id) desc nulls last
  limit 1
$$;

create or replace function public.kurum_listesi()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.kurum_yetki();
  return coalesce((
    select jsonb_agg(x order by x->>'ends_on' desc, x->>'name')
    from (
      select jsonb_build_object(
        'id', i.id, 'name', i.name, 'okul_kodu', i.okul_kodu, 'starts_on', i.starts_on, 'ends_on', i.ends_on,
        'teacher_limit', i.teacher_limit, 'notes', i.notes,
        'uye', (select count(*) from public.institution_members m where m.institution_id = i.id),
        'bagli', (select count(*) from public.institution_members m
                  where m.institution_id = i.id and public.kurum_uye_hesabi(m.email, m.user_id) is not null)
      ) as x
      from public.institutions i
    ) t), '[]'::jsonb);
end $$;

create or replace function public.kurum_kaydet(p_id uuid, p_name text, p_okul_kodu text, p_starts date, p_ends date,
                                               p_limit int, p_notes text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; n int;
begin
  perform public.kurum_yetki();
  if coalesce(btrim(p_name), '') = '' then raise exception 'Okul adı boş olamaz.'; end if;
  if p_ends is null or p_starts is null then raise exception 'Başlangıç ve bitiş tarihi gerekli.'; end if;
  if p_ends < p_starts then raise exception 'Bitiş tarihi başlangıçtan önce olamaz.'; end if;
  if p_limit is not null and p_limit < 1 then raise exception 'Öğretmen sınırı en az 1 olmalı.'; end if;
  if p_id is null then
    insert into public.institutions (name, okul_kodu, starts_on, ends_on, teacher_limit, notes)
    values (btrim(p_name), nullif(btrim(p_okul_kodu), ''), p_starts, p_ends, p_limit, nullif(btrim(p_notes), ''))
    returning id into v_id;
  else
    select count(*) into n from public.institution_members where institution_id = p_id;
    if p_limit is not null and n > p_limit then
      raise exception 'Bu okulda % öğretmen kayıtlı; sınır bundan az olamaz.', n;
    end if;
    update public.institutions set name = btrim(p_name), okul_kodu = nullif(btrim(p_okul_kodu), ''), starts_on = p_starts,
      ends_on = p_ends, teacher_limit = p_limit, notes = nullif(btrim(p_notes), '')
    where id = p_id returning id into v_id;
    if v_id is null then raise exception 'Okul bulunamadı.'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.kurum_sil(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.kurum_yetki();
  delete from public.institutions where id = p_id;
end $$;

create or replace function public.kurum_ogretmenleri(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.kurum_yetki();
  return coalesce((
    select jsonb_agg(jsonb_build_object('email', m.email, 'added_at', m.added_at,
                                        'hesap', h.id is not null, 'son_giris', u.last_sign_in_at)
                     order by (h.id is not null), m.email)
    from public.institution_members m
    left join lateral (select public.kurum_uye_hesabi(m.email, m.user_id) as id) h on true
    left join auth.users u on u.id = h.id
    where m.institution_id = p_id), '[]'::jsonb);
end $$;

-- Toplu ekleme: listedeki geçersiz / tekrarlı adresler atlanır, sınır dolunca durur. Sonuç sayılarla döner.
create or replace function public.kurum_ogretmen_ekle(p_id uuid, p_emails text[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare e text; lim int; n int; eklenen int := 0; zaten int := 0; hatali text[] := '{}'; kalan text[] := '{}';
begin
  perform public.kurum_yetki();
  select teacher_limit into lim from public.institutions where id = p_id;
  if not found then raise exception 'Okul bulunamadı.'; end if;
  foreach e in array coalesce(p_emails, '{}') loop
    e := lower(btrim(e));
    continue when e = '';
    if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then hatali := hatali || e; continue; end if;
    if exists (select 1 from public.institution_members where institution_id = p_id and email = e) then
      zaten := zaten + 1; continue;
    end if;
    select count(*) into n from public.institution_members where institution_id = p_id;
    if lim is not null and n >= lim then kalan := kalan || e; continue; end if;
    insert into public.institution_members (institution_id, email) values (p_id, e);
    eklenen := eklenen + 1;
  end loop;
  return jsonb_build_object('eklenen', eklenen, 'zaten', zaten, 'hatali', to_jsonb(hatali), 'sinir_dolu', to_jsonb(kalan));
end $$;

create or replace function public.kurum_ogretmen_sil(p_id uuid, p_email text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.kurum_yetki();
  delete from public.institution_members where institution_id = p_id and email = lower(btrim(p_email));
end $$;

revoke execute on function public.kurum_yetki() from public, anon, authenticated;
revoke execute on function public.kurum_uye_hesabi(text, uuid) from public, anon, authenticated;
revoke execute on function public.kurum_yonetici_mi() from public, anon;
revoke execute on function public.kurum_listesi() from public, anon;
revoke execute on function public.kurum_kaydet(uuid, text, text, date, date, int, text) from public, anon;
revoke execute on function public.kurum_sil(uuid) from public, anon;
revoke execute on function public.kurum_ogretmenleri(uuid) from public, anon;
revoke execute on function public.kurum_ogretmen_ekle(uuid, text[]) from public, anon;
revoke execute on function public.kurum_ogretmen_sil(uuid, text) from public, anon;
grant execute on function public.kurum_yonetici_mi() to authenticated;
grant execute on function public.kurum_listesi() to authenticated;
grant execute on function public.kurum_kaydet(uuid, text, text, date, date, int, text) to authenticated;
grant execute on function public.kurum_sil(uuid) to authenticated;
grant execute on function public.kurum_ogretmenleri(uuid) to authenticated;
grant execute on function public.kurum_ogretmen_ekle(uuid, text[]) to authenticated;
grant execute on function public.kurum_ogretmen_sil(uuid, text) to authenticated;
