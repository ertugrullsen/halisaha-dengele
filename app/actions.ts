"use server";

import { refresh } from "next/cache";
import { balanceTeams, MAX_PLAYERS, type Teams } from "@/lib/balance";
import { supabase } from "@/lib/supabase";

const MAX_NAME_LENGTH = 50;

export type AddPlayerState = { error?: string };

export async function addPlayer(
  _prev: AddPlayerState,
  formData: FormData,
): Promise<AddPlayerState> {
  const name = String(formData.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (!name) return { error: "Oyuncu adı boş olamaz." };
  if (name.length > MAX_NAME_LENGTH) {
    return { error: `Oyuncu adı en fazla ${MAX_NAME_LENGTH} karakter olabilir.` };
  }

  const { error } = await supabase.from("players").insert({ name });
  if (error) {
    if (error.code === "23505") {
      return { error: `"${name}" adında bir oyuncu zaten var.` };
    }
    console.error("Oyuncu eklenemedi:", error);
    return { error: "Oyuncu eklenemedi. Lütfen tekrar deneyin." };
  }

  refresh();
  return {};
}

export type BuildTeamsResult = { teams: Teams } | { error: string };

/**
 * Seçilen oyuncuların puanlarını veritabanından okuyup takımları kurar.
 * Puanlar istemciden alınmaz, böylece değiştirilemez.
 */
export async function buildTeams(playerIds: string[]): Promise<BuildTeamsResult> {
  if (!Array.isArray(playerIds) || playerIds.some((id) => typeof id !== "string")) {
    return { error: "Geçersiz oyuncu seçimi." };
  }

  const ids = [...new Set(playerIds)];
  if (ids.length < 2) {
    return { error: "Takım kurmak için en az 2 oyuncu seçin." };
  }
  if (ids.length > MAX_PLAYERS) {
    return { error: `En fazla ${MAX_PLAYERS} oyuncu seçebilirsiniz.` };
  }

  const { data, error } = await supabase
    .from("players")
    .select("id, name, rating")
    .in("id", ids);

  if (error) {
    console.error("Oyuncular okunamadı:", error);
    return { error: "Oyuncular okunamadı. Lütfen tekrar deneyin." };
  }
  if (data.length !== ids.length) {
    return { error: "Seçilen oyunculardan bazıları bulunamadı. Sayfayı yenileyip tekrar deneyin." };
  }

  return { teams: balanceTeams(data) };
}
