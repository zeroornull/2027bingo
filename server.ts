import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createReadStream, existsSync, statSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ViteDevServer } from "vite";
import {
  THEMES,
  completionOpen,
  defaultTitle,
  filledCount,
  shapeCells,
} from "./src/lib/bingo-core.ts";

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, "public");
const distDir = path.join(root, "dist");
const distIndex = path.join(distDir, "index.html");
const dataFile = path.join(root, "data", "cards.json");
const PORT = Number(process.env.PORT || 2027);
const prod = process.argv.includes("--prod");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2",
};

type Prediction = {
  id: string;
  content: string;
  contributorName: string;
  status: string;
  position: number | null;
  requestedPosition: number | null;
  isCompleted: boolean;
  createdAt: number;
};

type Card = {
  slug: string;
  nickname: string;
  title: string;
  theme: string;
  mode: string;
  referrerCardId: string;
  ownerHash: string;
  predictions: Prediction[];
  reports: { reason: string; at: number }[];
  createdAt: number;
};

type Db = { cards: Record<string, Card> };

type ApiResult = {
  error?: [number, string];
  card?: Card;
  token?: string;
  ok?: boolean;
};

let chain: Promise<void> = Promise.resolve();

function queue<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.then(
    () => {},
    () => {},
  );
  return run;
}

async function load(): Promise<Db> {
  try {
    return JSON.parse(await readFile(dataFile, "utf8")) as Db;
  } catch {
    return { cards: {} };
  }
}

async function save(db: Db) {
  await mkdir(path.dirname(dataFile), { recursive: true });
  const tmp = `${dataFile}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(db));
  await rename(tmp, dataFile);
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function tokenMatches(card: Card | undefined, token: string | undefined) {
  if (!token || !card?.ownerHash) return false;
  const a = Buffer.from(hashToken(token));
  const b = Buffer.from(card.ownerHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

function slug() {
  const alphabet = "abcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(8);
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

function send(res: ServerResponse, code: number, data: unknown, status = 200) {
  const body = JSON.stringify(code === 0 ? { code: 0, data } : { code, message: data });
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function fail(res: ServerResponse, status: number, message: string) {
  send(res, status === 401 ? 401 : -1, message, status);
}

function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 64 * 1024) {
        reject(Object.assign(new Error("Body too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>);
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function cookies(req: IncomingMessage) {
  const out: Record<string, string> = {};
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    try {
      out[key] = decodeURIComponent(value);
    } catch {
      out[key] = value;
    }
  }
  return out;
}

function setOwnerCookie(res: ServerResponse, slugId: string, token: string) {
  const existing = res.getHeader("Set-Cookie");
  const cookie = `bk_${slugId}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=31536000`;
  if (!existing) res.setHeader("Set-Cookie", cookie);
  else if (Array.isArray(existing)) res.setHeader("Set-Cookie", [...existing.map(String), cookie]);
  else res.setHeader("Set-Cookie", [String(existing), cookie]);
}

function clearOwnerCookie(res: ServerResponse, slugId: string) {
  res.setHeader("Set-Cookie", `bk_${slugId}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
}

function cleanText(value: unknown, max: number) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);
}

function placed(card: Card) {
  return card.predictions.filter((item) => item.status === "approved" && item.position != null);
}

function occupied(card: Card) {
  return new Set(placed(card).map((item) => item.position));
}

function firstEmpty(card: Card) {
  const taken = occupied(card);
  for (let i = 0; i < 25; i++) if (i !== 12 && !taken.has(i)) return i;
  return null;
}

function view(card: Card, { manage = false } = {}) {
  const cells = shapeCells(placed(card));
  const filled = filledCount(cells);
  const base = {
    nickname: card.nickname,
    title: card.title,
    theme: card.theme,
    cells,
    filled,
    empty: 24 - filled,
  };
  if (!manage) return base;
  return {
    ...base,
    completionOpen: completionOpen(),
    recoveryHint: "This link is the only way back to your card. We cannot reset it.",
    incoming: card.predictions
      .filter((item) => item.status === "pending")
      .map((item) => ({
        id: item.id,
        content: item.content,
        contributorName: item.contributorName,
        moderationStatus: "pending",
      })),
  };
}

const hits = new Map<string, { count: number; reset: number }>();

function limited(ip: string, slugId: string) {
  const key = `${ip}|${slugId}`;
  const now = Date.now();
  const row = hits.get(key);
  if (!row || row.reset < now) {
    hits.set(key, { count: 1, reset: now + 60 * 60 * 1000 });
    return false;
  }
  row.count += 1;
  return row.count > 30;
}

function clientIp(req: IncomingMessage) {
  return req.socket.remoteAddress || "local";
}

async function handleApi(req: IncomingMessage, res: ServerResponse, url: URL) {
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] !== "api" || parts[1] !== "bingo") return false;
  if (req.method === "POST" && parts[2] === "events") {
    send(res, 0, { ok: true });
    return true;
  }
  if (req.method === "POST" && parts.length === 3 && parts[2] === "cards") {
    const body = await readBody(req);
    const nickname = cleanText(body.nickname, 24);
    if (!nickname) return fail(res, 400, "Add a nickname first."), true;
    const theme = typeof body.theme === "string" && THEMES.includes(body.theme) ? body.theme : null;
    if (!theme) return fail(res, 400, "Pick a theme."), true;
    const title = cleanText(body.title, 60) || defaultTitle(nickname);
    const token = randomBytes(24).toString("base64url");
    const id = slug();
    const cells = Array.isArray(body.cells) ? body.cells : [];
    const predictions: Prediction[] = [];
    const used = new Set<number>();
    for (const cell of cells) {
      const row = cell as { position?: unknown; content?: unknown };
      const position = Number(row?.position);
      const content = cleanText(row?.content, 80);
      if (!Number.isInteger(position) || position < 0 || position > 24 || position === 12) continue;
      if (content.length < 2 || used.has(position)) continue;
      used.add(position);
      predictions.push({
        id: randomBytes(6).toString("hex"),
        content,
        contributorName: nickname,
        status: "approved",
        position,
        requestedPosition: position,
        isCompleted: false,
        createdAt: Date.now(),
      });
    }
    await queue(async () => {
      const db = await load();
      db.cards[id] = {
        slug: id,
        nickname,
        title,
        theme,
        mode: body.mode === "friends" ? "friends" : "friends",
        referrerCardId: cleanText(body.referrerCardId, 40),
        ownerHash: hashToken(token),
        predictions,
        reports: [],
        createdAt: Date.now(),
      };
      await save(db);
    });
    send(res, 0, {
      slug: id,
      ownerToken: token,
      recoveryPath: `/manage/${id}#k=${encodeURIComponent(token)}`,
    });
    return true;
  }

  const slugId = parts[3] ? decodeURIComponent(parts[3]) : "";
  const cardRoute = parts[2] === "cards" && slugId;

  if (cardRoute && req.method === "GET" && parts.length === 4) {
    const db = await load();
    const card = db.cards[slugId];
    if (!card) return fail(res, 404, "Card not found."), true;
    send(res, 0, view(card));
    return true;
  }

  if (cardRoute && req.method === "GET" && parts[4] === "manage" && parts.length === 5) {
    const db = await load();
    const card = db.cards[slugId];
    if (!card) return fail(res, 404, "Card not found."), true;
    const token = cookies(req)[`bk_${slugId}`];
    if (!tokenMatches(card, token)) return fail(res, 401, "Private"), true;
    send(res, 0, view(card, { manage: true }));
    return true;
  }

  if (cardRoute && req.method === "POST" && parts[4] === "session" && parts.length === 5) {
    const body = await readBody(req);
    const db = await load();
    const card = db.cards[slugId];
    if (!card) return fail(res, 404, "Card not found."), true;
    const token = String(body.token || "");
    if (!tokenMatches(card, token)) return fail(res, 403, "That key does not match this card."), true;
    setOwnerCookie(res, slugId, token);
    send(res, 0, view(card, { manage: true }));
    return true;
  }

  if (cardRoute && req.method === "PATCH" && parts.length === 4) {
    const body = await readBody(req);
    const data = await queue(async (): Promise<ApiResult> => {
      const db = await load();
      const card = db.cards[slugId];
      if (!card) return { error: [404, "Card not found."] };
      const token = String(body.token || cookies(req)[`bk_${slugId}`] || "");
      if (!tokenMatches(card, token)) return { error: [403, "That key does not match this card."] };
      if (body.nickname != null) {
        const nickname = cleanText(body.nickname, 24);
        if (!nickname) return { error: [400, "Add a nickname first."] };
        if (card.title === defaultTitle(card.nickname)) card.title = defaultTitle(nickname);
        card.nickname = nickname;
      }
      if (body.theme != null) {
        if (typeof body.theme !== "string" || !THEMES.includes(body.theme)) return { error: [400, "Pick a theme."] };
        card.theme = body.theme;
      }
      await save(db);
      return { card, token };
    });
    if (data.error) return fail(res, data.error[0], data.error[1]), true;
    setOwnerCookie(res, slugId, data.token || "");
    send(res, 0, view(data.card as Card, { manage: true }));
    return true;
  }

  if (cardRoute && req.method === "DELETE" && parts.length === 4) {
    const token = cookies(req)[`bk_${slugId}`];
    const data = await queue(async (): Promise<ApiResult> => {
      const db = await load();
      const card = db.cards[slugId];
      if (!card) return { error: [404, "Card not found."] };
      if (!tokenMatches(card, token)) return { error: [403, "That key does not match this card."] };
      delete db.cards[slugId];
      await save(db);
      return { ok: true };
    });
    if (data.error) return fail(res, data.error[0], data.error[1]), true;
    clearOwnerCookie(res, slugId);
    send(res, 0, { ok: true });
    return true;
  }

  if (cardRoute && req.method === "POST" && parts[4] === "report" && parts.length === 5) {
    const body = await readBody(req);
    const reason = cleanText(body.reason, 500);
    if (reason.length < 2) return fail(res, 400, "Tell us what is wrong."), true;
    const data = await queue(async (): Promise<ApiResult> => {
      const db = await load();
      const card = db.cards[slugId];
      if (!card) return { error: [404, "Card not found."] };
      card.reports.push({ reason, at: Date.now() });
      card.reports = card.reports.slice(-20);
      await save(db);
      return { ok: true };
    });
    if (data.error) return fail(res, data.error[0], data.error[1]), true;
    send(res, 0, { ok: true });
    return true;
  }

  if (cardRoute && req.method === "POST" && parts[4] === "predictions" && parts.length === 5) {
    const body = await readBody(req);
    const content = cleanText(body.content, 80);
    if (content.length < 2) return fail(res, 400, "Write at least 2 characters."), true;
    const data = await queue(async (): Promise<ApiResult> => {
      const db = await load();
      const card = db.cards[slugId];
      if (!card) return { error: [404, "Card not found."] };
      if (body.asOwner) {
        const token = String(body.token || cookies(req)[`bk_${slugId}`] || "");
        if (!tokenMatches(card, token)) return { error: [403, "That key does not match this card."] };
        const position = Number(body.position);
        if (!Number.isInteger(position) || position < 0 || position > 24 || position === 12) {
          return { error: [400, "Pick an open square."] };
        }
        if (occupied(card).has(position)) return { error: [400, "That square is taken."] };
        card.predictions.push({
          id: randomBytes(6).toString("hex"),
          content,
          contributorName: card.nickname,
          status: "approved",
          position,
          requestedPosition: position,
          isCompleted: false,
          createdAt: Date.now(),
        });
        await save(db);
        return { card, token };
      }
      if (limited(clientIp(req), slugId)) return { error: [429, "Too many predictions from this browser. Try again later."] };
      const contributorName = cleanText(body.contributorName, 24);
      let requested: number | null = Number(body.position);
      if (!Number.isInteger(requested) || requested < 0 || requested > 24 || requested === 12) requested = null;
      card.predictions.push({
        id: randomBytes(6).toString("hex"),
        content,
        contributorName,
        status: "pending",
        position: null,
        requestedPosition: requested,
        isCompleted: false,
        createdAt: Date.now(),
      });
      await save(db);
      return { ok: true };
    });
    if (data.error) return fail(res, data.error[0], data.error[1]), true;
    if (data.card) {
      setOwnerCookie(res, slugId, data.token || "");
      send(res, 0, view(data.card, { manage: true }));
    } else send(res, 0, { ok: true });
    return true;
  }

  if (cardRoute && req.method === "POST" && parts[4] === "predictions" && parts.length === 6) {
    const predId = decodeURIComponent(parts[5] || "");
    const body = await readBody(req);
    const data = await queue(async (): Promise<ApiResult> => {
      const db = await load();
      const card = db.cards[slugId];
      if (!card) return { error: [404, "Card not found."] };
      const token = String(body.token || cookies(req)[`bk_${slugId}`] || "");
      if (!tokenMatches(card, token)) return { error: [403, "That key does not match this card."] };
      const item = card.predictions.find((row) => row.id === predId);
      if (!item) return { error: [404, "Prediction not found."] };
      const action = body.action;
      if (action === "approve") {
        if (item.status !== "pending") return { error: [400, "That prediction is not waiting."] };
        let position = item.requestedPosition;
        const taken = occupied(card);
        if (position == null || taken.has(position)) position = firstEmpty(card);
        if (position == null) return { error: [400, "This card is full."] };
        item.position = position;
        item.status = "approved";
      } else if (action === "reject" || action === "unplace") {
        item.position = null;
        item.status = "rejected";
        item.isCompleted = false;
      } else if (action === "complete" || action === "uncomplete") {
        if (!completionOpen()) return { error: [400, "Marking predictions complete opens on January 1, 2027."] };
        if (item.status !== "approved" || item.position == null) return { error: [400, "Only squares on the card can be marked."] };
        item.isCompleted = action === "complete";
      } else return { error: [400, "Unknown action."] };
      await save(db);
      return { card, token };
    });
    if (data.error) return fail(res, data.error[0], data.error[1]), true;
    setOwnerCookie(res, slugId, data.token || "");
    send(res, 0, view(data.card as Card, { manage: true }));
    return true;
  }

  fail(res, 404, "Not found.");
  return true;
}

function safeFile(base: string, urlPath: string) {
  let decoded = urlPath.split("?")[0] || "";
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;
  const rel = decoded.replace(/^\/+/, "");
  const file = path.resolve(base, rel);
  if (!file.startsWith(base + path.sep) && file !== base) return null;
  return file;
}

function isFile(file: string) {
  try {
    return statSync(file).isFile();
  } catch {
    return false;
  }
}

function serveFile(res: ServerResponse, file: string) {
  const type = MIME[path.extname(file)] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
  createReadStream(file).pipe(res);
}


function servePublicAsset(res: ServerResponse, urlPath: string) {
  const file = safeFile(publicDir, urlPath);
  if (!file || !isFile(file)) return false;
  const base = path.basename(file);
  if (base === "index.html" || base === "app.js" || base === "poster.js") return false;
  serveFile(res, file);
  return true;
}

if (prod && !existsSync(distIndex)) {
  console.error("dist/index.html is missing");
  process.exit(1);
}

// Dynamic: --prod must not load the Vite dev server.
const vite: ViteDevServer | null = prod
  ? null
  : await import("vite").then(({ createServer: createViteServer }) =>
      createViteServer({
        server: { middlewareMode: true },
        appType: "custom",
        publicDir: false,
      }),
    );

function runVite(req: IncomingMessage, res: ServerResponse) {
  return new Promise<void>((resolve, reject) => {
    vite!.middlewares(req, res, (err?: unknown) => {
      if (err) reject(err instanceof Error ? err : new Error("Vite middleware failed"));
      else resolve();
    });
  });
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      const handled = await handleApi(req, res, url);
      if (handled) return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405);
      res.end();
      return;
    }
    if (prod) {
      const file = safeFile(distDir, url.pathname);
      if (file && isFile(file)) {
        serveFile(res, file);
        return;
      }
      serveFile(res, distIndex);
      return;
    }
    if (servePublicAsset(res, url.pathname)) return;
    await runVite(req, res);
    if (!res.writableEnded && !res.headersSent) {
      const html = await readFile(path.join(root, "index.html"), "utf8");
      const transformed = await vite!.transformIndexHtml(url.pathname, html);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(req.method === "HEAD" ? undefined : transformed);
    }
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error ? Number(error.status) || 500 : 500;
    const message = error instanceof Error && error.message ? error.message : "Request failed";
    if (!res.headersSent) fail(res, status, message);
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`2027 Bingo http://127.0.0.1:${PORT}`);
});

