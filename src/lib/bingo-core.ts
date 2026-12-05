export type ThemeId = "cozy" | "y2k" | "midnight" | "editorial";

export const THEMES = ["cozy", "y2k", "midnight", "editorial"] as readonly [
  "cozy",
  "y2k",
  "midnight",
  "editorial",
] & { includes(theme: string): boolean };

export const THEME_META = {
  cozy: { name: "Cozy Vintage", blurb: "Warm cream paper, terracotta, and handwritten headings." },
  y2k: { name: "Y2K Pop", blurb: "Pink, purple, stickers, and bold type." },
  midnight: { name: "Midnight Stars", blurb: "Navy skies, gold stars, fortune-teller energy." },
  editorial: { name: "Minimal Editorial", blurb: "Black, white, and print-ready type." },
};

export const SAMPLE = [
  { position: 0, content: "New job" },
  { position: 1, content: "Visit Japan" },
  { position: 3, content: "Fall in love" },
  { position: 6, content: "Get a cat" },
  { position: 7, content: "Go viral" },
  { position: 9, content: "New hobby" },
  { position: 10, content: "Move abroad" },
  { position: 15, content: "Start a biz" },
  { position: 17, content: "Big surprise" },
  { position: 19, content: "Get fit" },
  { position: 21, content: "Learn to cook" },
  { position: 23, content: "Dream trip" },
];

const TONES = ["sand", "sage", "blush", "lilac"];
const GLYPHS = ["star", "heart", "sun", "diamond"];

export const LINES = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
  [10, 11, 12, 13, 14],
  [15, 16, 17, 18, 19],
  [20, 21, 22, 23, 24],
  [0, 5, 10, 15, 20],
  [1, 6, 11, 16, 21],
  [2, 7, 12, 17, 22],
  [3, 8, 13, 18, 23],
  [4, 9, 14, 19, 24],
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];

export type Cell = {
  id: string | null;
  position: number;
  content: string;
  contributorName: string;
  isCompleted: boolean;
  tone: string;
  glyph: string;
  isFree: boolean;
  line?: boolean;
};

export type ShapeEntry = {
  id?: string | null;
  position?: number | null;
  content?: string | null;
  contributorName?: string | null;
  isCompleted?: boolean;
};

export function openPositions() {
  return Array.from({ length: 25 }, (_, i) => i).filter((i) => i !== 12);
}

export function toneOf(position: number, text?: string | null) {
  if (position === 12) return "free";
  if (!String(text ?? "").trim()) return "empty";
  let n = position * 17;
  const value = String(text);
  for (let i = 0; i < value.length; i++) n = (n + value.charCodeAt(i) * (i + 3)) % 997;
  return TONES[n % TONES.length];
}

export function glyphOf(position: number, text?: string | null) {
  let n = position * 11 + 5;
  const value = String(text ?? "");
  for (let i = 0; i < value.length; i++) n = (n + value.charCodeAt(i) * 13) % 773;
  return GLYPHS[n % GLYPHS.length];
}

export function completionOpen(now = new Date()) {
  return now.getTime() >= new Date(2027, 0, 1).getTime();
}

export function shapeCells(entries: readonly (ShapeEntry | null | undefined)[]): Cell[] {
  const map = new Map<number, ShapeEntry>();
  for (const entry of entries) {
    if (entry?.position == null) continue;
    map.set(entry.position, entry);
  }
  return Array.from({ length: 25 }, (_, position) => {
    if (position === 12) {
      return {
        id: null,
        position,
        content: "FREE SPACE",
        contributorName: "",
        isCompleted: true,
        tone: "free",
        glyph: "star",
        isFree: true,
      };
    }
    const row = map.get(position);
    const content = row?.content ?? "";
    return {
      id: row?.id ?? null,
      position,
      content,
      contributorName: row?.contributorName ?? "",
      isCompleted: !!row?.isCompleted,
      tone: toneOf(position, content),
      glyph: glyphOf(position, content),
      isFree: false,
    };
  });
}

export function filledCount(cells: readonly Pick<Cell, "isFree" | "content">[]) {
  return cells.filter((cell) => !cell.isFree && cell.content).length;
}

export function bingoLinePositions(
  cells: readonly Pick<Cell, "isCompleted" | "isFree" | "content" | "position">[],
) {
  const done = new Set(
    cells.filter((cell) => cell.isCompleted && (cell.isFree || cell.content)).map((cell) => cell.position),
  );
  return LINES.filter((line) => line.every((position) => done.has(position))).flat();
}

export function shareText(url: string) {
  return `What do you think will happen to me in 2027? 👀\n\nFill my 2027 Bingo card with your predictions!\n\n${url}`;
}

export function defaultTitle(nickname: string) {
  return `${nickname}'s 2027 Bingo`;
}
