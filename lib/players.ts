import { connection } from "next/server";
import type { Player } from "./balance";
import { createClient } from "./supabase/server";

/**
 * Gruptaki aktif (silinmemiş) oyuncular, puana göre azalan sırada.
 * Her istekte veritabanından taze okunur.
 */
export async function getPlayers(groupId: string): Promise<Player[]> {
  await connection();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("players")
    .select("id, name, rating")
    .eq("group_id", groupId)
    .is("deleted_at", null)
    .order("rating", { ascending: false })
    .order("name", { ascending: true });

  if (error) throw new Error(`Oyuncular okunamadı: ${error.message}`);
  return data;
}
