import { describe, expect, it } from "vitest";
import { balanceTeams, MAX_PLAYERS, type Player, balanceAlternatives, MAX_ALTERNATIVES, MAX_EXTRA_DIFF, type Teams } from "./balance";

// --- Yardımcılar -------------------------------------------------------------

function makePlayers(ratings: number[]): Player[] {
  return ratings.map((rating, i) => ({
    id: `p${i + 1}`,
    name: `Oyuncu ${i + 1}`,
    rating,
  }));
}

const sum = (team: Player[]) => team.reduce((total, p) => total + p.rating, 0);
const ids = (team: Player[]) => team.map((p) => p.id).sort();

/**
 * Referans: tüm geçerli bölüşümleri deneyerek ulaşılabilecek en küçük
 * puan farkını bulur. Yalnızca küçük girdiler için (n ≤ 16).
 */
function bestPossibleDiff(players: Player[]): number {
  const n = players.length;
  const size = Math.floor(n / 2);
  const total = sum(players);
  let best = Infinity;
  for (let mask = 0; mask < 1 << n; mask++) {
    let count = 0;
    let teamSum = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        count++;
        teamSum += players[i].rating;
      }
    }
    if (count === size) {
      best = Math.min(best, Math.abs(total - 2 * teamSum));
    }
  }
  return best;
}

/** Her sonuç için geçerli olması gereken ortak kurallar. */
function expectValidSplit(players: Player[], result: { teamA: Player[]; teamB: Player[] }) {
  const { teamA, teamB } = result;

  // Her oyuncu tam olarak bir takımda.
  expect([...ids(teamA), ...ids(teamB)].sort()).toEqual(ids(players));

  // Takım sayıları eşit, tek sayıda oyuncuda fark en fazla 1.
  expect(Math.abs(teamA.length - teamB.length)).toBeLessThanOrEqual(1);

  // Puan farkı ulaşılabilecek en küçük fark.
  expect(Math.abs(sum(teamA) - sum(teamB))).toBe(bestPossibleDiff(players));
}

// --- Testler -----------------------------------------------------------------

describe("balanceTeams", () => {
  it("10 oyuncuyu 5'er kişilik, puanları en dengeli iki takıma böler", () => {
    const players = makePlayers([1450, 1320, 1210, 1180, 1100, 1040, 990, 950, 870, 800]);
    const result = balanceTeams(players);

    expect(result.teamA).toHaveLength(5);
    expect(result.teamB).toHaveLength(5);
    expectValidSplit(players, result);
  });

  it("tek sayıda oyuncuda takımlar arasında 1 kişi fark olur", () => {
    const players = makePlayers([1300, 1150, 1100, 1000, 980, 900, 850]);
    const result = balanceTeams(players);

    const sizes = [result.teamA.length, result.teamB.length].sort();
    expect(sizes).toEqual([3, 4]);
    expectValidSplit(players, result);
  });

  it("herkesin puanı aynıysa takımlar eşit sayıda ve puan farkı 0 olur", () => {
    const players = makePlayers(Array(8).fill(1000));
    const result = balanceTeams(players);

    expect(result.teamA).toHaveLength(4);
    expect(result.teamB).toHaveLength(4);
    expect(sum(result.teamA)).toBe(sum(result.teamB));
    expectValidSplit(players, result);
  });

  it("çok güçlü bir oyuncu varsa, onun takımına en zayıf oyuncular verilir", () => {
    // Toplam 6950. Yıldızın takımının alabileceği en düşük toplam
    // 1800 + 950 + 900 = 3650 → fark 350; bundan daha dengeli bölüşüm yok.
    const players: Player[] = [
      { id: "yildiz", name: "Yıldız", rating: 1800 },
      { id: "a", name: "Ali", rating: 1200 },
      { id: "b", name: "Burak", rating: 1100 },
      { id: "c", name: "Can", rating: 1000 },
      { id: "d", name: "Deniz", rating: 950 },
      { id: "e", name: "Emre", rating: 900 },
    ];
    const result = balanceTeams(players);

    const starTeam = result.teamA.some((p) => p.id === "yildiz") ? result.teamA : result.teamB;
    expect(ids(starTeam)).toEqual(["d", "e", "yildiz"]);
    expect(Math.abs(sum(result.teamA) - sum(result.teamB))).toBe(350);
    expectValidSplit(players, result);
  });

  it("2 oyuncuda her takıma bir oyuncu düşer", () => {
    const players = makePlayers([1200, 900]);
    const result = balanceTeams(players);

    expect(result.teamA).toHaveLength(1);
    expect(result.teamB).toHaveLength(1);
    expectValidSplit(players, result);
  });

  it("2'den az oyuncuda hata fırlatır", () => {
    expect(() => balanceTeams([])).toThrow();
    expect(() => balanceTeams(makePlayers([1000]))).toThrow();
  });

  it(`${MAX_PLAYERS} oyuncuya kadar çalışır, fazlasında hata fırlatır`, () => {
    const ratings = Array.from({ length: MAX_PLAYERS }, (_, i) => 800 + i * 37);
    const result = balanceTeams(makePlayers(ratings));
    expect(result.teamA).toHaveLength(MAX_PLAYERS / 2);
    expect(result.teamB).toHaveLength(MAX_PLAYERS / 2);

    expect(() => balanceTeams(makePlayers([...ratings, 1000]))).toThrow();
  });

  it("verilen oyuncu dizisini değiştirmez", () => {
    const players = makePlayers([1300, 1100, 1000, 900]);
    const snapshot = structuredClone(players);
    balanceTeams(players);

    expect(players).toEqual(snapshot);
  });
});

describe("balanceAlternatives", () => {
  const players = [1400, 1300, 1200, 1100, 1050, 1000, 950, 900, 850, 800].map((rating, i) => ({
    id: String(i),
    name: `Oyuncu ${i}`,
    rating,
  }));
  const diff = ({ teamA, teamB }: Teams) =>
    Math.abs(teamA.reduce((s, p) => s + p.rating, 0) - teamB.reduce((s, p) => s + p.rating, 0));

  it("birbirinden farklı kadroları farka göre sıralı döndürür", () => {
    const options = balanceAlternatives(players);
    expect(options.length).toBeGreaterThan(1);
    expect(options.length).toBeLessThanOrEqual(MAX_ALTERNATIVES);
    const keys = options.map((o) =>
      [o.teamA, o.teamB].map((t) => t.map((p) => p.id).sort().join()).sort().join("|"),
    );
    expect(new Set(keys).size).toBe(options.length);
    const diffs = options.map(diff);
    expect(diffs).toEqual([...diffs].sort((a, b) => a - b));
    expect(diffs.at(-1)! - diffs[0]).toBeLessThanOrEqual(MAX_EXTRA_DIFF);
  });

  it("iki oyuncuda tek kadro döndürür", () => {
    expect(balanceAlternatives(players.slice(0, 2))).toHaveLength(1);
  });
});
