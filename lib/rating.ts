/** Oyuncu eklerken seçilebilen başlangıç seviyeleri. */
export const LEVELS = [
  { label: "Başlangıç", rating: 800 },
  { label: "Orta", rating: 1000 },
  { label: "İyi", rating: 1200 },
  { label: "Çok iyi", rating: 1400 },
] as const;

/** Elle girilebilecek puan aralığı. */
export const MIN_RATING = 0;
export const MAX_RATING = 3000;

/**
 * Form'dan gelen seviye değerini çözer.
 * - Boş → `undefined` (veritabanındaki varsayılan puan, 1000, kullanılır)
 * - Tanımlı bir seviyenin puanı → o puan
 * - Diğer her şey → `null` (geçersiz)
 */
export function parseLevel(value: string | null): number | undefined | null {
  if (value === null || value === "") return undefined;
  const level = LEVELS.find((l) => String(l.rating) === value);
  return level ? level.rating : null;
}

/**
 * Elle girilen puanı doğrular: MIN_RATING–MAX_RATING aralığında bir tam sayı olmalı.
 * Metin olarak gelirse yalnızca rakamlardan oluşmalı. Geçersizse `null` döner.
 */
export function parseRating(value: unknown): number | null {
  let rating: number;
  if (typeof value === "number") {
    rating = value;
  } else if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    rating = Number(value.trim());
  } else {
    return null;
  }

  if (!Number.isInteger(rating) || rating < MIN_RATING || rating > MAX_RATING) {
    return null;
  }
  return rating;
}
