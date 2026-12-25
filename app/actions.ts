"use server";

import { refresh } from "next/cache";
import { balanceAlternatives, MAX_PLAYERS, type Teams } from "@/lib/balance";
import { calculateEloUpdates } from "@/lib/elo";
import { deleteOutcomeMessage, isUuid } from "@/lib/player-delete";
import { parseLevel, parseRating, MAX_RATING, MIN_RATING } from "@/lib/rating";
import { MAX_SCORE, parseScore } from "@/lib/score";
import { createClient } from "@/lib/supabase/server";

const MAX_NAME_LENGTH = 50;
const LOGIN_REQUIRED = "Devam etmek için giriş yapın.";
const ORGANIZER_REQUIRED = "Bu işlemi yalnızca grubun organizatörleri yapabilir.";

type Db = Awaited<ReturnType<typeof createClient>>;

/**
 * İşlemi yapan kişinin giriş yaptığını ve grubun üyesi olduğunu doğrular.
 * `organizerOnly` ise rolün organizatör olması da şart. Asıl güvenlik veritabanı
 * kurallarındadır (RLS); buradaki denetim kullanıcıya anlaşılır bir mesaj vermek içindir.
 */
async function groupAccess(
  groupId: unknown,
  organizerOnly: boolean,
): Promise<{ supabase: Db; groupId: string } | { error: string }> {
  if (!isUuid(groupId)) return { error: "Geçersiz grup." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: LOGIN_REQUIRED };

  const { data, error } = await supabase
    .from("group_members")
    .select("role")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    console.error("Üyelik doğrulanamadı:", error);
    return { error: "Üyelik doğrulanamadı. Lütfen tekrar deneyin." };
  }
  if (!data) return { error: "Bu grubun üyesi değilsiniz." };
  if (organizerOnly && data.role !== "organizer") return { error: ORGANIZER_REQUIRED };

  return { supabase, groupId };
}

export type AddPlayerState = { error?: string };

export async function addPlayer(
  _prev: AddPlayerState,
  formData: FormData,
): Promise<AddPlayerState> {
  const access = await groupAccess(formData.get("groupId"), true);
  if ("error" in access) return { error: access.error };
  const { supabase, groupId } = access;

  const name = String(formData.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (!name) return { error: "Oyuncu adı boş olamaz." };
  if (name.length > MAX_NAME_LENGTH) {
    return { error: `Oyuncu adı en fazla ${MAX_NAME_LENGTH} karakter olabilir.` };
  }

  const level = formData.get("level");
  const rating = parseLevel(typeof level === "string" ? level : null);
  if (rating === null) return { error: "Geçersiz seviye seçimi." };

  // Seviye seçilmediyse puan gönderilmez; veritabanı varsayılanı (1000) kullanılır.
  const { error } = await supabase
    .from("players")
    .insert(
      rating === undefined ? { group_id: groupId, name } : { group_id: groupId, name, rating },
    );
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

export type UpdateRatingResult = { error?: string };

export async function updatePlayerRating(
  groupId: string,
  playerId: string,
  value: unknown,
): Promise<UpdateRatingResult> {
  const access = await groupAccess(groupId, true);
  if ("error" in access) return { error: access.error };
  const { supabase } = access;

  if (!isUuid(playerId)) return { error: "Geçersiz oyuncu." };
  const rating = parseRating(value);
  if (rating === null) {
    return { error: `Puan ${MIN_RATING} ile ${MAX_RATING} arasında bir tam sayı olmalı.` };
  }

  const { data, error } = await supabase
    .from("players")
    .update({ rating })
    .eq("id", playerId)
    .eq("group_id", access.groupId)
    .is("deleted_at", null)
    .select("id");

  if (error) {
    console.error("Puan güncellenemedi:", error);
    return { error: "Puan güncellenemedi. Lütfen tekrar deneyin." };
  }
  if (data.length === 0) {
    return { error: "Oyuncu bulunamadı. Sayfayı yenileyip tekrar deneyin." };
  }

  refresh();
  return {};
}

export type DeletePlayerResult = { message: string } | { error: string };

/**
 * Oyuncuyu siler. Maç geçmişi olan oyuncu tamamen silinmez, arşivlenir; böylece
 * geçmiş maç kayıtları bozulmaz (bkz. supabase/003_delete_player.sql).
 */
export async function deletePlayer(
  groupId: string,
  playerId: string,
  name: string,
): Promise<DeletePlayerResult> {
  const access = await groupAccess(groupId, true);
  if ("error" in access) return { error: access.error };
  const { supabase } = access;

  if (!isUuid(playerId)) return { error: "Geçersiz oyuncu." };
  const displayName = typeof name === "string" && name ? name : "Oyuncu";

  const { data, error } = await supabase.rpc("delete_player", { p_player_id: playerId });
  if (error) {
    console.error("Oyuncu silinemedi:", error);
    return { error: rpcErrorMessage(error, "Oyuncu silinemedi. Lütfen tekrar deneyin.") };
  }

  const message = deleteOutcomeMessage(data, displayName);
  if (!message) {
    console.error("delete_player beklenmeyen sonuç döndürdü:", data);
    return { error: "Oyuncu silinemedi. Lütfen tekrar deneyin." };
  }

  refresh();
  return { message };
}

export type BuildTeamsResult = { options: Teams[] } | { error: string };

/**
 * Seçilen oyuncuların puanlarını veritabanından okuyup takımları kurar.
 * Puanlar istemciden alınmaz, böylece değiştirilemez. Grubun her üyesi (izleyici
 * dahil) takım kurabilir; bir şey kaydedilmez.
 */
export async function buildTeams(groupId: string, playerIds: string[]): Promise<BuildTeamsResult> {
  const access = await groupAccess(groupId, false);
  if ("error" in access) return { error: access.error };
  const { supabase } = access;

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
    .eq("group_id", access.groupId)
    .in("id", ids)
    .is("deleted_at", null);

  if (error) {
    console.error("Oyuncular okunamadı:", error);
    return { error: "Oyuncular okunamadı. Lütfen tekrar deneyin." };
  }
  if (data.length !== ids.length) {
    return { error: "Seçilen oyunculardan bazıları bulunamadı. Sayfayı yenileyip tekrar deneyin." };
  }

  return { options: balanceAlternatives(data) };
}

// ---------------------------------------------------------------------------
// Maçlar
// ---------------------------------------------------------------------------

export type MatchActionResult = { error?: string };

/** Supabase RPC hatalarını kullanıcıya gösterilecek Türkçe mesaja çevirir. */
function rpcErrorMessage(error: { code?: string; message: string }, fallback: string): string {
  // P0001: SQL fonksiyonundaki `raise exception` — mesajları zaten Türkçe.
  if (error.code === "P0001") return error.message;
  // 42501: veritabanı kuralı (RLS) reddetti.
  if (error.code === "42501") return ORGANIZER_REQUIRED;
  // PGRST202: fonksiyon bulunamadı (ilgili SQL dosyası çalıştırılmamış).
  if (error.code === "PGRST202") {
    return "Veritabanı fonksiyonu bulunamadı. supabase klasöründeki SQL dosyalarının hepsi sırayla çalıştırılmalı.";
  }
  if (error.code === "23503") return "Oyunculardan biri bulunamadı. Sayfayı yenileyip tekrar deneyin.";
  return fallback;
}

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((id) => typeof id === "string" && id.length > 0);

/** Kurulan takımları yeni bir maç olarak kaydeder (durum: planlandı). */
export async function saveMatch(
  groupId: string,
  teamAIds: string[],
  teamBIds: string[],
): Promise<MatchActionResult> {
  const access = await groupAccess(groupId, true);
  if ("error" in access) return { error: access.error };
  const { supabase } = access;

  if (!isIdList(teamAIds) || !isIdList(teamBIds) || teamAIds.length === 0 || teamBIds.length === 0) {
    return { error: "Her iki takımda da en az bir oyuncu olmalı." };
  }
  const all = [...teamAIds, ...teamBIds];
  if (new Set(all).size !== all.length) {
    return { error: "Bir oyuncu iki kez seçilmiş." };
  }
  if (all.length > MAX_PLAYERS) {
    return { error: `Bir maçta en fazla ${MAX_PLAYERS} oyuncu olabilir.` };
  }

  const { error } = await supabase.rpc("create_match", {
    p_group_id: access.groupId,
    p_team_a: teamAIds,
    p_team_b: teamBIds,
  });
  if (error) {
    console.error("Maç kaydedilemedi:", error);
    return { error: rpcErrorMessage(error, "Maç kaydedilemedi. Lütfen tekrar deneyin.") };
  }

  refresh();
  return {};
}

type RosterRow = {
  status: string;
  match_players: { team: "A" | "B"; players: { id: string; rating: number } | null }[];
};

/**
 * Skoru kaydeder ve oyuncu puanlarını Elo ile günceller.
 * Puanlar lib/elo.ts ile hesaplanır, hepsi complete_match RPC'si ile tek işlemde yazılır.
 */
export async function completeMatch(
  groupId: string,
  matchId: string,
  scoreAInput: unknown,
  scoreBInput: unknown,
): Promise<MatchActionResult> {
  const access = await groupAccess(groupId, true);
  if ("error" in access) return { error: access.error };
  const { supabase } = access;

  if (!isUuid(matchId)) return { error: "Geçersiz maç." };

  const scoreA = parseScore(scoreAInput);
  const scoreB = parseScore(scoreBInput);
  if (scoreA === null || scoreB === null) {
    return { error: `Skorlar 0 ile ${MAX_SCORE} arasında tam sayı olmalı.` };
  }

  const { data, error: readError } = await supabase
    .from("matches")
    .select("status, match_players(team, players(id, rating))")
    .eq("id", matchId)
    .eq("group_id", access.groupId)
    .maybeSingle();

  if (readError) {
    console.error("Maç okunamadı:", readError);
    return { error: "Maç okunamadı. Lütfen tekrar deneyin." };
  }
  // match_players → players çoka-bir ilişki: Supabase tek nesne döndürür (bkz. lib/matches.ts).
  const match = data as unknown as RosterRow | null;
  if (!match) return { error: "Maç bulunamadı." };
  if (match.status !== "planned") {
    return { error: "Bu maçın sonucu zaten girilmiş ya da maç iptal edilmiş." };
  }

  const roster = (team: "A" | "B") =>
    match.match_players
      .filter((mp) => mp.team === team && mp.players)
      .map((mp) => ({ id: mp.players!.id, rating: mp.players!.rating }));

  let updates;
  try {
    updates = calculateEloUpdates(roster("A"), roster("B"), scoreA, scoreB);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Puanlar hesaplanamadı." };
  }

  const { error } = await supabase.rpc("complete_match", {
    p_match_id: matchId,
    p_team_a_score: scoreA,
    p_team_b_score: scoreB,
    p_ratings: updates.map((u) => ({
      player_id: u.playerId,
      old_rating: u.oldRating,
      new_rating: u.newRating,
    })),
  });
  if (error) {
    console.error("Maç sonucu kaydedilemedi:", error);
    return { error: rpcErrorMessage(error, "Maç sonucu kaydedilemedi. Lütfen tekrar deneyin.") };
  }

  refresh();
  return {};
}

/** Oynanmamış (planlanmış) bir maçı iptal eder. Puanlar değişmez. */
export async function cancelMatch(groupId: string, matchId: string): Promise<MatchActionResult> {
  const access = await groupAccess(groupId, true);
  if ("error" in access) return { error: access.error };
  const { supabase } = access;

  if (!isUuid(matchId)) return { error: "Geçersiz maç." };

  const { data, error } = await supabase
    .from("matches")
    .update({ status: "cancelled" })
    .eq("id", matchId)
    .eq("group_id", access.groupId)
    .eq("status", "planned")
    .select("id");

  if (error) {
    console.error("Maç iptal edilemedi:", error);
    return { error: "Maç iptal edilemedi. Lütfen tekrar deneyin." };
  }
  if (data.length === 0) {
    return { error: "Yalnızca sonucu girilmemiş maçlar iptal edilebilir." };
  }

  refresh();
  return {};
}

/**
 * Maçı geçmişten kaldırır (yumuşak silme). Oyuncu puanları değişmez.
 * Sonucu beklenen maç silinemez; önce tamamlanmalı ya da iptal edilmeli.
 */
export async function deleteMatch(groupId: string, matchId: string): Promise<MatchActionResult> {
  const access = await groupAccess(groupId, true);
  if ("error" in access) return { error: access.error };
  const { supabase } = access;

  if (!isUuid(matchId)) return { error: "Geçersiz maç." };

  const { data, error } = await supabase
    .from("matches")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", matchId)
    .eq("group_id", access.groupId)
    .neq("status", "planned")
    .is("deleted_at", null)
    .select("id");

  if (error) {
    console.error("Maç silinemedi:", error);
    return { error: "Maç silinemedi. Lütfen tekrar deneyin." };
  }
  if (data.length === 0) {
    return { error: "Maç silinemedi. Sayfayı yenileyip tekrar deneyin." };
  }

  refresh();
  return {};
}
