-- Öğretmen topluluğu: grup (pano) mesajları WhatsApp grubu gibi (2026-12-13, kullanıcı isteği).
--   * YANIT: mesajı kaydır / "Yanıtla" → yeni mesaj alıntılı (yanit_id, aynı panodan olmalı).
--   * SİL: kendi mesajını "Herkesten sil" (metin silinir, yerinde "Bu mesaj silindi") ya da herhangi bir mesajı
--     "Benden sil" (yalnız kendinden gizlenir, topluluk_mesaj_gizli).
--   * DÜZENLE: kendi mesajını ilk 15 dakikada ("düzenlendi"); denetim (bağlantı, kaba söz) yeniden yapılır.
-- YALNIZ EKLEME: eski topluluk_akis / topluluk_yaz / topluluk_sil aynen durur. Herkesten silinen mesaj gizli = true da olur,
-- böylece eski akış onu hiç göstermez; yeni akış (topluluk_akis2) yerinde "silindi" satırı gösterir.

alter table public.topluluk_mesaj
  add column if not exists yanit_id uuid references public.topluluk_mesaj(id) on delete set null,
  add column if not exists silindi_at timestamptz,
  add column if not exists duzenlendi_at timestamptz;

create table if not exists public.topluluk_mesaj_gizli (
  user_id uuid not null references auth.users(id) on delete cascade,
  mesaj_id uuid not null references public.topluluk_mesaj(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, mesaj_id)
);
alter table public.topluluk_mesaj_gizli enable row level security;
revoke all on public.topluluk_mesaj_gizli from anon, authenticated;

-- Akış (yeni): eski akışın aynısı + yanıt, silindi, düzenlendi; benden silinenler yok.
create or replace function public.topluluk_akis2(p_kanal text, p_once timestamptz default null, p_limit int default 50)
returns table (id uuid, user_id uuid, ad text, avatar text, foto text, okul_adi text, ilce text, il text, brans text, metin text,
  created_at timestamptz, benim boolean, silindi boolean, duzenlendi boolean,
  yanit_id uuid, yanit_metin text, yanit_ad text, yanit_benim boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  ben public.topluluk_profil := public.topluluk_profilim_okur();
begin
  if p_kanal not in ('okul', 'ilce', 'il', 'turkiye') then
    raise exception 'Geçersiz pano.' using errcode = 'P0001';
  end if;
  return query
    select m.id, m.user_id, t.display_name, t.avatar, pr.foto, pr.okul_adi, m.ilce, m.il, m.brans,
      case when m.silindi_at is null then m.metin else '' end,
      m.created_at, m.user_id = ben.user_id, m.silindi_at is not null, m.duzenlendi_at is not null,
      r.id,
      case when r.id is null then null when r.silindi_at is not null then 'Bu mesaj silindi' else left(r.metin, 200) end,
      rt.display_name, r.user_id = ben.user_id
    from public.topluluk_mesaj m
    join public.teachers t on t.id = m.user_id
    join public.topluluk_profil pr on pr.user_id = m.user_id and pr.aktif and not public.topluluk_kilitli(pr)
    left join public.topluluk_mesaj r on r.id = m.yanit_id
    left join public.teachers rt on rt.id = r.user_id
    where m.kanal = p_kanal
      and (p_kanal = 'turkiye' or m.brans = ben.brans)
      and public.topluluk_ayni_yer(p_kanal, ben, m.okul_kodu, m.il, m.ilce)
      and (not m.gizli or m.silindi_at is not null)
      and (p_once is null or m.created_at < p_once)
      and not public.topluluk_engelli(ben.user_id, m.user_id)
      and not exists (select 1 from public.topluluk_bildirim b where b.user_id = ben.user_id and b.mesaj_id = m.id)
      and not exists (select 1 from public.topluluk_mesaj_gizli g where g.user_id = ben.user_id and g.mesaj_id = m.id)
    order by m.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;

-- Yaz (yeni): eski topluluk_yaz'ın bütün denetimleri + yanıt.
create or replace function public.topluluk_yaz2(p_kanal text, p_metin text, p_yanit uuid default null)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  yeni uuid;
  ben public.topluluk_profil;
begin
  if p_yanit is not null then
    ben := public.topluluk_profilim_okur();
    if not exists (
      select 1 from public.topluluk_mesaj r
      where r.id = p_yanit and r.kanal = p_kanal and r.silindi_at is null
        and (p_kanal = 'turkiye' or r.brans = ben.brans)
        and public.topluluk_ayni_yer(p_kanal, ben, r.okul_kodu, r.il, r.ilce)) then
      raise exception 'Yanıtlanan mesaj bu grupta değil.' using errcode = 'P0001';
    end if;
  end if;
  yeni := public.topluluk_yaz(p_kanal, p_metin);
  if p_yanit is not null then
    update public.topluluk_mesaj set yanit_id = p_yanit where id = yeni;
  end if;
  return yeni;
end $$;

-- Sil: herkesten (yalnız kendi mesajı; metin silinir) ya da benden (herhangi bir görünen mesaj).
create or replace function public.topluluk_pano_sil(p_id uuid, p_herkesten boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u uuid := public.topluluk_ogretmen();
begin
  if coalesce(p_herkesten, false) then
    update public.topluluk_mesaj m set silindi_at = now(), metin = '-', gizli = true
    where m.id = p_id and m.user_id = u and m.silindi_at is null;
    if not found then
      raise exception 'Yalnız kendi mesajını herkesten silebilirsin.' using errcode = 'P0001';
    end if;
  else
    if not exists (select 1 from public.topluluk_mesaj m where m.id = p_id) then
      raise exception 'Bu mesaj silinemez.' using errcode = 'P0001';
    end if;
    insert into public.topluluk_mesaj_gizli (user_id, mesaj_id) values (u, p_id) on conflict do nothing;
  end if;
end $$;

-- Düzenle: kendi mesajı, silinmemiş, ilk 15 dakika.
create or replace function public.topluluk_pano_duzenle(p_id uuid, p_metin text)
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
  update public.topluluk_mesaj x set metin = m, duzenlendi_at = now()
  where x.id = p_id and x.user_id = u and x.silindi_at is null and x.created_at > now() - interval '15 minutes';
  if not found then
    raise exception 'Mesaj yalnız ilk 15 dakikada düzenlenebilir.' using errcode = 'P0001';
  end if;
end $$;

revoke all on function public.topluluk_akis2(text, timestamptz, int), public.topluluk_yaz2(text, text, uuid),
  public.topluluk_pano_sil(uuid, boolean), public.topluluk_pano_duzenle(uuid, text) from public, anon;
grant execute on function public.topluluk_akis2(text, timestamptz, int), public.topluluk_yaz2(text, text, uuid),
  public.topluluk_pano_sil(uuid, boolean), public.topluluk_pano_duzenle(uuid, text) to authenticated;
