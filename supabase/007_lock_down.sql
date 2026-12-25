-- Halı Saha Dengele — gruplar (3/3: KİLİTLEME)
-- YALNIZCA şunlardan sonra çalıştırılır:
--   1) giriş sistemi içeren yeni site yayında,
--   2) 006_claim_first_group.sql çalıştı ve kendi hesabınla giriş yapabiliyorsun.
-- Bu dosyadan sonra anonim (girişsiz) hiçbir erişim kalmaz; eski site çalışmaz.
-- Tekrar çalıştırılması güvenlidir.

-- Eski site ile bu arada eklenmiş ve grubu olmayan satır kalmış olabilir.
do $$
declare
  v_group uuid;
begin
  select id into v_group from public.groups order by created_at limit 1;
  if v_group is not null then
    update public.players set group_id = v_group where group_id is null;
    update public.matches set group_id = v_group where group_id is null;
  end if;
end;
$$;

alter table public.players alter column group_id set not null;
alter table public.matches alter column group_id set not null;

-- Eski "herkese açık" kurallar
drop policy if exists "players: herkese açık"       on public.players;
drop policy if exists "matches: herkese açık"       on public.matches;
drop policy if exists "match_players: herkese açık" on public.match_players;

-- Anonim rolün tüm yetkileri
revoke all on public.players, public.matches, public.match_players from anon;
revoke execute on function public.delete_player(uuid)                      from public, anon;
revoke execute on function public.complete_match(uuid, integer, integer, jsonb) from public, anon;

-- Eski (grupsuz) create_match kalkar
drop function if exists public.create_match(uuid[], uuid[]);

-- Oyuncu adı artık grup içinde benzersiz
drop index if exists public.players_name_unique;
create unique index if not exists players_name_unique_per_group
  on public.players (group_id, lower(trim(name)))
  where deleted_at is null;
