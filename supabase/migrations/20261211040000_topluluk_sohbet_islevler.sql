-- Öğretmen topluluğu, 5. adım (2026-12-11, kullanıcı isteği: "mesaj kısmı WhatsApp'taki gibi olsun"; çeviri istenmedi):
--   * YANIT: mesajı kaydır / "Yanıtla" → yeni mesaj alıntılı (yanit_id, aynı sohbetten olmalı).
--   * SİL: kendi mesajını "herkesten sil" (metin silinir, "Bu mesaj silindi" görünür) ya da herhangi bir mesajı "benden sil"
--     (yalnız kendinden gizlenir, topluluk_dm_gizli).
--   * DÜZENLE: kendi mesajını ilk 15 dakikada ("düzenlendi" etiketi); denetim (bağlantı, kaba söz) yeniden yapılır.
--   * TEPKİ: iki taraf da mesaja tek emoji koyar (👍 ❤️ 😂 😮 😢 🙏), aynısına dokununca kalkar.
-- Yalnız topluluk sohbeti değişir; yayındaki 1.0.x/1.1.x bunları kullanmaz.

alter table public.topluluk_dm
  add column if not exists yanit_id uuid references public.topluluk_dm(id) on delete set null,
  add column if not exists silindi_at timestamptz,
  add column if not exists duzenlendi_at timestamptz,
  add column if not exists tepki_gonderen text check (tepki_gonderen is null or char_length(tepki_gonderen) <= 8),
  add column if not exists tepki_alici text check (tepki_alici is null or char_length(tepki_alici) <= 8);

create table if not exists public.topluluk_dm_gizli (
  user_id uuid not null references auth.users(id) on delete cascade,
  dm_id uuid not null references public.topluluk_dm(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, dm_id)
);
alter table public.topluluk_dm_gizli enable row level security;
revoke all on public.topluluk_dm_gizli from anon, authenticated;

-- Benim göremeyeceğim mesaj: bildirdiğim ya da benden sildiğim.
create or replace function public.topluluk_dm_gorunmez(u uuid, d uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.topluluk_bildirim b where b.user_id = u and b.dm_id = d)
      or exists (select 1 from public.topluluk_dm_gizli g where g.user_id = u and g.dm_id = d);
$$;

drop function if exists public.topluluk_dm_gonder(uuid, text);
create or replace function public.topluluk_dm_gonder(p_alici uuid, p_metin text, p_yanit uuid default null)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
  m text := public.topluluk_metin_denetle(p_metin);
  yeni uuid;
begin
  if p_alici = u or not public.topluluk_aktif_mi(p_alici) then
    raise exception 'Bu öğretmene mesaj gönderilemez.' using errcode = 'P0001';
  end if;
  if public.topluluk_engelli(u, p_alici) then
    raise exception 'Bu öğretmenle mesajlaşamazsın.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.topluluk_profil p where p.user_id = p_alici and p.mesaj_kapali) then
    raise exception 'Bu öğretmen mesaja kapalı.' using errcode = 'P0001';
  end if;
  if p_yanit is not null and not exists (
    select 1 from public.topluluk_dm d where d.id = p_yanit
      and ((d.gonderen = u and d.alici = p_alici) or (d.gonderen = p_alici and d.alici = u))) then
    raise exception 'Yanıtlanan mesaj bu sohbette değil.' using errcode = 'P0001';
  end if;
  perform public.check_rate('topluluk-dm:' || u::text, 60, 600);
  insert into public.topluluk_dm (gonderen, alici, metin, yanit_id) values (u, p_alici, m, p_yanit) returning topluluk_dm.id into yeni;
  return yeni;
end $$;

drop function if exists public.topluluk_dm_mesajlar(uuid);
create or replace function public.topluluk_dm_mesajlar(p_diger uuid)
returns table (id uuid, benim boolean, metin text, created_at timestamptz, okundu boolean, silindi boolean, duzenlendi boolean,
               yanit_id uuid, yanit_metin text, yanit_benim boolean, tepki_ben text, tepki_o text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
begin
  update public.topluluk_dm d set okundu_at = now() where d.alici = u and d.gonderen = p_diger and d.okundu_at is null;
  return query
    select x.* from (
      select d.id, d.gonderen = u,
             case when d.silindi_at is null then d.metin end,
             d.created_at, d.okundu_at is not null, d.silindi_at is not null, d.duzenlendi_at is not null,
             d.yanit_id,
             case when y.id is null then null when y.silindi_at is not null then 'Bu mesaj silindi' else left(y.metin, 200) end,
             y.gonderen = u,
             case when d.gonderen = u then d.tepki_gonderen else d.tepki_alici end,
             case when d.gonderen = u then d.tepki_alici else d.tepki_gonderen end
      from public.topluluk_dm d
      left join public.topluluk_dm y on y.id = d.yanit_id
      where ((d.gonderen = u and d.alici = p_diger) or (d.gonderen = p_diger and d.alici = u))
        and not public.topluluk_dm_gorunmez(u, d.id)
      order by d.created_at desc
      limit 200
    ) x order by x.created_at;
end $$;

-- Sohbet listesi: son mesaj silindiyse "Bu mesaj silindi"; benden sildiklerim sayılmaz.
create or replace function public.topluluk_dm_sohbetler()
returns table (diger uuid, ad text, avatar text, foto text, son_metin text, son_at timestamptz, son_benim boolean, okunmamis int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
begin
  return query
    with k as (
      select case when d.gonderen = u then d.alici else d.gonderen end as o, d.*
      from public.topluluk_dm d
      where (d.gonderen = u or d.alici = u)
        and not public.topluluk_dm_gorunmez(u, d.id)
    ), son as (
      select distinct on (k.o) k.o, case when k.silindi_at is null then k.metin else 'Bu mesaj silindi' end as metin,
             k.created_at, k.gonderen = u as benim
      from k order by k.o, k.created_at desc
    )
    select s.o, t.display_name, t.avatar, p.foto, s.metin, s.created_at, s.benim,
           (select count(*)::int from k where k.o = s.o and k.alici = u and k.okundu_at is null)
    from son s
    join public.teachers t on t.id = s.o
    join public.topluluk_profil p on p.user_id = s.o and p.aktif
    where not public.topluluk_engelli(u, s.o)
    order by s.created_at desc;
end $$;

-- Sil: herkesten (yalnız kendi mesajı; metin silinir) ya da benden (herhangi bir mesaj, yalnız benden gizlenir).
create or replace function public.topluluk_dm_sil(p_id uuid, p_herkesten boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
begin
  if coalesce(p_herkesten, false) then
    update public.topluluk_dm d set silindi_at = now(), metin = '-', tepki_gonderen = null, tepki_alici = null
    where d.id = p_id and d.gonderen = u and d.silindi_at is null;
    if not found then
      raise exception 'Yalnız kendi mesajını herkesten silebilirsin.' using errcode = 'P0001';
    end if;
  else
    if not exists (select 1 from public.topluluk_dm d where d.id = p_id and (d.gonderen = u or d.alici = u)) then
      raise exception 'Bu mesaj silinemez.' using errcode = 'P0001';
    end if;
    insert into public.topluluk_dm_gizli (user_id, dm_id) values (u, p_id) on conflict do nothing;
  end if;
end $$;

-- Düzenle: kendi mesajı, silinmemiş, ilk 15 dakika.
create or replace function public.topluluk_dm_duzenle(p_id uuid, p_metin text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
  m text := public.topluluk_metin_denetle(p_metin);
begin
  update public.topluluk_dm d set metin = m, duzenlendi_at = now()
  where d.id = p_id and d.gonderen = u and d.silindi_at is null and d.created_at > now() - interval '15 minutes';
  if not found then
    raise exception 'Mesaj yalnız ilk 15 dakikada düzenlenebilir.' using errcode = 'P0001';
  end if;
end $$;

-- Tepki: iki taraf da tek emoji; boş = kaldır.
create or replace function public.topluluk_dm_tepki(p_id uuid, p_emoji text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen_aktif();
  e text := nullif(btrim(coalesce(p_emoji, '')), '');
begin
  if e is not null and e not in ('👍', '❤️', '😂', '😮', '😢', '🙏') then
    raise exception 'Bu tepki kullanılamaz.' using errcode = 'P0001';
  end if;
  update public.topluluk_dm d
    set tepki_gonderen = case when d.gonderen = u then e else d.tepki_gonderen end,
        tepki_alici = case when d.alici = u then e else d.tepki_alici end
  where d.id = p_id and (d.gonderen = u or d.alici = u) and d.silindi_at is null
    and not public.topluluk_engelli(d.gonderen, d.alici);
  if not found then
    raise exception 'Bu mesaja tepki verilemez.' using errcode = 'P0001';
  end if;
end $$;

revoke all on function public.topluluk_dm_gorunmez(uuid, uuid), public.topluluk_dm_gonder(uuid, text, uuid), public.topluluk_dm_mesajlar(uuid),
  public.topluluk_dm_sohbetler(), public.topluluk_dm_sil(uuid, boolean), public.topluluk_dm_duzenle(uuid, text),
  public.topluluk_dm_tepki(uuid, text) from public, anon;
grant execute on function public.topluluk_dm_gonder(uuid, text, uuid), public.topluluk_dm_mesajlar(uuid), public.topluluk_dm_sohbetler(),
  public.topluluk_dm_sil(uuid, boolean), public.topluluk_dm_duzenle(uuid, text), public.topluluk_dm_tepki(uuid, text) to authenticated;
