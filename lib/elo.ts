/** Bir maçta bir oyuncunun kazanıp kaybedebileceği en yüksek puan. */
export const K_FACTOR = 32;

export type RatedPlayer = { id: string; rating: number };

export type RatingUpdate = {
  playerId: string;
  oldRating: number;
  newRating: number;
  change: number;
};

/** Standart Elo beklentisi: A tarafının kazanma olasılığı (0–1). */
export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + 10 ** ((ratingB - ratingA) / 400));
}

const average = (team: readonly RatedPlayer[]) =>
  team.reduce((sum, p) => sum + p.rating, 0) / team.length;

/**
 * Maç sonucuna göre her oyuncunun yeni puanını hesaplar.
 *
 * - Takımlar, oyuncu puanlarının ortalamasıyla temsil edilir.
 * - Sonuç yalnızca galibiyet (1), beraberlik (0,5) ya da mağlubiyettir (0); gol farkı önemsizdir.
 * - Değişim `K × (sonuç − beklenti)` olup tam sayıya yuvarlanır. Kazanan takımdaki herkes
 *   aynı miktarda kazanır, kaybeden takımdaki herkes aynı miktarda kaybeder.
 * - Puan 0'ın altına düşmez.
 */
export function calculateEloUpdates(
  teamA: readonly RatedPlayer[],
  teamB: readonly RatedPlayer[],
  scoreA: number,
  scoreB: number,
  k: number = K_FACTOR,
): RatingUpdate[] {
  if (teamA.length === 0 || teamB.length === 0) {
    throw new Error("Her iki takımda da en az bir oyuncu olmalı.");
  }
  for (const score of [scoreA, scoreB]) {
    if (!Number.isInteger(score) || score < 0) {
      throw new Error("Skorlar 0 veya pozitif tam sayı olmalı.");
    }
  }
  const idsA = new Set(teamA.map((p) => p.id));
  if (teamB.some((p) => idsA.has(p.id))) {
    throw new Error("Bir oyuncu iki takımda birden olamaz.");
  }

  const resultA = scoreA > scoreB ? 1 : scoreA < scoreB ? 0 : 0.5;
  const expectedA = expectedScore(average(teamA), average(teamB));
  // "+ 0", Math.round'un üretebileceği -0'ı 0'a çevirir.
  const deltaA = Math.round(k * (resultA - expectedA)) + 0;

  const apply = (player: RatedPlayer, delta: number): RatingUpdate => {
    const newRating = Math.max(0, player.rating + delta);
    return {
      playerId: player.id,
      oldRating: player.rating,
      newRating,
      change: newRating - player.rating,
    };
  };

  return [
    ...teamA.map((p) => apply(p, deltaA)),
    ...teamB.map((p) => apply(p, -deltaA)),
  ];
}
