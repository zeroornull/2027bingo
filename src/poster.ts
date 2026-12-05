import type { Cell, ThemeId } from "./lib/bingo-core";

const PALETTE: Record<ThemeId, Record<string, string>> = {
  cozy: { bg: "#f4ece1", paper: "#fbf6ee", ink: "#5a4638", muted: "#8d7664", sand: "#e4d0b4", sage: "#c5d2bb", blush: "#ecc6c0", lilac: "#d5cce8", free: "#c45c42", freeInk: "#fff7f0" },
  y2k: { bg: "#ffe6f3", paper: "#fff5fb", ink: "#4a1d4a", muted: "#9a5a8f", sand: "#ffd6a8", sage: "#b8f3d2", blush: "#ffc2e2", lilac: "#d9c2ff", free: "#7a5cff", freeInk: "#ffffff" },
  midnight: { bg: "#14182b", paper: "#1c2240", ink: "#f4ecff", muted: "#b9a8d6", sand: "#3a3358", sage: "#2f4c63", blush: "#5a3568", lilac: "#3d3a72", free: "#e8c36a", freeInk: "#24180a" },
  editorial: { bg: "#f3f1ec", paper: "#fffcf7", ink: "#161616", muted: "#6b6b6b", sand: "#ece7dc", sage: "#e3e3e3", blush: "#f1ece4", lilac: "#dedede", free: "#161616", freeInk: "#f7f4ee" },
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillColor(cell: Cell, palette: Record<string, string>) {
  if (cell.tone === "sand") return palette.sand;
  if (cell.tone === "sage") return palette.sage;
  if (cell.tone === "blush") return palette.blush;
  if (cell.tone === "lilac") return palette.lilac;
  if (cell.tone === "free") return palette.free;
  return "transparent";
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, lines: number) {
  const words = String(text || "").split(/\s+/);
  const out: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= width) line = next;
    else {
      if (line) out.push(line);
      line = word;
      if (out.length === lines - 1) break;
    }
  }
  if (line && out.length < lines) out.push(line);
  if (out.length === lines && words.join(" ").length > out.join(" ").length) {
    out[lines - 1] = `${(out[lines - 1] || "").replace(/.$/, "")}…`;
  }
  return out;
}

function drawQr(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, dark: string, light: string) {
  if (!globalThis.QRCode) throw new Error("QR library missing");
  const qr = globalThis.QRCode;
  const canvas = document.createElement("canvas");
  return new Promise<void>((resolve, reject) => {
    qr.toCanvas(
      canvas,
      text,
      { errorCorrectionLevel: "M", margin: 1, width: size, color: { dark, light } },
      (error) => {
        if (error) reject(error);
        else {
          ctx.drawImage(canvas, x, y, size, size);
          resolve();
        }
      },
    );
  });
}

export async function downloadPoster({
  slug,
  nickname,
  title,
  theme,
  cells,
  format,
}: {
  slug: string;
  nickname: string;
  title: string;
  theme: string;
  cells: Cell[];
  format: string;
}) {
  await document.fonts.ready;
  await Promise.all([
    document.fonts.load("700 22px Nunito"),
    document.fonts.load('italic 64px "Libre Baskerville"'),
    document.fonts.load("800 20px Nunito"),
  ]).catch(() => {});
  const width = 1080;
  const height = format === "story" ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create image");
  const palette = PALETTE[theme as ThemeId] || PALETTE.cozy;
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);
  const top = format === "story" ? 280 : 120;
  const cardH = format === "story" ? 1180 : 740;
  ctx.fillStyle = palette.paper;
  roundRect(ctx, 90, top, 900, cardH, 56);
  ctx.fill();
  ctx.fillStyle = palette.muted;
  ctx.font = "700 22px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("THE FUTURE IS UNWRITTEN", width / 2, top + 70);
  ctx.fillStyle = palette.ink;
  let titleSize = 64;
  const heading = title || `${nickname}'s 2027 Bingo`;
  ctx.font = `italic ${titleSize}px "Libre Baskerville", serif`;
  while (titleSize > 32 && ctx.measureText(heading).width > 820) {
    titleSize -= 2;
    ctx.font = `italic ${titleSize}px "Libre Baskerville", serif`;
  }
  ctx.fillText(heading, width / 2, top + 150);
  ctx.font = "500 26px Nunito, sans-serif";
  ctx.fillStyle = palette.muted;
  ctx.fillText(`What will happen to ${nickname} in 2027?`, width / 2, top + 200);
  const cell = 732 / 5;
  const gridTop = top + 240;
  cells.forEach((item, index) => {
    const col = index % 5;
    const row = Math.floor(index / 5);
    const x = 146 + col * 160.4;
    const y = gridTop + row * 160.4;
    if (item.tone === "empty" || !item.content) {
      ctx.strokeStyle = palette.muted;
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, cell, cell, 22);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = palette.muted;
      ctx.font = "500 42px Nunito, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText("+", x + cell / 2, y + cell / 2);
      ctx.textBaseline = "alphabetic";
      return;
    }
    ctx.fillStyle = fillColor(item, palette);
    roundRect(ctx, x, y, cell, cell, 22);
    ctx.fill();
    ctx.fillStyle = item.isFree ? palette.freeInk : palette.ink;
    ctx.font = item.isFree ? "800 18px Nunito, sans-serif" : "800 20px Nunito, sans-serif";
    wrap(ctx, item.content, 130.4, 3).forEach((line, lineIndex) => {
      ctx.fillText(line, x + cell / 2, y + cell / 2 - 12 + lineIndex * 24);
    });
  });
  const url = `${location.origin}/b/${slug}`;
  const qr = format === "story" ? 180 : 150;
  const qrY = top + cardH - qr - 48;
  await drawQr(ctx, url, 154, qrY, qr, palette.ink, palette.paper);
  ctx.fillStyle = palette.ink;
  ctx.textAlign = "left";
  ctx.font = "700 28px Nunito, sans-serif";
  ctx.fillText("2027bingo.app", 154 + qr + 28, qrY + qr / 2);
  ctx.font = "500 22px Nunito, sans-serif";
  ctx.fillStyle = palette.muted;
  ctx.fillText("Scan to add a prediction", 154 + qr + 28, qrY + qr / 2 + 32);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((file) => (file ? resolve(file) : reject(new Error("Could not export PNG"))), "image/png");
  });
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = `${slug}-${format}.png`;
  link.click();
  URL.revokeObjectURL(href);
}
