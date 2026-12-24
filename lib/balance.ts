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

/** En fazla kaç farklı kadro önerilir. */
export const MAX_ALTERNATIVES = 5;
/** Bir alternatifin puan farkı, en iyi kadronun farkını en çok bu kadar aşabilir. */
export const MAX_EXTRA_DIFF = 100;
/** Aralarından seçim yapılacak en iyi aday sayısı. */
const CANDIDATE_LIMIT = 500;

/**
 * Oyuncuları, puan toplamları birbirine yakın iki takıma bölmenin farklı yollarını döndürür.
 *
 * - İlk sıradaki her zaman en iyi bölüşümdür: geçerli tüm bölüşümler denenir.
 * - Sonrakiler puan farkına göre sıralıdır ve öncekilerin her birinden en az iki
 *   oyuncu yer değiştirerek ayrılır (A/B adlarının yer değiştirmesi farklı sayılmaz).
 * - Takımlardaki oyuncu sayısı eşittir; tek sayıda oyuncuda A takımı 1 kişi eksiktir.
 * - Her takımdaki oyuncular puana göre azalan sıradadır. Girdi değiştirilmez.
 */
export function balanceAlternatives(
  players: readonly Player[],
  limit: number = MAX_ALTERNATIVES,
): Teams[] {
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

  // Farka göre sıralı, en fazla CANDIDATE_LIMIT elemanlı aday listesi.
  const candidates: { diff: number; indices: number[] }[] = [];
  const chosen: number[] = [];

  function consider(diff: number): void {
    const full = candidates.length === CANDIDATE_LIMIT;
    if (full && diff >= candidates[candidates.length - 1].diff) return;
    let low = 0;
    let high = candidates.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (candidates[mid].diff <= diff) low = mid + 1;
      else high = mid;
    }
    candidates.splice(low, 0, { diff, indices: [...chosen] });
    if (full) candidates.pop();
  }

  function search(start: number, teamSum: number): void {
    if (chosen.length === teamSize) {
      consider(Math.abs(total - 2 * teamSum));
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

  const picked: Set<number>[] = [];
  for (const { diff, indices } of candidates) {
    if (picked.length === limit || diff > candidates[0].diff + MAX_EXTRA_DIFF) break;
    const different = picked.every((other) => {
      const shared = indices.filter((i) => other.has(i)).length;
      // Eşit takımlarda diğerinin B takımıyla karşılaştırmayı da hesaba kat.
      const changed = teamSize - shared;
      const distance = n % 2 === 0 ? Math.min(changed, shared) : changed;
      return distance >= Math.max(1, Math.min(2, Math.floor(teamSize / 2)));
    });
    const isNew = picked.length === 0 || different;
    if (isNew) picked.push(new Set(indices));
  }

  return picked.map((inTeamA) => ({
    teamA: sorted.filter((_, i) => inTeamA.has(i)),
    teamB: sorted.filter((_, i) => !inTeamA.has(i)),
  }));
}

/** En dengeli bölüşüm. */
export function balanceTeams(players: readonly Player[]): Teams {
  return balanceAlternatives(players, 1)[0];
}
