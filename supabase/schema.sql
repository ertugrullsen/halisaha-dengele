-- Halı saha takım dengeleme — veritabanı şeması
-- Supabase SQL Editor'da tek seferde çalıştırılır.
-- Tek kullanıcılı demo: giriş yok, RLS açık ama herkes okuyup yazabilir.

-- ---------------------------------------------------------------------------
-- Oyuncular
-- ---------------------------------------------------------------------------
create table public.players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 50),
  rating      integer not null default 1000 check (rating >= 0),
  created_at  timestamptz not null default now()
);

-- Aynı isim iki kez eklenmesin (büyük/küçük harf ve baştaki/sondaki boşluklar önemsiz).
create unique index players_name_unique on public.players (lower(trim(name)));

-- ---------------------------------------------------------------------------
-- Maçlar
-- ---------------------------------------------------------------------------
create table public.matches (
  id            uuid primary key default gen_random_uuid(),
  played_at     timestamptz not null default now(),
  team_a_score  integer check (team_a_score >= 0),
  team_b_score  integer check (team_b_score >= 0),
  status        text not null default 'planned'
                check (status in ('planned', 'completed', 'cancelled')),
  created_at    timestamptz not null default now(),

  -- Tamamlanan maçın iki skoru da girilmiş olmalı.
  constraint matches_completed_has_scores
    check (status <> 'completed' or (team_a_score is not null and team_b_score is not null))
);

create index matches_played_at_idx on public.matches (played_at desc);

-- ---------------------------------------------------------------------------
-- Maç kadroları
-- ---------------------------------------------------------------------------
create table public.match_players (
  match_id   uuid not null references public.matches (id) on delete cascade,
  player_id  uuid not null references public.players (id) on delete restrict,
  team       char(1) not null check (team in ('A', 'B')),
  primary key (match_id, player_id)
);

create index match_players_player_id_idx on public.match_players (player_id);

-- ---------------------------------------------------------------------------
-- Erişim: RLS açık, anon ve authenticated rolleri her şeyi yapabilir.
-- ---------------------------------------------------------------------------
alter table public.players       enable row level security;
alter table public.matches       enable row level security;
alter table public.match_players enable row level security;

grant select, insert, update, delete on public.players, public.matches, public.match_players
  to anon, authenticated;

create policy "players: herkese açık" on public.players
  for all to anon, authenticated using (true) with check (true);

create policy "matches: herkese açık" on public.matches
  for all to anon, authenticated using (true) with check (true);

create policy "match_players: herkese açık" on public.match_players
  for all to anon, authenticated using (true) with check (true);
