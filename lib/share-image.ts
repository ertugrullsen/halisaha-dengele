import type { Player, Teams } from "./balance";

const W = 1080;
const ROW = 64;

function drawTeam(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  color: string,
  players: readonly Player[],
): void {
  ctx.fillStyle = "rgba(255,255,255,0.94)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 90, [28, 28, 0, 0]);
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.font = "bold 44px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + 32, y + 46);

  ctx.fillStyle = "#18181b";
  ctx.font = "600 38px system-ui, sans-serif";
  players.forEach((p, i) => {
    let name = p.name;
    while (name.length > 1 && ctx.measureText(`${i + 1}. ${name}`).width > w - 64) {
      name = name.slice(0, -1);
    }
    if (name !== p.name) name += "…";
    ctx.fillText(`${i + 1}. ${name}`, x + 32, y + 90 + 20 + ROW / 2 + i * ROW);
  });
}

/** Kadroyu paylaşılabilir bir PNG resmine çizer. Puanlar gösterilmez. */
export async function lineupImage({ teamA, teamB }: Teams): Promise<Blob> {
  const rows = Math.max(teamA.length, teamB.length);
  const cardH = 90 + 40 + rows * ROW;
  const H = 230 + cardH + 110;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Resim oluşturulamadı.");

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#065f46");
  bg.addColorStop(1, "#022c22");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soluk saha çizgileri
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.beginPath();
  ctx.moveTo(30, H / 2);
  ctx.lineTo(W - 30, H / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 140, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 72px system-ui, sans-serif";
  ctx.fillText("⚽ Halı Saha Kadroları", W / 2, 110);
  ctx.textAlign = "left";

  const margin = 50;
  const gap = 30;
  const cw = (W - margin * 2 - gap) / 2;
  drawTeam(ctx, margin, 200, cw, cardH, "🟢 A Takımı", "#047857", teamA);
  drawTeam(ctx, margin + cw + gap, 200, cw, cardH, "🔵 B Takımı", "#0369a1", teamB);

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.textAlign = "center";
  ctx.font = "30px system-ui, sans-serif";
  ctx.fillText("halisaha-dengele.vercel.app", W / 2, H - 70);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Resim oluşturulamadı."))), "image/png"),
  );
}

/** Telefonda paylaşma menüsünü açar; olmayan tarayıcıda resmi indirir. */
export async function shareLineupImage(teams: Teams): Promise<void> {
  const blob = await lineupImage(teams);
  const file = new File([blob], "kadro.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Halı saha kadroları" });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      throw e;
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "kadro.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
