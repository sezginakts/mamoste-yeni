-- Kurum lisansı (2026-12-08, kullanıcı kararı): anlaşmalı okulun öğretmenleri Premium'u ücretsiz kullanır.
-- Satış uygulama DIŞINDA (sözleşme + fatura); uygulamada kod, bağlantı, fiyat, "okulundan al" yazısı YOK.
-- Mağaza kuralları (docs/KURUM-LISANS.md):
--   App Store 3.1.3(b) — aynı Premium uygulama içinde IAP olarak da satıldığı için başka yerden edinilen Premium'a erişim serbest;
--   3.1.3(c) — kuruma doğrudan satış (örnek: "classroom management tools"); 3.1.1 — lisans anahtarı / QR / kod ile kilit açma YASAK
--   → lisans hesaba (e-posta / kullanıcı kimliği) sunucuda bağlanır, öğretmen hiçbir şey yazmaz.
--   Google Play Ödeme politikası 4. bölüm — uygulama içinde başka ödeme yoluna yönlendirme yok.
-- Yönetim yalnız sunucu panelinden / SQL'den (service role): anon ve authenticated tablolara hiç erişemez.
-- Yalnız EKLEME: yayındaki 1.0.x/1.1.x hiçbir şeyini değiştirmez.

create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 200),
  okul_kodu text,
  starts_on date not null default current_date,
  ends_on date not null,
  teacher_limit int check (teacher_limit is null or teacher_limit > 0),
  covers_parents boolean not null default false, -- veli Premium'u (veli IAP ürünü çıkmadan AÇILMAZ — docs/KURUM-LISANS.md)
  notes text,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table if not exists public.institution_members (
  institution_id uuid not null references public.institutions(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and position('@' in email) > 1),
  user_id uuid references auth.users(id) on delete set null, -- e-postası eşleşmeyen hesap (Apple "e-postamı gizle") için elle
  added_at timestamptz not null default now(),
  primary key (institution_id, email)
);
create index if not exists institution_members_user_idx on public.institution_members(user_id);

alter table public.institutions enable row level security;
alter table public.institution_members enable row level security;
revoke all on public.institutions from anon, authenticated;
revoke all on public.institution_members from anon, authenticated;

-- Öğretmen sınırı: sözleşmedeki sayıdan fazla e-posta eklenemez.
create or replace function public.institution_members_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare lim int; n int;
begin
  select teacher_limit into lim from public.institutions where id = new.institution_id;
  if lim is not null then
    select count(*) into n from public.institution_members where institution_id = new.institution_id;
    if n >= lim then
      raise exception 'Kurumun öğretmen sınırı dolu (%).', lim;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists institution_members_limit on public.institution_members;
create trigger institution_members_limit before insert on public.institution_members
  for each row execute function public.institution_members_limit();
revoke execute on function public.institution_members_limit() from public, anon, authenticated;

-- Giriş yapmış öğretmen: geçerli kurum lisansı var mı? { kurum, bitis } ya da null.
-- E-posta eşleşmesi yalnız DOĞRULANMIŞ e-postayla (başkasının adresini yazıp lisans almak olmasın).
create or replace function public.teacher_license()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('kurum', i.name, 'bitis', i.ends_on)
  from public.institution_members m
  join public.institutions i on i.id = m.institution_id
  left join auth.users u on u.id = auth.uid()
  where auth.uid() is not null
    and current_date between i.starts_on and i.ends_on
    and (m.user_id = auth.uid()
         or (u.email_confirmed_at is not null and m.email = lower(u.email)))
  order by i.ends_on desc
  limit 1
$$;
revoke execute on function public.teacher_license() from public, anon;
grant execute on function public.teacher_license() to authenticated;

-- Öğretmen hesabını silince (Ayarlar → Hesabımı sil; App Store 5.1.1(v), gizlilik politikası) kurumun verdiği e-posta kaydı da silinir.
create or replace function public.institution_members_hesap_silindi()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.institution_members
  where user_id = old.id or (old.email is not null and email = lower(old.email));
  return old;
end $$;
revoke execute on function public.institution_members_hesap_silindi() from public, anon, authenticated;
drop trigger if exists institution_members_hesap_silindi on auth.users;
create trigger institution_members_hesap_silindi before delete on auth.users
  for each row execute function public.institution_members_hesap_silindi();
