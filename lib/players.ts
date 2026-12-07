import { connection } from "next/server";
import type { Player } from "./balance";
import { supabase } from "./supabase";

/** Tüm oyuncular, puana göre azalan sırada. Her istekte veritabanından taze okunur. */
export async function getPlayers(): Promise<Player[]> {
  await connection();

  const { data, error } = await supabase
    .from("players")
    .select("id, name, rating")
    .order("rating", { ascending: false })
    .order("name", { ascending: true });

  if (error) throw new Error(`Oyuncular okunamadı: ${error.message}`);
  return data;
}
