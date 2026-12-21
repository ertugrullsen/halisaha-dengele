-- Maç geçmişinden silme (yumuşak silme).
-- 003_delete_player.sql'den SONRA, Supabase SQL Editor'da çalıştırılır.
-- Tekrar çalıştırılması güvenlidir.
alter table public.matches
  add column if not exists deleted_at timestamptz;
