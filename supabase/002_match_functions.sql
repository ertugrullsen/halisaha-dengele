-- Halı saha takım dengeleme — maç kaydı ve sonuç fonksiyonları
-- schema.sql'den SONRA, Supabase SQL Editor'da tek seferde çalıştırılır.
-- Tekrar çalıştırılması güvenlidir.

-- ---------------------------------------------------------------------------
-- Maç başına puan değişimi (son maçlar listesinde "+16" gibi göstermek için).
-- Maç tamamlanana kadar boştur.
-- ---------------------------------------------------------------------------
alter table public.match_players
  add column if not exists rating_change integer;

-- ---------------------------------------------------------------------------
-- create_match: maçı ve kadrosunu tek seferde kaydeder, maçın id'sini döndürür.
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

  insert into public.matches default values
  returning id into v_match_id;

  insert into public.match_players (match_id, player_id, team)
  select v_match_id, player_id, 'A' from unnest(p_team_a) as player_id
  union all
  select v_match_id, player_id, 'B' from unnest(p_team_b) as player_id;

  return v_match_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- complete_match: skoru kaydeder, maçı tamamlar ve oyuncu puanlarını günceller.
-- Hepsi tek işlemdir: herhangi bir adım başarısız olursa hiçbir şey yazılmaz.
--
-- p_ratings: Elo hesabının sonucu (uygulama tarafında lib/elo.ts ile hesaplanır)
--   [{ "player_id": "...", "old_rating": 1000, "new_rating": 1016 }, ...]
-- old_rating, hesap yapılırken okunan puandır. Bir oyuncunun puanı o arada
-- değiştiyse işlem iptal edilir; böylece eski puanla hesaplanmış bir sonuç yazılmaz.
-- ---------------------------------------------------------------------------
create or replace function public.complete_match(
  p_match_id uuid,
  p_team_a_score integer,
  p_team_b_score integer,
  p_ratings jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_status text;
  v_roster_size integer;
  v_updated integer;
begin
  if p_team_a_score is null or p_team_b_score is null
     or p_team_a_score < 0 or p_team_b_score < 0 then
    raise exception 'Skorlar 0 veya pozitif tam sayı olmalı.';
  end if;

  -- Aynı maçın aynı anda iki kez tamamlanmasını engellemek için satırı kilitle.
  select status into v_status
  from public.matches
  where id = p_match_id
  for update;

  if not found then
    raise exception 'Maç bulunamadı.';
  end if;
  if v_status <> 'planned' then
    raise exception 'Bu maçın sonucu zaten girilmiş ya da maç iptal edilmiş.';
  end if;

  select count(*) into v_roster_size
  from public.match_players
  where match_id = p_match_id;

  if jsonb_typeof(p_ratings) <> 'array' or jsonb_array_length(p_ratings) <> v_roster_size then
    raise exception 'Puan listesi maç kadrosuyla uyuşmuyor.';
  end if;

  -- Yalnızca bu maçın kadrosundaki ve puanı hâlâ old_rating olan oyuncular güncellenir.
  with r as (
    select * from jsonb_to_recordset(p_ratings)
      as x(player_id uuid, old_rating integer, new_rating integer)
  ),
  updated as (
    update public.players p
    set rating = r.new_rating
    from r
    join public.match_players mp
      on mp.player_id = r.player_id and mp.match_id = p_match_id
    where p.id = r.player_id
      and p.rating = r.old_rating
    returning p.id
  )
  select count(*) into v_updated from updated;

  if v_updated <> v_roster_size then
    raise exception 'Bazı oyuncuların puanı bu arada değişti. Sayfayı yenileyip tekrar deneyin.';
  end if;

  update public.match_players mp
  set rating_change = r.new_rating - r.old_rating
  from jsonb_to_recordset(p_ratings) as r(player_id uuid, old_rating integer, new_rating integer)
  where mp.match_id = p_match_id
    and mp.player_id = r.player_id;

  update public.matches
  set team_a_score = p_team_a_score,
      team_b_score = p_team_b_score,
      status = 'completed'
  where id = p_match_id;
end;
$$;

-- Giriş sistemi olmayan demo: fonksiyonları herkes çağırabilir (tablolardaki RLS
-- kuralları da zaten herkese açık).
grant execute on function public.create_match(uuid[], uuid[]) to anon, authenticated;
grant execute on function public.complete_match(uuid, integer, integer, jsonb) to anon, authenticated;
