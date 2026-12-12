-- Öğretmen topluluğu (2026-12-11, kullanıcı kararı): sohbetteki emoji TEPKİLERİ kaldırıldı.
-- topluluk_dm_tepki silinir, tepki sütunları kalkar, mesaj listesi ve "herkesten sil" tepkisiz yeniden kurulur.

drop function if exists public.topluluk_dm_tepki(uuid, text);

drop function if exists public.topluluk_dm_mesajlar(uuid);
create or replace function public.topluluk_dm_mesajlar(p_diger uuid)
returns table (id uuid, benim boolean, metin text, created_at timestamptz, okundu boolean, silindi boolean, duzenlendi boolean,
               yanit_id uuid, yanit_metin text, yanit_benim boolean)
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
             y.gonderen = u
      from public.topluluk_dm d
      left join public.topluluk_dm y on y.id = d.yanit_id
      where ((d.gonderen = u and d.alici = p_diger) or (d.gonderen = p_diger and d.alici = u))
        and not public.topluluk_dm_gorunmez(u, d.id)
      order by d.created_at desc
      limit 200
    ) x order by x.created_at;
end $$;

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
    update public.topluluk_dm d set silindi_at = now(), metin = '-'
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

alter table public.topluluk_dm drop column if exists tepki_gonderen, drop column if exists tepki_alici;

revoke all on function public.topluluk_dm_mesajlar(uuid), public.topluluk_dm_sil(uuid, boolean) from public, anon;
grant execute on function public.topluluk_dm_mesajlar(uuid), public.topluluk_dm_sil(uuid, boolean) to authenticated;
