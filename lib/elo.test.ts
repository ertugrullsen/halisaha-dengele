import { describe, expect, it } from "vitest";
import { calculateEloUpdates, expectedScore, K_FACTOR, type RatedPlayer } from "./elo";

const team = (prefix: string, ratings: number[]): RatedPlayer[] =>
  ratings.map((rating, i) => ({ id: `${prefix}${i + 1}`, rating }));

/** Oyuncu id'sine göre puan değişimi. */
function changes(updates: ReturnType<typeof calculateEloUpdates>) {
  return Object.fromEntries(updates.map((u) => [u.playerId, u.change]));
}

describe("expectedScore", () => {
  it("eşit puanlarda 0,5'tir", () => {
    expect(expectedScore(1000, 1000)).toBe(0.5);
  });

  it("400 puan farkında güçlü tarafın beklentisi yaklaşık 0,909'dur", () => {
    expect(expectedScore(1400, 1000)).toBeCloseTo(10 / 11, 6);
  });

  it("iki tarafın beklentileri toplamı 1'dir", () => {
    expect(expectedScore(1234, 987) + expectedScore(987, 1234)).toBeCloseTo(1, 10);
  });
});

describe("calculateEloUpdates", () => {
  it(`K=${K_FACTOR}: eşit takımlarda kazanan +16, kaybeden −16 alır`, () => {
    const updates = calculateEloUpdates(team("a", [1000, 1000]), team("b", [1000, 1000]), 3, 1);

    expect(changes(updates)).toEqual({ a1: 16, a2: 16, b1: -16, b2: -16 });
  });

  it("eşit takımlarda beraberlik puanı değiştirmez", () => {
    const updates = calculateEloUpdates(team("a", [1000]), team("b", [1000]), 2, 2);

    expect(updates.every((u) => u.change === 0 && u.newRating === u.oldRating)).toBe(true);
  });

  it("beraberlikte güçlü takım puan kaybeder, zayıf takım kazanır", () => {
    const updates = calculateEloUpdates(team("a", [1200]), team("b", [1000]), 1, 1);
    const c = changes(updates);

    expect(c.a1).toBeLessThan(0);
    expect(c.b1).toBe(-c.a1);
  });

  it("favori kazanınca az, sürpriz galibiyette çok puan değişir", () => {
    // Ortalama farkı 200 → favorinin beklentisi ≈ 0,7597.
    const strong = team("a", [1300, 1100]); // ortalama 1200
    const weak = team("b", [1000, 1000]); // ortalama 1000

    const favoriteWins = changes(calculateEloUpdates(strong, weak, 2, 0));
    expect(favoriteWins).toEqual({ a1: 8, a2: 8, b1: -8, b2: -8 });

    const upset = changes(calculateEloUpdates(strong, weak, 0, 2));
    expect(upset).toEqual({ a1: -24, a2: -24, b1: 24, b2: 24 });
  });

  it("takım ortalamasını kullanır: farklı kadro büyüklüklerinde de çalışır", () => {
    // A: 3 kişi, ortalama 1000. B: 2 kişi, ortalama 1000.
    const updates = calculateEloUpdates(team("a", [900, 1000, 1100]), team("b", [800, 1200]), 1, 0);

    expect(changes(updates)).toEqual({ a1: 16, a2: 16, a3: 16, b1: -16, b2: -16 });
  });

  it("aynı takımdaki herkes aynı miktarda puan kazanır ya da kaybeder", () => {
    const updates = calculateEloUpdates(team("a", [1450, 900, 1210]), team("b", [1000, 1180, 1320]), 4, 5);
    const a = updates.filter((u) => u.playerId.startsWith("a")).map((u) => u.change);
    const b = updates.filter((u) => u.playerId.startsWith("b")).map((u) => u.change);

    expect(new Set(a).size).toBe(1);
    expect(new Set(b).size).toBe(1);
    expect(a[0]).toBe(-b[0]);
  });

  it("gol farkı sonucu değiştirmez (yalnızca galibiyet/beraberlik/mağlubiyet)", () => {
    const a = team("a", [1100]);
    const b = team("b", [1000]);

    expect(calculateEloUpdates(a, b, 10, 0)).toEqual(calculateEloUpdates(a, b, 1, 0));
  });

  it("eski puanı, yeni puanı ve değişimi döndürür", () => {
    const [first] = calculateEloUpdates(team("a", [1000]), team("b", [1000]), 1, 0);

    expect(first).toEqual({ playerId: "a1", oldRating: 1000, newRating: 1016, change: 16 });
  });

  it("puan 0'ın altına düşmez", () => {
    const updates = calculateEloUpdates(team("a", [5]), team("b", [5]), 0, 1);
    const loser = updates.find((u) => u.playerId === "a1")!;

    expect(loser.newRating).toBe(0);
    expect(loser.change).toBe(-5);
  });

  it("geçersiz girdilerde hata fırlatır", () => {
    const a = team("a", [1000]);
    const b = team("b", [1000]);

    expect(() => calculateEloUpdates([], b, 1, 0)).toThrow();
    expect(() => calculateEloUpdates(a, [], 1, 0)).toThrow();
    expect(() => calculateEloUpdates(a, b, -1, 0)).toThrow();
    expect(() => calculateEloUpdates(a, b, 1.5, 0)).toThrow();
    expect(() => calculateEloUpdates(a, [{ id: "a1", rating: 1000 }], 1, 0)).toThrow();
  });

  it("verilen takımları değiştirmez", () => {
    const a = team("a", [1100, 900]);
    const b = team("b", [1000, 1000]);
    const snapshot = structuredClone([a, b]);
    calculateEloUpdates(a, b, 3, 2);

    expect([a, b]).toEqual(snapshot);
  });
});
