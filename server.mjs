import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";

const ALPHABET = "abcdefghijkmnopqrstuvwxyz23456789";
const THEMES = ["cozy", "y2k", "midnight", "editorial"];
const TONES = ["sand", "sage", "blush", "lilac"];
const GLYPHS = ["star", "heart", "sun", "diamond"];
const BODY_LIMIT = 64 * 1024;
const TYPES = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  ico: "image/x-icon",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml",
  map: "application/json; charset=utf-8",
  webmanifest: "application/manifest+json",
};

function env(key, fallback) {
  const value = process.env[key];
  return value == null || value.trim() === "" ? fallback : value;
}

function portNumber() {
  const raw = process.env.PORT;
  if (raw == null || raw.trim() === "") return 2027;
  if (!/^[+-]?\d+$/.test(raw.trim())) throw new Error("PORT");
  return Number(raw.trim());
}

const PORT = portNumber();
const dataFile = path.resolve(env("BINGO_DATA", path.join("data", "cards.json")));
const staticRoot = path.resolve(env("BINGO_STATIC", "dist"));

let chain = Promise.resolve();

function queue(fn) {
  const run = chain.then(fn, fn);
  chain = run.then(
    () => {},
    () => {},
  );
  return run;
}

function completionOpen(now = Date.now()) {
  return now >= new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
}

function defaultTitle(nickname) {
  return `${nickname}'s 2027 Bingo`;
}

function toneOf(position, text) {
  if (position === 12) return "free";
  if (text == null || javaTrim(text) === "") return "empty";
  let n = position * 17;
  for (let i = 0; i < text.length; i++) n = (n + text.charCodeAt(i) * (i + 3)) % 997;
  return TONES[floorMod(n, TONES.length)];
}

function glyphOf(position, text) {
  let n = position * 11 + 5;
  const value = text == null ? "" : text;
  for (let i = 0; i < value.length; i++) n = (n + value.charCodeAt(i) * 13) % 773;
  return GLYPHS[floorMod(n, GLYPHS.length)];
}

function floorMod(n, m) {
  return ((n % m) + m) % m;
}

function shapeCells(entries) {
  const map = new Map();
  for (const entry of entries) {
    if (entry.position != null) map.set(entry.position, entry);
  }
  const cells = [];
  for (let position = 0; position < 25; position++) {
    if (position === 12) {
      cells.push({
        id: null,
        position,
        content: "FREE SPACE",
        contributorName: "",
        isCompleted: true,
        tone: "free",
        glyph: "star",
        isFree: true,
      });
      continue;
    }
    const row = map.get(position);
    const content = row == null || row.content == null ? "" : row.content;
    cells.push({
      id: row == null ? null : row.id,
      position,
      content,
      contributorName: row == null || row.contributorName == null ? "" : row.contributorName,
      isCompleted: row != null && row.isCompleted === true,
      tone: toneOf(position, content),
      glyph: glyphOf(position, content),
      isFree: false,
    });
  }
  return cells;
}

function filledCount(cells) {
  let count = 0;
  for (const cell of cells) {
    if (cell.isFree === true) continue;
    if (typeof cell.content === "string" && cell.content !== "") count++;
  }
  return count;
}

function placed(card) {
  return card.predictions.filter((item) => item.status === "approved" && item.position != null);
}

function occupied(card) {
  return new Set(placed(card).map((item) => item.position));
}

function firstEmpty(card) {
  const taken = occupied(card);
  for (let i = 0; i < 25; i++) if (i !== 12 && !taken.has(i)) return i;
  return null;
}

function normalizePrediction(item) {
  const source = item && typeof item === "object" ? item : {};
  return {
    id: source.id ?? null,
    content: source.content ?? null,
    contributorName: source.contributorName ?? null,
    status: source.status ?? null,
    position: source.position ?? null,
    requestedPosition: source.requestedPosition ?? null,
    isCompleted: source.isCompleted === true,
    createdAt: typeof source.createdAt === "number" ? source.createdAt : 0,
  };
}

function normalizeCard(card) {
  const source = card && typeof card === "object" ? card : {};
  return {
    slug: source.slug ?? null,
    nickname: source.nickname ?? null,
    title: source.title ?? null,
    theme: source.theme ?? null,
    mode: source.mode ?? null,
    referrerCardId: source.referrerCardId ?? null,
    ownerHash: source.ownerHash ?? null,
    predictions: Array.isArray(source.predictions) ? source.predictions.map(normalizePrediction) : [],
    reports: Array.isArray(source.reports)
      ? source.reports.map((report) => ({
          reason: report && typeof report === "object" && report.reason != null ? report.reason : "",
          at: report && typeof report === "object" && typeof report.at === "number" ? report.at : 0,
        }))
      : [],
    createdAt: typeof source.createdAt === "number" ? source.createdAt : 0,
  };
}

function emptyDb() {
  return { cards: {} };
}

async function load() {
  try {
    const info = await stat(dataFile);
    if (!info.isFile()) return emptyDb();
    const parsed = JSON.parse(await readFile(dataFile, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return emptyDb();
    const cards = {};
    if (parsed.cards && typeof parsed.cards === "object" && !Array.isArray(parsed.cards)) {
      for (const [key, value] of Object.entries(parsed.cards)) cards[key] = normalizeCard(value);
    }
    return { cards };
  } catch {
    return emptyDb();
  }
}

async function save(db) {
  const parent = path.dirname(dataFile);
  await mkdir(parent, { recursive: true });
  const tmp = path.join(parent, `${path.basename(dataFile)}.${process.pid}.tmp`);
  await writeFile(tmp, JSON.stringify(db));
  try {
    await rename(tmp, dataFile);
  } catch (error) {
    if (error.code !== "EEXIST" && error.code !== "EPERM") throw error;
    await unlink(dataFile).catch(() => {});
    await rename(tmp, dataFile);
  }
}

function hashToken(token) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function tokenMatches(card, token) {
  if (!token || !card || !card.ownerHash) return false;
  const a = Buffer.from(hashToken(token), "utf8");
  const b = Buffer.from(card.ownerHash, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

function slug() {
  const bytes = randomBytes(8);
  let out = "";
  for (const value of bytes) out += ALPHABET[value % ALPHABET.length];
  return out;
}

function token() {
  return randomBytes(24).toString("base64url");
}

function prediction(content, name, status, position, requested) {
  return {
    id: randomBytes(6).toString("hex"),
    content,
    contributorName: name,
    status,
    position,
    requestedPosition: requested,
    isCompleted: false,
    createdAt: Date.now(),
  };
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function javaTrim(value) {
  let start = 0;
  let end = value.length;
  while (start < end && value.charCodeAt(start) <= 0x20) start++;
  while (end > start && value.charCodeAt(end - 1) <= 0x20) end--;
  return value.slice(start, end);
}

function stringOf(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return Object.is(value, -0) ? "0" : String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  return "";
}

function truthy(value) {
  if (value == null) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0 && !Number.isNaN(value);
  if (typeof value === "string") return value.length > 0;
  return true;
}

function text(value) {
  if (!truthy(value)) return "";
  return stringOf(value);
}

function tokenOf(bodyToken, cookie) {
  const fromBody = text(bodyToken);
  if (fromBody !== "") return fromBody;
  return cookie == null ? "" : cookie;
}

function clean(value, max) {
  const raw = stringOf(value);
  let kept = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) kept += raw[i];
  }
  const trimmed = javaTrim(kept);
  return trimmed.length <= max ? trimmed : trimmed.slice(0, max);
}

function jsIndex(value, missing) {
  if (missing || value === undefined) return null;
  let number;
  if (value === null) number = 0;
  else if (typeof value === "boolean") number = value ? 1 : 0;
  else if (typeof value === "number") number = value;
  else if (typeof value === "string") {
    const raw = javaTrim(value);
    if (raw === "") number = 0;
    else if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) return null;
    else number = Number(raw);
  } else return null;
  if (!Number.isFinite(number) || number !== Math.trunc(number)) return null;
  if (number < -2147483648 || number > 2147483647) return null;
  return number;
}

function cookies(req) {
  const out = {};
  const header = req.headers.cookie;
  if (!header) return out;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    try {
      out[key] = decodeURIComponent(value.replaceAll("+", "%2B"));
    } catch {
      out[key] = value;
    }
  }
  return out;
}

function ownerCookie(slugId, tokenValue) {
  return `bk_${slugId}=${encodeURIComponent(tokenValue)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=31536000`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let failed = false;
    req.on("data", (chunk) => {
      if (failed) return;
      size += chunk.length;
      if (size > BODY_LIMIT) {
        failed = true;
        reject(new HttpError(413, "Body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (failed) return;
      if (size === 0) return resolve({});
      try {
        const node = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (node == null || typeof node !== "object" || Array.isArray(node)) {
          reject(new HttpError(400, "Invalid JSON"));
          return;
        }
        resolve(node);
      } catch (error) {
        if (error instanceof HttpError) reject(error);
        else reject(new HttpError(400, "Invalid JSON"));
      }
    });
    req.on("error", (error) => {
      if (!failed) reject(error);
    });
  });
}

function send(res, code, data, status = 200, cookie = null) {
  const body = JSON.stringify(code === 0 ? { code: 0, data } : { code, message: data });
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  };
  if (cookie) headers["Set-Cookie"] = cookie;
  res.writeHead(status, headers);
  res.end(body);
}

function fail(res, status, message) {
  send(res, status === 401 ? 401 : -1, message, status, null);
}

function view(card, manage) {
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
  const incoming = [];
  for (const item of card.predictions) {
    if (item.status !== "pending") continue;
    incoming.push({
      id: item.id,
      content: item.content,
      contributorName: item.contributorName,
      moderationStatus: "pending",
    });
  }
  return {
    ...base,
    completionOpen: completionOpen(),
    recoveryHint: "This link is the only way back to your card. We cannot reset it.",
    incoming,
  };
}

const hits = new Map();

function limited(ip, slugId) {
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

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded == null) return "local";
  const hop = String(forwarded).split(",", 1)[0].trim();
  return hop === "" ? "local" : hop;
}

function segmentsOf(pathname) {
  const all = [];
  for (const bit of pathname.split("/")) {
    if (bit === "") continue;
    all.push(bit);
  }
  if (all.length >= 2 && all[0] === "api" && all[1] === "bingo") return all.slice(2);
  return all;
}

async function create(req, res) {
  const body = await readBody(req);
  const nickname = clean(body.nickname, 24);
  if (nickname === "") throw new HttpError(400, "Add a nickname first.");
  const theme = typeof body.theme === "string" ? body.theme : "";
  if (!THEMES.includes(theme)) throw new HttpError(400, "Pick a theme.");
  let title = clean(body.title, 60);
  if (title === "") title = defaultTitle(nickname);
  const ownerToken = token();
  const id = slug();
  const predictions = [];
  const used = new Set();
  if (Array.isArray(body.cells)) {
    for (const cell of body.cells) {
      if (cell == null || typeof cell !== "object" || Array.isArray(cell)) continue;
      const position = jsIndex(cell.position, !Object.hasOwn(cell, "position"));
      const content = clean(cell.content, 80);
      if (position == null || position < 0 || position > 24 || position === 12) continue;
      if (content.length < 2 || used.has(position)) continue;
      used.add(position);
      predictions.push(prediction(content, nickname, "approved", position, position));
    }
  }
  await queue(async () => {
    const db = await load();
    db.cards[id] = {
      slug: id,
      nickname,
      title,
      theme,
      mode: "friends",
      referrerCardId: clean(body.referrerCardId, 40),
      ownerHash: hashToken(ownerToken),
      predictions,
      reports: [],
      createdAt: Date.now(),
    };
    await save(db);
  });
  send(res, 0, { slug: id, ownerToken, recoveryPath: `/manage/${id}#k=${encodeURIComponent(ownerToken)}` });
}

async function handleBingo(req, res, pathname) {
  const segments = segmentsOf(pathname);
  const method = req.method;
  if (method === "POST" && segments.length === 1 && segments[0] === "events") {
    req.resume();
    send(res, 0, { ok: true });
    return;
  }
  if (method === "POST" && segments.length === 1 && segments[0] === "cards") {
    await create(req, res);
    return;
  }
  const slugId = segments.length > 1 ? segments[1] : "";
  const cardRoute = segments.length > 0 && segments[0] === "cards" && slugId !== "";
  const jar = cookies(req);
  const extra = segments.length > 2 ? segments[2] : "";
  const tail = segments.length > 3 ? segments[3] : "";

  if (cardRoute && method === "GET" && segments.length === 2) {
    const db = await load();
    const card = db.cards[slugId];
    if (card == null) fail(res, 404, "Card not found.");
    else send(res, 0, view(card, false));
    return;
  }
  if (cardRoute && method === "GET" && extra === "manage" && segments.length === 3) {
    const db = await load();
    const card = db.cards[slugId];
    if (card == null) fail(res, 404, "Card not found.");
    else if (!tokenMatches(card, jar[`bk_${slugId}`])) fail(res, 401, "Private");
    else send(res, 0, view(card, true));
    return;
  }
  if (cardRoute && method === "POST" && extra === "session" && segments.length === 3) {
    const body = await readBody(req);
    const db = await load();
    const card = db.cards[slugId];
    if (card == null) {
      fail(res, 404, "Card not found.");
      return;
    }
    const ownerToken = text(body.token);
    if (!tokenMatches(card, ownerToken)) {
      fail(res, 403, "That key does not match this card.");
      return;
    }
    send(res, 0, view(card, true), 200, ownerCookie(slugId, ownerToken));
    return;
  }
  if (cardRoute && method === "PATCH" && segments.length === 2) {
    const body = await readBody(req);
    const cookieToken = jar[`bk_${slugId}`];
    const result = await queue(async () => {
      const db = await load();
      const card = db.cards[slugId];
      if (card == null) return { error: "Card not found.", status: 404 };
      const ownerToken = tokenOf(body.token, cookieToken);
      if (!tokenMatches(card, ownerToken)) return { error: "That key does not match this card.", status: 403 };
      if (Object.hasOwn(body, "nickname") && body.nickname != null) {
        const nickname = clean(body.nickname, 24);
        if (nickname === "") return { error: "Add a nickname first.", status: 400 };
        if (card.title != null && card.title === defaultTitle(card.nickname)) card.title = defaultTitle(nickname);
        card.nickname = nickname;
      }
      if (Object.hasOwn(body, "theme") && body.theme != null) {
        const theme = typeof body.theme === "string" ? body.theme : "";
        if (!THEMES.includes(theme)) return { error: "Pick a theme.", status: 400 };
        card.theme = theme;
      }
      await save(db);
      return { card, token: ownerToken };
    });
    if (result.error) fail(res, result.status, result.error);
    else send(res, 0, view(result.card, true), 200, ownerCookie(slugId, result.token));
    return;
  }
  if (cardRoute && method === "DELETE" && segments.length === 2) {
    const ownerToken = jar[`bk_${slugId}`];
    const result = await queue(async () => {
      const db = await load();
      const card = db.cards[slugId];
      if (card == null) return { error: "Card not found.", status: 404 };
      if (!tokenMatches(card, ownerToken)) return { error: "That key does not match this card.", status: 403 };
      delete db.cards[slugId];
      await save(db);
      return {};
    });
    if (result.error) fail(res, result.status, result.error);
    else send(res, 0, { ok: true }, 200, `bk_${slugId}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
    return;
  }
  if (cardRoute && method === "POST" && extra === "report" && segments.length === 3) {
    const body = await readBody(req);
    const reason = clean(body.reason, 500);
    if (reason.length < 2) {
      fail(res, 400, "Tell us what is wrong.");
      return;
    }
    const result = await queue(async () => {
      const db = await load();
      const card = db.cards[slugId];
      if (card == null) return { error: "Card not found.", status: 404 };
      card.reports.push({ reason, at: Date.now() });
      if (card.reports.length > 20) card.reports = card.reports.slice(-20);
      await save(db);
      return {};
    });
    if (result.error) fail(res, result.status, result.error);
    else send(res, 0, { ok: true });
    return;
  }
  if (cardRoute && method === "POST" && extra === "predictions" && segments.length === 3) {
    const body = await readBody(req);
    const content = clean(body.content, 80);
    if (content.length < 2) {
      fail(res, 400, "Write at least 2 characters.");
      return;
    }
    const ip = clientIp(req);
    const cookieToken = jar[`bk_${slugId}`];
    const result = await queue(async () => {
      const db = await load();
      const card = db.cards[slugId];
      if (card == null) return { error: "Card not found.", status: 404 };
      if (truthy(body.asOwner)) {
        const ownerToken = tokenOf(body.token, cookieToken);
        if (!tokenMatches(card, ownerToken)) return { error: "That key does not match this card.", status: 403 };
        let position = jsIndex(body.position, !Object.hasOwn(body, "position"));
        if (position == null || position < 0 || position > 24 || position === 12) {
          return { error: "Pick an open square.", status: 400 };
        }
        if (occupied(card).has(position)) return { error: "That square is taken.", status: 400 };
        card.predictions.push(prediction(content, card.nickname, "approved", position, position));
        await save(db);
        return { card, token: ownerToken };
      }
      if (limited(ip, slugId)) return { error: "Too many predictions from this browser. Try again later.", status: 429 };
      let requested = jsIndex(body.position, !Object.hasOwn(body, "position"));
      if (requested == null || requested < 0 || requested > 24 || requested === 12) requested = null;
      card.predictions.push(prediction(content, clean(body.contributorName, 24), "pending", null, requested));
      await save(db);
      return {};
    });
    if (result.error) fail(res, result.status, result.error);
    else if (result.card) send(res, 0, view(result.card, true), 200, ownerCookie(slugId, result.token));
    else send(res, 0, { ok: true });
    return;
  }
  if (cardRoute && method === "POST" && extra === "predictions" && segments.length === 4) {
    const body = await readBody(req);
    const cookieToken = jar[`bk_${slugId}`];
    const result = await queue(async () => {
      const db = await load();
      const card = db.cards[slugId];
      if (card == null) return { error: "Card not found.", status: 404 };
      const ownerToken = tokenOf(body.token, cookieToken);
      if (!tokenMatches(card, ownerToken)) return { error: "That key does not match this card.", status: 403 };
      const item = card.predictions.find((row) => row.id === tail) ?? null;
      if (item == null) return { error: "Prediction not found.", status: 404 };
      const action = Object.hasOwn(body, "action") && typeof body.action === "string" ? body.action : "";
      if (action === "approve") {
        if (item.status !== "pending") return { error: "That prediction is not waiting.", status: 400 };
        let position = item.requestedPosition;
        const taken = occupied(card);
        if (position == null || taken.has(position)) position = firstEmpty(card);
        if (position == null) return { error: "This card is full.", status: 400 };
        item.position = position;
        item.status = "approved";
      } else if (action === "reject" || action === "unplace") {
        item.position = null;
        item.status = "rejected";
        item.isCompleted = false;
      } else if (action === "complete" || action === "uncomplete") {
        if (!completionOpen()) return { error: "Marking predictions complete opens on January 1, 2027.", status: 400 };
        if (item.status !== "approved" || item.position == null) {
          return { error: "Only squares on the card can be marked.", status: 400 };
        }
        item.isCompleted = action === "complete";
      } else return { error: "Unknown action.", status: 400 };
      await save(db);
      return { card, token: ownerToken };
    });
    if (result.error) fail(res, result.status, result.error);
    else send(res, 0, view(result.card, true), 200, ownerCookie(slugId, result.token));
    return;
  }
  fail(res, 404, "Not found.");
}

function inside(root, target) {
  const rel = path.relative(root, target);
  return rel === "" || (!rel.startsWith(`..${path.sep}`) && rel !== ".." && !path.isAbsolute(rel));
}

async function serveStatic(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    res.end();
    return;
  }
  if (pathname.includes("\0")) {
    res.writeHead(400);
    res.end();
    return;
  }
  const relative = pathname.startsWith("/") ? pathname.slice(1) : pathname;
  const slash = relative.lastIndexOf("/");
  const last = slash >= 0 ? relative.slice(slash + 1) : relative;
  const fileRequest = last.includes(".");
  const target = path.normalize(fileRequest ? path.resolve(staticRoot, relative) : path.resolve(staticRoot, "index.html"));
  if (!inside(staticRoot, target)) {
    res.writeHead(403);
    res.end();
    return;
  }
  let info;
  try {
    info = await stat(target);
  } catch {
    res.writeHead(404);
    res.end();
    return;
  }
  if (!info.isFile()) {
    res.writeHead(404);
    res.end();
    return;
  }
  const name = path.basename(target);
  const dot = name.lastIndexOf(".");
  const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
  res.writeHead(200, {
    "Content-Type": TYPES[ext] || "application/octet-stream",
    "Content-Length": info.size,
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(readFileSync(target));
}

const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url || "/", "http://127.0.0.1").pathname;
    const isBingo = pathname === "/api/bingo" || pathname.startsWith("/api/bingo/");
    const isApi = pathname === "/api" || pathname.startsWith("/api/");
    if (isBingo) {
      try {
        await handleBingo(req, res, pathname);
      } catch (error) {
        if (res.headersSent) return;
        const status = error.status || 500;
        const message = error instanceof Error ? error.message : "";
        fail(res, status, message == null || String(message).trim() === "" ? "Request failed" : String(message));
      }
      return;
    }
    if (isApi) {
      res.writeHead(404);
      res.end();
      return;
    }
    await serveStatic(req, res, pathname);
  } catch {
    if (!res.headersSent) {
      res.writeHead(500);
      res.end();
    }
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`2027 Bingo http://0.0.0.0:${PORT}`);
});
