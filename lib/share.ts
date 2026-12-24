import type { Player, Teams } from "./balance";

const list = (team: readonly Player[]) => team.map((p, i) => `${i + 1}. ${p.name}`).join("\n");

/** Takımların WhatsApp'ta paylaşılacak metni. Puanlar bilerek yazılmaz. */
export function teamsShareText({ teamA, teamB }: Teams): string {
  return `⚽ *Halı saha kadroları*\n\n🟢 *A Takımı*\n${list(teamA)}\n\n🔵 *B Takımı*\n${list(teamB)}`;
}

/** Metni hazır olarak açan WhatsApp bağlantısı; alıcıyı kullanıcı seçer. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
