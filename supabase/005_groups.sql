-- Halı Saha Dengele — gruplar, hesaplar ve üyelik (1/3: GÜVENLİ EKLEME)
-- 004_delete_match.sql'den SONRA, Supabase SQL Editor'da tek seferde çalıştırılır.
-- Tekrar çalıştırılması güvenlidir.
--
-- Bu dosya yalnızca EKLEME yapar. Çalıştırıldıktan sonra mevcut site olduğu gibi
-- çalışmaya devam eder. Kilitleme (anonim erişimi kapatma) 007_lock_down.sql'dedir
-- ve yalnızca giriş sistemi yayına alındıktan sonra çalıştırılır.
--
-- Roller:
--   organizer: oyuncu ekler/siler, takım kurar, maç sonucu girer.
--   viewer   : davet linkiyle katılır, grubu yalnızca görür.

-- ---------------------------------------------------------------------------
-- Yedek: mevcut verinin kopyası. RLS açık ve kural yok, yani API'den erişilemez.
-- ---------------------------------------------------------------------------
create table if not exists public.backup_players       as table public.players;
create table if not exists public.backup_matches       as table public.matches;
create table if not exists public.backup_match_players as table public.match_players;
alter table public.backup_players       enable row level security;
alter table public.backup_matches       enable row level security;
alter table public.backup_match_players enable row level security;

-- ---------------------------------------------------------------------------
-- Profil: görünen ad (kayıt sırasında girilir, e-posta başkalarına gösterilmez).
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null check (length(trim(display_name)) between 1 and 40),
  created_at    timestamptz not null default now()
);
alter table public.profiles enable row level security;
grant select, update on public.profiles to authenticated;

drop policy if exists "profiles: kendi satırı okunur" on public.profiles;
create policy "profiles: kendi satırı okunur" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "profiles: kendi satırı güncellenir" on public.profiles;
create policy "profiles: kendi satırı güncellenir" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        'Kullanıcı'
      ),
      40
    )
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Bu tetikleme sonrası kayıt olanlar için; öncesinden hesabı olanlara profil aç.
insert into public.profiles (user_id, display_name)
select u.id, left(coalesce(nullif(split_part(coalesce(u.email, ''), '@', 1), ''), 'Kullanıcı'), 40)
from auth.users u
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- Gruplar ve üyelikler
-- ---------------------------------------------------------------------------
create table if not exists public.groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(trim(name)) between 1 and 60),
  invite_code  text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at   timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id   uuid not null references public.groups (id),
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null default 'viewer' check (role in ('organizer', 'viewer')),
  joined_at  timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_members_user_idx on public.group_members (user_id);

alter table public.groups        enable row level security;
alter table public.group_members enable row level security;

-- Üyelik denetimi: RLS kuralları group_members'ı okurken kendi kendini
-- tetiklemesin diye "security definer".
create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = (select auth.uid())
  );
$$;

create or replace function public.is_group_organizer(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = (select auth.uid()) and role = 'organizer'
  );
$$;

revoke execute on function public.is_group_member(uuid)    from public, anon;
revoke execute on function public.is_group_organizer(uuid) from public, anon;
grant  execute on function public.is_group_member(uuid)    to authenticated;
grant  execute on function public.is_group_organizer(uuid) to authenticated;

grant select, update on public.groups        to authenticated;
grant select, delete on public.group_members to authenticated;

drop policy if exists "groups: üyeler görür" on public.groups;
create policy "groups: üyeler görür" on public.groups
  for select to authenticated using (public.is_group_member(id));

drop policy if exists "groups: organizatör günceller" on public.groups;
create policy "groups: organizatör günceller" on public.groups
  for update to authenticated
  using (public.is_group_organizer(id)) with check (public.is_group_organizer(id));

drop policy if exists "group_members: üyeler görür" on public.group_members;
create policy "group_members: üyeler görür" on public.group_members
  for select to authenticated using (public.is_group_member(group_id));

-- Kişi kendi üyeliğini bırakabilir; organizatör başkasını çıkarabilir.
drop policy if exists "group_members: ayrılma ve çıkarma" on public.group_members;
create policy "group_members: ayrılma ve çıkarma" on public.group_members
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_group_organizer(group_id));

-- ---------------------------------------------------------------------------
-- Oyuncular ve maçlar artık bir gruba aittir.
-- Grup silme şimdilik yok: maç geçmişini koruyan kısıtlarla çakışmasın diye
-- group_id kısıtları "on delete" içermez.
-- ---------------------------------------------------------------------------
alter table public.players add column if not exists group_id uuid references public.groups (id);
alter table public.matches add column if not exists group_id uuid references public.groups (id);
create index if not exists players_group_idx on public.players (group_id);
create index if not exists matches_group_idx on public.matches (group_id, played_at desc);

-- Mevcut oyuncuları ve maçları ilk gruba taşı (en eski grup; yoksa "İlk Grup" açılır).
do $$
declare
  v_group uuid;
begin
  if exists (select 1 from public.players where group_id is null)
     or exists (select 1 from public.matches where group_id is null) then
    select id into v_group from public.groups order by created_at limit 1;
    if v_group is null then
      insert into public.groups (name) values ('İlk Grup') returning id into v_group;
    end if;
    update public.players set group_id = v_group where group_id is null;
    update public.matches set group_id = v_group where group_id is null;
  end if;
end;
$$;

-- Üyelik tabanlı kurallar. Eski "herkese açık" kurallar duruyor; ikisi birlikte
-- geçerli olur. Eskiler 007'de kaldırılır.
grant select, insert, update, delete on public.players, public.matches, public.match_players
  to authenticated;

drop policy if exists "players: üyeler görür" on public.players;
create policy "players: üyeler görür" on public.players
  for select to authenticated using (public.is_group_member(group_id));
drop policy if exists "players: organizatör yazar" on public.players;
create policy "players: organizatör yazar" on public.players
  for all to authenticated
  using (public.is_group_organizer(group_id)) with check (public.is_group_organizer(group_id));

drop policy if exists "matches: üyeler görür" on public.matches;
create policy "matches: üyeler görür" on public.matches
  for select to authenticated using (public.is_group_member(group_id));
drop policy if exists "matches: organizatör yazar" on public.matches;
create policy "matches: organizatör yazar" on public.matches
  for all to authenticated
  using (public.is_group_organizer(group_id)) with check (public.is_group_organizer(group_id));

drop policy if exists "match_players: üyeler görür" on public.match_players;
create policy "match_players: üyeler görür" on public.match_players
  for select to authenticated
  using (exists (
    select 1 from public.matches m
    where m.id = match_id and public.is_group_member(m.group_id)
  ));
drop policy if exists "match_players: organizatör yazar" on public.match_players;
create policy "match_players: organizatör yazar" on public.match_players
  for all to authenticated
  using (exists (
    select 1 from public.matches m
    where m.id = match_id and public.is_group_organizer(m.group_id)
  ))
  with check (exists (
    select 1 from public.matches m
    where m.id = match_id and public.is_group_organizer(m.group_id)
  ));

-- ---------------------------------------------------------------------------
-- create_group: grubu açar, açanı organizatör yapar, grubun id'sini döndürür.
-- ---------------------------------------------------------------------------
create or replace function public.create_group(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'Giriş yapmanız gerekir.';
  end if;
  if length(trim(coalesce(p_name, ''))) not between 1 and 60 then
    raise exception 'Grup adı 1 ile 60 karakter arasında olmalı.';
  end if;

  insert into public.groups (name) values (trim(p_name)) returning id into v_id;
  insert into public.group_members (group_id, user_id, role) values (v_id, v_uid, 'organizer');
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- join_group: davet koduyla gruba izleyici olarak katılır. Zaten üyeyse rolü
-- değişmez. Grubun id'sini döndürür.
-- ---------------------------------------------------------------------------
create or replace function public.join_group(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'Giriş yapmanız gerekir.';
  end if;

  select id into v_id from public.groups where invite_code = trim(coalesce(p_code, ''));
  if v_id is null then
    raise exception 'Davet bağlantısı geçersiz.';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (v_id, v_uid, 'viewer')
  on conflict (group_id, user_id) do nothing;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_match (grup sürümü): eski sürümle yan yana durur, eskisi 007'de kalkar.
-- Güvenlik invoker: kayıtlar RLS'e tabidir, yani yalnızca organizatör yazabilir.
-- ---------------------------------------------------------------------------
create or replace function public.create_match(p_group_id uuid, p_team_a uuid[], p_team_b uuid[])
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_match_id uuid;
  v_all      uuid[] := coalesce(p_team_a, '{}') || coalesce(p_team_b, '{}');
begin
  if coalesce(cardinality(p_team_a), 0) = 0 or coalesce(cardinality(p_team_b), 0) = 0 then
    raise exception 'Her iki takımda da en az bir oyuncu olmalı.';
  end if;
  if p_team_a && p_team_b then
    raise exception 'Bir oyuncu iki takımda birden olamaz.';
  end if;

  -- Oyuncu satırlarını kilitle: aynı anda silinemesinler.
  perform 1 from public.players where id = any (v_all) for share;

  if (
    select count(*) from public.players
    where id = any (v_all) and group_id = p_group_id and deleted_at is null
  ) <> cardinality(v_all) then
    raise exception 'Seçilen oyunculardan biri bu grupta yok ya da silinmiş. Sayfayı yenileyip takımları yeniden kurun.';
  end if;

  insert into public.matches (group_id) values (p_group_id)
  returning id into v_match_id;

  insert into public.match_players (match_id, player_id, team)
  select v_match_id, player_id, 'A' from unnest(p_team_a) as player_id
  union all
  select v_match_id, player_id, 'B' from unnest(p_team_b) as player_id;

  return v_match_id;
end;
$$;

revoke execute on function public.create_group(text)                 from public, anon;
revoke execute on function public.join_group(text)                   from public, anon;
revoke execute on function public.create_match(uuid, uuid[], uuid[]) from public, anon;
grant  execute on function public.create_group(text)                 to authenticated;
grant  execute on function public.join_group(text)                   to authenticated;
grant  execute on function public.create_match(uuid, uuid[], uuid[]) to authenticated;
