import { connection } from "next/server";
import { createClient } from "./supabase/server";

export type MatchStatus = "planned" | "completed" | "cancelled";

export type MatchPlayer = {
  id: string;
  name: string;
  ratingChange: number | null;
};

export type MatchSummary = {
  id: string;
  playedAt: string;
  status: MatchStatus;
  teamAScore: number | null;
  teamBScore: number | null;
  teamA: MatchPlayer[];
  teamB: MatchPlayer[];
};

type MatchRow = {
  id: string;
  played_at: string;
  status: MatchStatus;
  team_a_score: number | null;
  team_b_score: number | null;
  match_players: {
    team: "A" | "B";
    rating_change: number | null;
    players: { id: string; name: string } | null;
  }[];
};

export const RECENT_MATCH_LIMIT = 10;

/** Grubun en yeni maçları, kadrolarıyla birlikte. Her istekte taze okunur. */
export async function getRecentMatches(groupId: string): Promise<MatchSummary[]> {
  await connection();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("matches")
    .select(
      "id, played_at, status, team_a_score, team_b_score, match_players(team, rating_change, players(id, name))",
    )
    .eq("group_id", groupId)
    .is("deleted_at", null)
    .order("played_at", { ascending: false })
    .limit(RECENT_MATCH_LIMIT);

  if (error) throw new Error(`Maçlar okunamadı: ${error.message}`);

  // Tip üretilmediği için istemci "players" ilişkisini dizi sanıyor; match_players → players
  // çoka-bir ilişki olduğundan Supabase aslında tek nesne döndürür.
  return (data as unknown as MatchRow[]).map((row) => {
    const roster = (team: "A" | "B"): MatchPlayer[] =>
      row.match_players
        .filter((mp) => mp.team === team && mp.players)
        .map((mp) => ({ id: mp.players!.id, name: mp.players!.name, ratingChange: mp.rating_change }))
        .sort((a, b) => a.name.localeCompare(b.name, "tr"));

    return {
      id: row.id,
      playedAt: row.played_at,
      status: row.status,
      teamAScore: row.team_a_score,
      teamBScore: row.team_b_score,
      teamA: roster("A"),
      teamB: roster("B"),
    };
  });
}
