-- Halı saha takım dengeleme — oyuncu silme
-- 002_match_functions.sql'den SONRA, Supabase SQL Editor'da tek seferde çalıştırılır.
-- Tekrar çalıştırılması güvenlidir.
--
-- Sorun: match_players.player_id → players.id "on delete restrict". Maça katılmış
-- bir oyuncu doğrudan silinemez (23503 hatası). "cascade" yapmak geçmiş maçların
-- kadrolarını bozar (skorlar ve puan değişimleri sahipsiz kalır).
--
-- Çözüm: yumuşak silme.
--   * Hiç maçı olmayan oyuncu tamamen silinir.
--   * Maç geçmişi olan oyuncu yalnızca arşivlenir (deleted_at doldurulur): oyuncu
--     listesinde ve takım kurarken görünmez, geçmiş maçlarda adı görünmeye devam eder.
--   * Sonucu girilmemiş (planlanmış) bir maçtaki oyuncu silinemez; önce maç
--     tamamlanmalı ya da iptal edilmeli.

-- ---------------------------------------------------------------------------
-- Arşiv sütunu
-- ---------------------------------------------------------------------------
alter table public.players
  add column if not exists deleted_at timestamptz;

-- Silinen bir oyuncunun adı yeni bir oyuncuya verilebilsin: benzersizlik yalnızca
-- aktif oyuncular arasında aranır.
drop index if exists public.players_name_unique;
create unique index players_name_unique
  on public.players (lower(trim(name)))
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- delete_player: oyuncuyu siler ya da arşivler.
-- Döndürdüğü değer: 'deleted' (tamamen silindi) veya 'archived' (arşivlendi).
-- ---------------------------------------------------------------------------
create or replace function public.delete_player(p_player_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Aynı anda maça eklenmesini / iki kez silinmesini önlemek için satırı kilitle.
  perform 1
  from public.players
  where id = p_player_id and deleted_at is null
  for update;

  if not found then
    raise exception 'Oyuncu bulunamadı. Sayfayı yenileyip tekrar deneyin.';
  end if;

  if exists (
    select 1
    from public.match_players mp
    join public.matches m on m.id = mp.match_id
    where mp.player_id = p_player_id and m.status = 'planned'
  ) then
    raise exception 'Bu oyuncu sonucu girilmemiş bir maçta. Önce maçın sonucunu girin ya da maçı iptal edin.';
  end if;

  if exists (select 1 from public.match_players where player_id = p_player_id) then
    update public.players set deleted_at = now() where id = p_player_id;
    return 'archived';
  end if;

  delete from public.players where id = p_player_id;
  return 'deleted';
end;
$$;

-- ---------------------------------------------------------------------------
-- create_match: silinmiş oyuncularla maç kaydedilmesin.
-- (002'deki tanımın aynısı + silinmiş oyuncu denetimi.)
-- ---------------------------------------------------------------------------
create or replace function public.create_match(p_team_a uuid[], p_team_b uuid[])
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_match_id uuid;
begin
  if coalesce(cardinality(p_team_a), 0) = 0 or coalesce(cardinality(p_team_b), 0) = 0 then
    raise exception 'Her iki takımda da en az bir oyuncu olmalı.';
  end if;
  if p_team_a && p_team_b then
    raise exception 'Bir oyuncu iki takımda birden olamaz.';
  end if;

  -- Oyuncu satırlarını kilitle: aynı anda silinemesinler.
  perform 1
  from public.players
  where id = any (p_team_a || p_team_b)
  for share;

  if exists (
    select 1 from public.players
    where id = any (p_team_a || p_team_b) and deleted_at is not null
  ) then
    raise exception 'Seçilen oyunculardan biri silinmiş. Sayfayı yenileyip takımları yeniden kurun.';
  end if;

  insert into public.matches default values
  returning id into v_match_id;

  insert into public.match_players (match_id, player_id, team)
  select v_match_id, player_id, 'A' from unnest(p_team_a) as player_id
  union all
  select v_match_id, player_id, 'B' from unnest(p_team_b) as player_id;

  return v_match_id;
end;
$$;

grant execute on function public.delete_player(uuid) to anon, authenticated;
grant execute on function public.create_match(uuid[], uuid[]) to anon, authenticated;
