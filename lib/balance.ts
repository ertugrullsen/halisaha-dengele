export type Player = {
  id: string;
  name: string;
  rating: number;
};

export type Teams = {
  teamA: Player[];
  teamB: Player[];
};

/**
 * Tam arama yapıldığı için oyuncu sayısı sınırlı. 24 oyuncuda
 * yaklaşık 1,35 milyon bölüşüm denenir; bu, sunucuda birkaç on milisaniye sürer.
 */
export const MAX_PLAYERS = 24;

/**
 * Oyuncuları, puan toplamları birbirine en yakın iki takıma böler.
 *
 * - Takımlardaki oyuncu sayısı eşittir; tek sayıda oyuncuda A takımı 1 kişi eksiktir.
 * - Sonuç her zaman en iyi bölüşümdür: geçerli tüm bölüşümler denenir.
 * - Her takımdaki oyuncular puana göre azalan sıradadır. Girdi değiştirilmez.
 */
export function balanceTeams(players: readonly Player[]): Teams {
  if (players.length < 2) {
    throw new Error("Takım kurmak için en az 2 oyuncu gerekir.");
  }
  if (players.length > MAX_PLAYERS) {
    throw new Error(`En fazla ${MAX_PLAYERS} oyuncu ile takım kurulabilir.`);
  }

  const sorted = [...players].sort((a, b) => b.rating - a.rating);
  const n = sorted.length;
  const teamSize = Math.floor(n / 2);
  const total = sorted.reduce((s, p) => s + p.rating, 0);

  // Tam sayı puanlarda toplam tekse fark en az 1 olabilir; bulunca aramayı bitir.
  const lowerBound = Number.isInteger(total) ? total % 2 : 0;

  let bestDiff = Infinity;
  let bestIndices: number[] = [];
  const chosen: number[] = [];

  function search(start: number, teamSum: number): void {
    if (bestDiff === lowerBound) return;

    if (chosen.length === teamSize) {
      const diff = Math.abs(total - 2 * teamSum);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIndices = [...chosen];
      }
      return;
    }

    const remaining = teamSize - chosen.length;
    for (let i = start; i <= n - remaining; i++) {
      chosen.push(i);
      search(i + 1, teamSum + sorted[i].rating);
      chosen.pop();
    }
  }

  if (n % 2 === 0) {
    // Takımlar eşit büyüklükte olduğundan A/B yer değişimi aynı bölüşümdür:
    // ilk oyuncuyu A'ya sabitlemek aramayı yarıya indirir.
    chosen.push(0);
    search(1, sorted[0].rating);
  } else {
    search(0, 0);
  }

  const inTeamA = new Set(bestIndices);
  return {
    teamA: sorted.filter((_, i) => inTeamA.has(i)),
    teamB: sorted.filter((_, i) => !inTeamA.has(i)),
  };
}
