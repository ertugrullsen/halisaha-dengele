/** Bir takımın girilebilecek en yüksek gol sayısı. */
export const MAX_SCORE = 99;

/** Skoru doğrular: 0–MAX_SCORE arasında tam sayı olmalı. Geçersizse `null` döner. */
export function parseScore(value: unknown): number | null {
  let score: number;
  if (typeof value === "number") {
    score = value;
  } else if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    score = Number(value.trim());
  } else {
    return null;
  }

  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return null;
  return score;
}
