import {
  SAMPLE,
  THEME_META,
  THEMES,
  bingoLinePositions,
  filledCount,
  shapeCells,
  shareText,
  toneOf,
  glyphOf,
  openPositions,
} from "/lib/bingo-core.mjs";
import { downloadPoster } from "/poster.js";

const app = document.querySelector("#app");
const TITLES = {
  home: "2027 Bingo Card Maker – Let Your Friends Predict Your 2027",
  create: "Create Your 2027 Bingo Card",
  generator: "Free 2027 Bingo Card Generator & Maker",
  ideas: "2027 Bingo Card Ideas: 100+ Fun Predictions for the New Year",
  predictions: "2027 Predictions Bingo – Make Fun Predictions With Friends",
  templates: "Free 2027 Bingo Card Templates",
  play: "How to Play 2027 Bingo",
  about: "About 2027 Bingo",
  privacy: "Privacy – 2027 Bingo",
  terms: "Terms – 2027 Bingo",
};

const HOME_DESC =
  "Create your free 2027 bingo card, invite friends to predict what will happen to you, and see which predictions come true. No sign-up required.";

const state = {
  route: parse(location.pathname),
  toast: "",
  ideas: [],
  categories: [],
  ideasQ: "",
  homeCells: shapeCells(SAMPLE.map((cell, index) => ({ ...cell, id: `sample-${index}`, contributorName: "friends", isCompleted: false }))),
  homeDialog: null,
  create: { nickname: "", theme: "cozy", error: "", busy: false },
  gen: {
    title: "My 2027 Bingo",
    nickname: "Me",
    theme: "cozy",
    map: Object.fromEntries(SAMPLE.map((cell) => [cell.position, cell.content])),
    edit: null,
    draft: "",
    error: "",
    busy: false,
  },
  pub: null,
  pubUi: blankPub(),
  man: null,
  manToken: "",
  manUi: blankMan(),
};

function blankPub() {
  return { open: false, pos: null, content: "", name: "", ideas: [], err: "", thanks: false, report: false, reason: "", poster: false, missing: false };
}
function blankMan() {
  return { gate: false, key: "", nick: "", open: false, cell: null, content: "", ideas: [], err: "", busy: false, loading: false };
}

function parse(pathname) {
  let path = pathname || "/";
  let locale = "";
  if (path === "/zh" || path.startsWith("/zh/")) {
    locale = "zh";
    path = path.slice(3) || "/";
  }
  const parts = path.split("/").filter(Boolean);
  const queryId = new URLSearchParams(location.search).get("r") || "";
  const slug = parts[1] ? decodeURIComponent(parts[1]) : queryId;
  const name =
    path === "/" ? "home"
    : path === "/create" ? "create"
    : path === "/ideas" ? "ideas"
    : path === "/generator" ? "generator"
    : path === "/how-to-play" ? "play"
    : path === "/templates" ? "templates"
    : path === "/predictions" ? "predictions"
    : path === "/about" ? "about"
    : path === "/privacy" ? "privacy"
    : path === "/terms" ? "terms"
    : parts[0] === "b" ? "card"
    : parts[0] === "manage" ? "manage"
    : "missing";
  return { name, slug, locale };
}

function href(path) {
  return `${state.route.locale ? "/zh" : ""}${path}`;
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function params() {
  return new URLSearchParams(location.search);
}

async function api(url, { method = "GET", body } = {}) {
  const res = await fetch(url, {
    method,
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({ code: -1, message: "Request failed" }));
  if (data.code !== 0) throw new Error(data.message || "Request failed");
  return data.data;
}

function toast(message) {
  state.toast = message;
  render();
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    state.toast = "";
    render();
  }, 2200);
}

function sampleIdeas(count, exclude = []) {
  const skip = new Set(exclude.map((item) => item.trim().toLowerCase()));
  const pool = state.ideas.map((item) => item.text).filter((text) => !skip.has(text.toLowerCase()));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.max(0, count));
}

function themeOf(name) {
  if (name === "card") return state.pub?.theme || "cozy";
  if (name === "manage") return state.man?.theme || "cozy";
  if (name === "create") return state.create.theme;
  if (name === "generator") return state.gen.theme;
  return "cozy";
}

function cellsWithLines(cells, open) {
  if (!open) return cells;
  const wins = new Set(bingoLinePositions(cells));
  return cells.map((cell) => ({ ...cell, line: wins.has(cell.position) }));
}

function grid(cells, { interactive = false, who = "" } = {}) {
  return `<div class="bingo-grid">${cells
    .map((cell) => {
      const clickable = interactive && !cell.isFree;
      const cls = [
        "bingo-cell",
        `bingo-cell-${cell.tone}`,
        cell.isCompleted && !cell.isFree ? "bingo-cell-done" : "",
        cell.line ? "bingo-cell-line" : "",
        clickable ? "cursor-pointer" : "cursor-default",
      ]
        .filter(Boolean)
        .join(" ");
      const body = !cell.content
        ? `<span class="plus">+</span>`
        : who
          ? `<span class="cell-label${cell.isFree ? " caps" : ""}">${esc(cell.content)}</span>${cell.isFree ? "" : `<span class="who">${esc(who)}</span>`}`
          : `<span class="cell-label${cell.isFree ? " caps" : ""}">${esc(cell.content)}</span><span class="glyph${cell.isFree ? " free-glyph" : ""}">${esc(glyphChar(cell.isFree ? "star" : cell.glyph))}</span>`;
      return `<button type="button" class="${cls}" ${clickable ? "" : "disabled"} data-cell="${cell.position}" title="${esc(cell.content || "Add a prediction")}">${body}</button>`;
    })
    .join("")}</div>`;
}

function glyphChar(name) {
  if (name === "star") return "★";
  if (name === "heart") return "♡";
  if (name === "sun") return "☀";
  if (name === "diamond") return "✦";
  return name || "";
}

function themePicker(value) {
  return `<div class="theme-grid">${THEMES.map((id) => {
    const meta = THEME_META[id];
    return `<button type="button" class="theme-opt${id === value ? " on" : ""}" data-theme="${id}"><b>${esc(meta.name)}</b><span>${esc(meta.blurb)}</span></button>`;
  }).join("")}</div>`;
}

function chrome(theme, inner) {
  const links = [
    ["/create", "Create"],
    ["/ideas", "Ideas"],
    ["/generator", "Generator"],
    ["/how-to-play", "How to play"],
  ];
  const foot = [
    ["/ideas", "Ideas"],
    ["/templates", "Templates"],
    ["/predictions", "Predictions"],
    ["/about", "About"],
    ["/privacy", "Privacy"],
    ["/terms", "Terms"],
  ];
  return `<div class="bingo-app" data-bingo-theme="${esc(theme)}">
    <header class="shell topbar">
      <a class="bingo-display brand" href="${href("/")}">2027 Bingo</a>
      <nav class="nav">${links.map(([path, label]) => `<a class="bingo-ghost" href="${href(path)}">${label}</a>`).join("")}</nav>
      <a class="make" href="${href("/create")}">Make yours</a>
    </header>
    <main class="shell page">${inner}</main>
    <footer class="shell foot">
      <nav>${foot.map(([path, label]) => `<a class="bingo-ghost" href="${href(path)}">${label}</a>`).join("")}</nav>
      <p>Free to use. No sign-up. Built for friends, not ads.</p>
    </footer>
    ${state.toast ? `<div class="toast">${esc(state.toast)}</div>` : ""}
  </div>`;
}

function dialog({ title, hint, owner, content, name, ideas, err, busy, label }) {
  return `<div class="modal-back" data-close="1"><form class="bingo-frame modal" data-dialog="1">
    <button type="button" class="modal-x" data-dismiss="1" aria-label="Close"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
    <div class="modal-head">
      <h2 class="bingo-display">${esc(title)}</h2>
      <p class="hint">${esc(hint)}</p>
    </div>
    <textarea class="field" data-field="predict" maxlength="80" placeholder="Fall in love, visit Japan, get a cat…">${esc(content)}</textarea>
    <div class="suggest">${ideas.map((idea) => `<button type="button" data-idea="${esc(idea)}">${esc(idea)}</button>`).join("")}</div>
    ${owner ? "" : `<input class="field" data-field="who" maxlength="24" placeholder="Your name (optional)" value="${esc(name)}" />`}
    ${err ? `<p class="err">${esc(err)}</p>` : ""}
    <div class="modal-foot"><button class="modal-save" type="submit" ${busy || content.trim().length < 2 ? "disabled" : ""}>${esc(label)}</button></div>
  </form></div>`;
}

function home() {
  const filled = filledCount(state.homeCells);
  const faq = [
    ["Is this 2027 bingo card maker free?", "Yes. No account, no paywall, and no email is required to create or share a card."],
    ["Do friends need to sign up?", "No. They open your public link, write a prediction, and can leave a name."],
    ["Who can see predictions?", "Only you see incoming predictions until you approve them onto the public card."],
    ["What if I lose the manage link?", "Save the private manage URL shown after you create a card. This site cannot reset a lost key."],
  ];
  return `<div class="miss">
    <header class="miss-bar"><div class="miss-row">
      <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
      <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
    </div></header>
    <article class="gen-wrap">
      <p class="miss-kicker">The year is still blank</p>
      <h1>2027 Bingo Card Maker</h1>
      <p class="miss-lead">Let friends predict your 2027 on a 5×5 card. You approve what stays public.</p>
      <div class="home-frame"><div class="home-paper">${grid(state.homeCells, { interactive: false, who: "friends" })}
        <p class="home-count">${filled} of 24 squares filled. This demo is not saved — create a card to share it.</p>
        <p class="home-cta"><a class="miss-btn" href="${href("/create")}">Create My 2027 Bingo</a></p>
        <p class="home-sub"><a href="${href("/generator")}">Make a custom bingo card</a></p>
      </div></div>
      <div class="gen-prose">
        <p>A 2027 bingo card maker is a 5×5 grid you share with people who actually know you. The center square is FREE SPACE. The other twenty-four squares start empty. Friends write short predictions — a job change, a trip, a chaotic haircut — and you decide what stays on the public card. Nothing here is a horoscope. It is a group chat that happens to look like a paper bingo board.</p>
        <h2>How a 2027 bingo card maker works</h2>
        <p>You create a card with a nickname and a look. The site gives you two links. The public one is safe to paste into a group. Friends open it on a phone, tap an empty square, and send a prediction. They do not make an account. You keep a private manage link; that link is the only key. If you lose it, this site cannot rebuild it, so save it before you close the tab.</p>
        <p>Incoming predictions wait for you. Approve the ones that belong on the year. Reject the rest. Only approved squares show on the public grid. From 1 January 2027 you can mark a square complete when it actually happens. Five in a row — across, down, or diagonal — counts as bingo. FREE SPACE counts in every line that crosses the middle.</p>
        <p>The maker is free. There is no paywall on create, share, or play. Hosting may pause a card after long inactivity, so treat the grid as a social game, not a vault. Screenshot anything you would be sad to lose.</p>
        <p>A useful card is one your group can finish in a lunch break. Nickname, theme, create, paste the public link, close the laptop. The manage link stays in your bookmarks. When three predictions arrive you approve them on the phone in the same skin you picked. That is the whole onboarding. There is no tutorial modal and no email drip.</p>
        <p>If you want to fill the squares yourself first, use the free 2027 bingo card generator. If you want a list to steal from, open 2027 bingo card ideas. If you only wanted the rules, skip ahead to how to play 2027 bingo.</p>
        <h2>2027 bingo card ideas you can steal</h2>
        <p>People search for a 2027 bingo card maker when they want squares that sound like a real year, not a corporate vision board. Steal a few to seed the grid, then let friends rewrite them:</p>
        <ul class="home-ideas"><li>Get a new job</li><li>Fall in love</li><li>Visit Japan</li><li>Start a business</li><li>Go viral</li><li>Learn to cook</li></ul>
        <p>Those six are a starting set. The ideas page has more than a hundred, grouped into career, travel, love, health, plot twists, and everyday life. A good square is specific enough to argue about in December and short enough to read on a phone. “Move abroad” is better than “be happy.” “Buy a plant and not kill it” is better than “grow as a person.”</p>
        <p>The card is still yours. Friends propose; you place. That is the whole product. If a friend writes something you would not put on a fridge, dismiss it. The public grid is the only version that should be screenshotted into a story. Dashed empty squares are an invitation; they are not a failure. A card with twelve sharp lines and twelve blanks is often funnier than a card stuffed with slogans.</p>
        <p>Search results for a 2027 bingo card maker are full of printable PDFs with the same twelve goals. This page is the other thing: a live grid with a public URL, an owner key, and a year attached to it. You can still print a screenshot. You cannot download someone else’s year and pretend it is yours — every card starts empty unless you type it.</p>
        <h2>Four looks for the same 5×5 grid</h2>
        <p>The grid is always twenty-five squares. The skin changes how it feels in a screenshot:</p>
        <ul class="home-ideas">
          <li>Cozy Vintage — cream paper and warm filled squares, close to a boxed board game.</li>
          <li>Y2K Pop — loud stickers and pink type.</li>
          <li>Midnight Stars — navy card, gold FREE SPACE.</li>
          <li>Minimal Editorial — black, white, easy to print.</li>
        </ul>
        <p>Pick one when you create a 2027 bingo card, or preview them on free 2027 bingo card templates. The memory of this site is the gold FREE SPACE stamp sitting in the middle of a garden-green page — one loud square, everything else quiet.</p>
        <p>Read how to play 2027 bingo if you want the rules without the marketing, or 2027 predictions bingo if you care about the social loop more than the grid itself.</p>
      </div>
      <p class="miss-related"><a href="${href("/create")}">Create a 2027 bingo card</a><a href="${href("/ideas")}">2027 bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></p>
      <section class="faq-block"><h2>Frequently asked questions</h2>${faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")}</section>
    </article>
  </div>`;
}

function createPage() {
  const { nickname, theme, error, busy } = state.create;
  const cells = shapeCells(
    SAMPLE.map((cell, index) => ({
      id: `p-${index}`,
      position: cell.position,
      content: cell.content,
      contributorName: nickname || "you",
      isCompleted: false,
    })),
  );
  const themes = THEMES.map((id) => `<label data-theme="${id}"><input type="radio" name="theme" value="${id}" ${id === theme ? "checked" : ""}> ${esc(THEME_META[id].name)}</label>`).join("");
  return `<div class="miss">
    <header class="miss-bar"><div class="miss-row">
      <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
      <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
    </div></header>
    <article class="gen-wrap">
      <p class="miss-kicker">Create in seconds</p>
      <h1>Create My 2027 Bingo</h1>
      <p class="miss-lead">Pick a nickname and a theme. You get a public share link and a private manage link.</p>
      <div class="gen-frame">
        <label class="gen-label">Nickname</label>
        <input class="gen-input" data-field="nickname" maxlength="24" placeholder="Maya" value="${esc(nickname)}" />
        <p class="gen-label">Theme</p>
        <div class="gen-themes">${themes}</div>
        <div class="gen-board">${grid(cells, { who: "friends" })}</div>
        ${error ? `<p class="err">${esc(error)}</p>` : ""}
        <button class="miss-btn gen-wide" type="button" data-action="create" ${busy ? "disabled" : ""}>${busy ? "Creating…" : "Create My Card"}</button>
        <p class="gen-muted">You get a private manage link. Keep it. This site cannot reset a lost key.</p>
      </div>
      <div class="gen-prose">
        <h2>Create a 2027 bingo card in one minute</h2>
        <p>A 2027 bingo card maker should not feel like software. Type a nickname, pick a theme, tap create. You land on a private manage page with two URLs. One is public. One is yours. Send only the public one.</p>
        <p>The nickname is the label on the card, not a login. Friends see it at the top of the grid. You can use a first name, a group name, or a joke. Keep it short; it has to fit on a phone screenshot.</p>
        <p>The four themes are cosmetic. They do not change the rules. Cozy Vintage is the default because it photographs like a paper board. Y2K Pop is louder. Midnight Stars is the late-night version. Minimal Editorial prints cleanly.</p>
        <p>After you create, the public card is empty except for FREE SPACE. That is intentional. The fun of a 2027 bingo card maker is watching friends argue about which square you will actually live. If you would rather fill the grid yourself, switch to the bingo card generator and convert it into a friends card when you are ready.</p>
        <h2>What happens after you share</h2>
        <p>Friends open the public link, tap a dashed square, and write 2–80 characters. Links and contact details are blocked. Each browser can send a few predictions per card; that limit exists so one person cannot flood you. You approve or dismiss on the manage page. Approved text is what the rest of the world sees.</p>
        <p>Save the manage link. Bookmark it. Mail it to yourself. This site stores an owner key on that URL (in the hash, so it does not go out in Referer headers when you paste the public link). Another device can claim the same card if you open the manage URL there. If you only send the public link, the other device is just a visitor.</p>
        <p>From 1 January 2027, tap a filled square on the manage page to mark it complete. Lines use the classic bingo pattern, and FREE SPACE always counts.</p>
        <p>Need squares? Copy from 2027 bingo card ideas. Need rules in one page? Read how to play.</p>
      </div>
      <p class="miss-related"><a href="${href("/generator")}">Use the generator instead</a><a href="${href("/ideas")}">Need squares first?</a><a href="${href("/templates")}">See templates</a></p>
    </article>
  </div>`;
}

function ideasPage() {
  const q = state.ideasQ.trim().toLowerCase();
  const groups = state.categories
    .map((category) => ({
      category,
      items: state.ideas.filter((item) => item.category === category && (!q || item.text.toLowerCase().includes(q))),
    }))
    .filter((group) => group.items.length);
  return `<div class="miss">
    <header class="miss-bar"><div class="miss-row">
      <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
      <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
    </div></header>
    <article class="gen-wrap">
      <p class="miss-kicker">Steal a square</p>
      <h1>2027 Bingo Card Ideas</h1>
      <p class="miss-lead">More than a hundred original predictions. Copy a line, then let friends rewrite it.</p>
      <label class="gen-label">Search ideas</label>
      <input class="gen-input" data-field="ideasQ" placeholder="japan, job, cat" value="${esc(state.ideasQ)}" />
      <div class="ideas">${groups
        .map(
          (group) => `<section class="idea-group">
            <h2 class="idea-cat">${esc(group.category)}</h2>
            <ul class="idea-list">${group.items
              .map(
                (item) =>
                  `<li class="idea-row">${esc(item.text)}<button class="copy" type="button" data-copy="${esc(item.text)}">Copy</button></li>`,
              )
              .join("")}</ul>
          </section>`,
        )
        .join("")}</div>
      <div class="gen-prose">
        <h2>How to use 2027 bingo card ideas</h2>
        <p>These 2027 bingo card ideas are prompts, not a script. Copy a line onto a square, then let friends rewrite it so it sounds like your year. A card full of generic goals is a poster. A card full of specific, slightly rude guesses is a game.</p>
        <p>Keep each square under eighty characters. Prefer verbs. Prefer things a friend could witness. “Start therapy” is a square. “Be healthier” is not. “Miss a train dramatically” is a square. “Travel more” is not.</p>
        <p>Mix categories. A grid that is only career squares feels like a performance review. A grid that is only plot twists feels like a soap opera. The mix is the joke: one promotion, one plant, one city, one haircut.</p>
        <p>When you have a shortlist, create a 2027 bingo card and leave most squares empty so friends can fight over them. If you already know twenty-four lines, paste them into the generator.</p>
        <p>The list above is original to this site. It is not scraped from another maker. If a line does not fit your life, skip it. The 2027 bingo card maker still works with a grid of inside jokes that would make no sense on a stranger’s phone.</p>
      </div>
      <section class="faq-block"><h2>Frequently asked questions</h2><h3>Can I copy these 2027 bingo card ideas onto my card?</h3><p>Yes. Copy a line, then place it on a square in the generator or wait for friends to send their own.</p><h3>Are these ideas reused from other sites?</h3><p>No. This list was written for this 2027 bingo card maker.</p></section>
      <p class="home-cta ideas-cta"><a class="miss-btn" href="${href("/create")}">Add ideas to a bingo card</a></p>
    </article>
  </div>`;
}

function generatorPage() {
  const { title, nickname, theme, map, edit, draft, error, busy } = state.gen;
  const cells = shapeCells(
    openPositions()
      .filter((position) => map[position])
      .map((position) => ({
        id: `g-${position}`,
        position,
        content: map[position],
        contributorName: nickname,
        isCompleted: false,
      })),
  );
  const themes = THEMES.map((id) => `<label data-theme="${id}"><input type="radio" name="theme" value="${id}" ${id === theme ? "checked" : ""}> ${esc(THEME_META[id].name)}</label>`).join("");
  return `<div class="miss">
    <header class="miss-bar"><div class="miss-row">
      <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
      <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
    </div></header>
    <article class="gen-wrap generator-wrap">
      <p class="miss-kicker">Write the year first</p>
      <h1>Free 2027 Bingo Card Generator</h1>
      <p class="miss-lead">Fill the 5×5 yourself, then convert it into a card friends can still add to.</p>
      <div class="gen-frame">
        <label class="gen-label">Title</label>
        <input class="gen-input" data-field="title" value="${esc(title)}" />
        <label class="gen-label">Nickname</label>
        <input class="gen-input" data-field="genName" value="${esc(nickname)}" />
        <p class="gen-label">Theme</p>
        <div class="gen-themes">${themes}</div>
        <div class="gen-board">${grid(cells, { interactive: true, who: "friends" })}</div>
        <label class="gen-label">Selected square</label>
        <textarea class="gen-input gen-area" data-field="draft" maxlength="80" placeholder="Tap a square, then write it here">${esc(draft)}</textarea>
        <button class="miss-btn" type="button" data-action="save-square" ${edit == null ? "disabled" : ""}>Write this square</button>
        <p class="gen-muted">Squares stay in this browser until you turn the grid into a shareable card.</p>
        <p class="err">${error ? esc(error) : ""}</p>
        <button class="miss-btn gen-wide" type="button" data-action="convert" ${busy ? "disabled" : ""}>Turn this into a friends card</button>
      </div>
      <div class="gen-prose">
        <h2>Fill the grid yourself, then share it</h2>
        <p>The generator is the same 5×5 2027 bingo card maker with the friends loop turned off until you say so. Tap a square, write the year you actually want on paper, and keep going until twenty-four squares feel right. The center stays FREE SPACE. Nothing is uploaded while you edit; the grid lives in this browser.</p>
        <p>When the card looks finished you can turn it into a friends card. That step creates a public link and a private manage link, same as Create My 2027 Bingo. Friends can still propose extra squares for empty cells. If you filled every square, they are here to watch the year, not to write it.</p>
        <p>Use the generator when you already know the jokes. Use create-and-share when you want the group chat to invent them. Both paths are free. Neither asks for email.</p>
        <p>A practical way to work: steal ten lines from bingo card ideas, write ten that only your friends would understand, and leave four empty for people who will be louder than you in the group. Titles can be “Maya’s 2027” or “the house chat.” Themes match the templates page — Cozy Vintage, Y2K Pop, Midnight Stars, Minimal Editorial.</p>
        <p>This is still a 2027 bingo card maker, not a printable PDF factory. You can screenshot the grid. If you need a paper copy, the editorial skin is the easiest to print from a phone. The gold FREE SPACE stamp is supposed to be the one thing that survives a screenshot in a dark chat.</p>
        <p>Rules stay the same after you convert: you approve public squares, you keep the manage link, bingo lines open in 2027. Read how to play 2027 bingo before you send anything you would not want on a fridge.</p>
      </div>
      <p class="miss-related"><a href="${href("/create")}">Create a 2027 bingo card</a><a href="${href("/ideas")}">2027 bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></p>
    </article>
  </div>`;
}

function posterButtons() {
  return `<div class="pair">
    <button class="pill" type="button" data-poster="story">Story 1080×1920</button>
    <button class="pill" type="button" data-poster="post">Post 1080×1080</button>
  </div>`;
}

function shareBar(slug, nickname) {
  return `<div class="share">
    <button class="bingo-cta" type="button" data-action="native-share">Share my card</button>
    <div class="share-grid">
      <button class="pill" type="button" data-action="copy-link">Copy link</button>
      <a class="pill" data-action="whatsapp" href="https://wa.me/?text=${encodeURIComponent(shareText(cardUrl(slug)))}" target="_blank" rel="noreferrer">WhatsApp</a>
      <a class="pill" data-action="telegram" href="https://t.me/share/url?url=${encodeURIComponent(cardUrl(slug))}&text=${encodeURIComponent(shareText(cardUrl(slug)))}" target="_blank" rel="noreferrer">Telegram</a>
      <button class="pill" type="button" data-action="toggle-poster">Download</button>
    </div>
  </div>`;
}

function cardUrl(slug) {
  return `${location.origin}/b/${slug}`;
}

function cardPage() {
  if (!state.route.slug) {
    return `<div class="miss">
      <header class="miss-bar"><div class="miss-row">
        <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
        <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
      </div></header>
      <article class="gen-wrap">
        <h1>2027 bingo card</h1>
        <p class="miss-lead">This page opens from a public share link.</p>
        <div class="gen-frame card-frame">
          <div class="share-row"><input class="gen-input" readonly value="" /><button class="miss-btn" type="button">Copy link</button></div>
          <button class="miss-btn gen-wide" type="button">Share</button>
          <div hidden>
            <label class="gen-label" for="pred">Your prediction</label>
            <textarea class="gen-input gen-area" id="pred" maxlength="80" placeholder="They finally visit Japan"></textarea>
            <label class="gen-label" for="from">Your name (optional)</label>
            <input class="gen-input" id="from" type="text" maxlength="24" />
            <p class="err">Open a card from a share link, or create one.</p>
            <button class="miss-btn gen-wide" type="button">Send prediction</button>
          </div>
          <label class="gen-label" for="why">Report this card</label>
          <input class="gen-input" id="why" type="text" />
          <button class="miss-btn" type="button">Send report</button>
        </div>
        <div class="gen-prose"><p>Open this page from a public share link (<code>/b?r=</code> plus the card id). Tap a dashed square, write a short prediction, and send it. The owner decides what lands on the public 5×5. This page is not listed in search results because every card is personal. To start your own grid, <a href="${href("/create")}">create a 2027 bingo card</a>.</p></div>
      </article>
    </div>`;
  }
  if (state.pubUi.missing) {
    return `<section class="bingo-frame sheet"><h1 class="bingo-display">Card not found</h1><p class="lede">This link does not match a card.</p><a class="bingo-cta gap" href="${href("/")}">Back home</a></section>`;
  }
  if (!state.pub) return `<p class="loading">Loading card…</p>`;
  const card = state.pub;
  const who = card.nickname === "you" ? "the" : "their";
  return `<section class="bingo-frame sheet">
      <p class="bingo-kicker"><span>◆</span> The future is unwritten <span>◆</span></p>
      <h1 class="bingo-display lift card-title">${esc(card.title || `${card.nickname}'s 2027 Bingo`)}</h1>
      <p class="lede">What do you think will happen to ${esc(card.nickname)} in 2027?</p>
      <p class="lede tight">Add your prediction to ${who} bingo card!</p>
      <div class="grid-wrap">${grid(cellsWithLines(card.cells, true), { interactive: true })}</div>
      <p class="count">${card.filled} out of 24 predictions filled.${card.empty ? ` ${card.empty} squares still open.` : " Card is full."}</p>
      <button class="bingo-cta gap" type="button" data-action="predict">Make a prediction for ${esc(card.nickname)}</button>
      <div class="gap">${shareBar(state.route.slug, card.nickname)}</div>
      ${state.pubUi.poster ? `<div class="mt3">${posterButtons()}</div>` : ""}
      ${
        state.pubUi.thanks
          ? `<div class="thanks"><p class="ttl">Your prediction is in! ✨</p><p class="mt1">Now let your friends predict YOUR 2027.</p><a class="bingo-cta short mt3" href="${href(`/create?from=${encodeURIComponent(state.route.slug)}`)}">Create My Own Bingo Card</a></div>`
          : `<p class="center mt4"><a class="bingo-ghost" href="${href(`/create?from=${encodeURIComponent(state.route.slug)}`)}">Create your own 2027 Bingo ↗</a></p>`
      }
      <p class="fine">Public cards can be forwarded. Do not add private details.</p>
      <button class="tiny" type="button" data-action="report-toggle">Report abuse</button>
      ${
        state.pubUi.report
          ? `<form class="report" data-report="1"><textarea class="field" data-field="reason" placeholder="What’s wrong?">${esc(state.pubUi.reason)}</textarea><button class="pill" type="submit">Send report</button></form>`
          : ""
      }
    </section>
    ${
      state.pubUi.open
        ? dialog({
            title: `Predict ${card.nickname}'s 2027`,
            hint: `What do you think will happen to ${card.nickname} in 2027?`,
            owner: false,
            content: state.pubUi.content,
            name: state.pubUi.name,
            ideas: state.pubUi.ideas,
            err: state.pubUi.err,
            busy: false,
            label: "Submit prediction",
          })
        : ""
    }`;
}

function managePage() {
  if (!state.route.slug) {
    return `<div class="miss">
      <header class="miss-bar"><div class="miss-row">
        <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
        <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
      </div></header>
      <article class="gen-wrap">
        <h1>Manage your card</h1>
        <p class="miss-lead">Private page. Do not send this URL to the group chat.</p>
        <div class="gen-frame manage-frame">
          <p class="gen-muted">Private manage page. Do not send this URL — it is the key to the card. Share the public link instead.</p>
          <div class="share-row"><input class="gen-input" readonly value="" /><button class="miss-btn" type="button">Copy public link</button></div>
          <h2 class="idea-cat">Incoming predictions</h2>
          <label class="gen-label" for="own">Write a square yourself</label>
          <textarea class="gen-input gen-area" id="own" maxlength="80"></textarea>
          <label class="gen-label" for="slot">Empty square number (1–25, skip the center)</label>
          <input class="gen-input" id="slot" inputmode="numeric" placeholder="3" />
          <button class="miss-btn" type="button">Place on card</button>
          <p class="err">Missing card id.</p>
          <button class="miss-btn" type="button">Delete this card</button>
        </div>
        <div class="gen-prose"><p>This is the private manage page for a 2027 bingo card. Bookmark the full URL before you close the tab. Send friends the public link, not this one. You can approve incoming predictions, write squares yourself, mark squares complete after 1 January 2027, and delete the card. Lost manage links cannot be reset.</p></div>
      </article>
    </div>`;
  }
  if (state.manUi.loading) return `<p class="loading">Loading your card…</p>`;
  if (state.manUi.gate || !state.man) {
    return `<section class="bingo-frame sheet" style="max-width:28rem">
      <h1 class="bingo-display gate-title">Restore manage access</h1>
      <p class="hint-left">Paste the private key from your access link. It never goes into the page URL after restore.</p>
      <input class="field mt4" data-field="key" placeholder="Private key" value="${esc(state.manUi.key)}" />
      ${state.manUi.err ? `<p class="err">${esc(state.manUi.err)}</p>` : ""}
      <button class="bingo-cta gap" type="button" data-action="unlock">Unlock card</button>
    </section>`;
  }
  const card = state.man;
  const waiting = card.incoming || [];
  const cells = cellsWithLines(card.cells, card.completionOpen);
  return `<section class="bingo-frame sheet">
      <p class="bingo-kicker">Your private dashboard</p>
      <h1 class="bingo-display lift">${esc(card.title)}</h1>
      <p class="lede">${card.filled} / 24 filled · ${waiting.length} waiting</p>
      <div class="grid-wrap">${grid(cells, { interactive: true })}</div>
      <div class="mt5">${shareBar(state.route.slug, card.nickname)}</div>
      <div class="mt3">${posterButtons()}</div>
      <div class="note">
        <p class="ttl">Save your private access link</p>
        <p>${esc(card.recoveryHint)}</p>
        <button class="linkish" type="button" data-action="copy-private">Copy private link</button>
      </div>
    </section>
    <h2 class="bingo-display subhead">Incoming predictions</h2>
    <div class="block stack">${
      waiting.length
        ? waiting
            .map(
              (item) => `<article class="bingo-frame incoming">
                <p class="ttl">${esc(item.content)}</p>
                <p class="who">${esc(item.contributorName || "Anonymous")}</p>
                <div class="row">
                  <button class="mini go" type="button" data-mod="approve" data-id="${esc(item.id)}">Approve</button>
                  <button class="mini stop" type="button" data-mod="reject" data-id="${esc(item.id)}">Reject</button>
                </div>
              </article>`,
            )
            .join("")
        : `<p class="hint-left">Nothing waiting. Share the public link.</p>`
    }</div>
    <h2 class="bingo-display subhead">Edit card</h2>
    <section class="block edit-card">
      <label class="lbl next">Nickname</label>
      <input class="field" data-field="nick" value="${esc(state.manUi.nick)}" />
      <div class="mt3">${themePicker(card.theme)}</div>
      <button class="pill mt3" type="button" data-action="save-card">Save changes</button>
      <p class="hint-left mt4">${card.completionOpen ? "Tap a filled square to mark it completed for 2027." : "Marking predictions complete opens on January 1, 2027."}</p>
      ${state.manUi.err ? `<p class="err">${esc(state.manUi.err)}</p>` : ""}
      <button class="danger" type="button" data-action="delete-card">Delete card</button>
    </section>
    ${
      state.manUi.open
        ? dialog({
            title: "Fill this square",
            hint: "Write what you think belongs on your card.",
            owner: true,
            content: state.manUi.content,
            ideas: state.manUi.ideas,
            err: "",
            busy: state.manUi.busy,
            label: "Save to card",
          })
        : ""
    }`;
}

function staticPage(title, blocks, { cta, href: to, prose, legal } = {}) {
  const action = cta ? `<a class="bingo-cta mt6" href="${href(to)}">${esc(cta)}</a>` : "";
  if (prose) {
    return `<article class="prose"><h1 class="bingo-display">${esc(title)}</h1><ol>${blocks
      .map((block) => `<li class="bingo-frame">${esc(block)}</li>`)
      .join("")}</ol>${action}</article>`;
  }
  const inner = blocks
    .map((block) => {
      if (block.h) return `<h2>${esc(block.h)}</h2>`;
      const cls = [block.muted ? "muted" : "", block.sm ? "sm" : "", block.loose ? "loose" : ""].filter(Boolean).join(" ");
      return `<p class="${cls}">${esc(block.t)}</p>`;
    })
    .join("");
  return `<article class="bingo-frame article${legal ? " legal" : ""}"><h1 class="bingo-display">${esc(title)}</h1>${inner}${action}</article>`;
}

function templatesPage() {
  return `<div class="miss">
    <header class="miss-bar"><div class="miss-row">
      <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
      <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
    </div></header>
    <article class="gen-wrap">
      <p class="miss-kicker">Same grid, four skins</p>
      <h1>Free 2027 Bingo Card Templates</h1>
      <p class="miss-lead">Four looks, one 5×5. Pick a skin when you create the card — nothing to pay for.</p>
      <div class="gen-prose">
        <h2>What you actually get on a template</h2>
        <p>A 2027 bingo card template here is a skin, not a locked PDF. Every template uses the same 5×5 rules: twenty-four writable squares, one FREE SPACE, friend predictions, owner approval. You pick a look when you create the card. You can still screenshot it, still share a link, still play through 2027.</p>
        <h3>Cozy Vintage</h3>
        <p>Cream squares, soft fills, a paper-board mood. This is the default for a reason: it looks like something you could slide out of a game box. Filled cells pick up sand, sage, blush, and lilac tints so a finished card does not read as a spreadsheet.</p>
        <h3>Y2K Pop</h3>
        <p>Pink stickers, louder type, a chat-screenshot energy. Use it when the group already talks in stickers. The grid is the same; the photo in the chat will not be.</p>
        <h3>Midnight Stars</h3>
        <p>Navy field, light ink, a gold FREE SPACE. This is the night-bus version of the same 2027 bingo card maker. It is still readable on a phone if you keep predictions short.</p>
        <h3>Minimal Editorial</h3>
        <p>Black, white, print-first. If you want the card on a fridge, start here. There is no paid “print pack.” Screenshot and print from the phone.</p>
        <p>All four are free. None of them change moderation, owner keys, or bingo lines. After you pick one, you still need friends — or you still need the generator if you are filling the year yourself.</p>
        <p>Create from the button on this page, or go straight to Create My 2027 Bingo. If you are still collecting lines, sit with 2027 bingo card ideas first.</p>
      </div>
      <p class="home-cta"><a class="miss-btn" href="${href("/create")}">Use a template</a></p>
      <p class="miss-related"><a href="${href("/create")}">Create a 2027 bingo card</a><a href="${href("/ideas")}">2027 bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></p>
    </article>
  </div>`;
}

function missingPage() {
  document.title = "This 2027 bingo page is not here";
  return `<div class="miss">
    <header class="miss-bar"><div class="miss-row">
      <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
      <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
    </div></header>
    <article class="miss-wrap">
      <p class="miss-kicker">Missing page</p>
      <h1>This 2027 bingo page is not here</h1>
      <p class="miss-lead">The link may be old, mistyped, or it pointed at a card from before this rebuild. New cards start empty — previous visitor cards were not copied over.</p>
      <p class="miss-action"><a class="miss-btn" href="${href("/create")}">Create a 2027 bingo card</a></p>
      <p class="miss-related"><a href="${href("/")}">2027 bingo card maker</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></p>
    </article>
  </div>`;
}

function page() {
  const name = state.route.name;
  if (name === "home") return home();
  if (name === "create") return createPage();
  if (name === "ideas") return ideasPage();
  if (name === "generator") return generatorPage();
  if (name === "templates") return templatesPage();
  if (name === "card") return cardPage();
  if (name === "manage") return managePage();
  if (name === "play") {
    return `<div class="miss">
      <header class="miss-bar"><div class="miss-row">
        <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
        <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
      </div></header>
      <article class="gen-wrap">
        <p class="miss-kicker">Short rules</p>
        <h1>How to play 2027 Bingo</h1>
        <p class="miss-lead">Create, share, approve, then mark squares complete in 2027. FREE SPACE always counts.</p>
        <div class="gen-prose">
          <h2>The rules of this 2027 bingo card maker</h2>
          <ol class="rules">
            <li>Create a card with a nickname and a theme. The center square is FREE SPACE. It is already filled. You cannot write over it.</li>
            <li>Share the public link. Friends add predictions to empty squares. They do not need an account, an email, or an app install.</li>
            <li>Open the private manage link. Approve, dismiss, or write squares yourself. Only approved text shows on the public card.</li>
            <li>From 1 January 2027, mark squares complete on the manage page when they happen. Five in a row — across, down, or diagonal — is bingo. FREE SPACE counts for any line that includes the center.</li>
            <li>Each browser may only send a few predictions to the same card. That is anti-spam, not a moral judgment.</li>
            <li>Keep links, ads, and harassment off the squares. This site can hide a card after reports.</li>
            <li>The manage URL is the key. Anyone who has it can edit. Anyone who loses it cannot recover it from support, because there is no account.</li>
          </ol>
          <h2>What is not a rule</h2>
          <p>There is no prize table. There is no official list of “legal” predictions. There is no requirement to fill all twenty-four squares before January. A sparse card with sharp jokes is a better game than a crowded card of slogans.</p>
          <p>Blackout (every square complete) is a brag, not a separate mode. Diagonal lines count. The card does not auto-notify friends when you mark a square; send a screenshot if you want noise.</p>
          <p>If you want the social pitch instead of the rules, read 2027 predictions bingo. If you want squares, use bingo card ideas. When you are ready, create a card.</p>
        </div>
        <p class="home-cta"><a class="miss-btn" href="${href("/create")}">Start a card</a></p>
        <p class="miss-related"><a href="${href("/predictions")}">Predictions bingo</a><a href="${href("/create")}">Create a card</a><a href="${href("/about")}">About</a></p>
      </article>
    </div>`;
  }
  if (name === "predictions") {
    return `<div class="miss">
      <header class="miss-bar"><div class="miss-row">
        <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
        <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
      </div></header>
      <article class="gen-wrap">
        <p class="miss-kicker">Not a horoscope</p>
        <h1>2027 Predictions Bingo</h1>
        <p class="miss-lead">Ask people who know you what they think will happen next year, then play it as bingo.</p>
        <div class="gen-prose">
          <h2>2027 predictions bingo is a social game</h2>
          <p>2027 predictions bingo is not a fortune machine and it is not a New Year resolution tracker. It is a way to ask the people who already know your tells: what do you think will actually happen to me next year?</p>
          <p>Friends submit short lines. You place the ones that belong on the public 5×5. In 2027 you mark what came true. The fun is the gap — the square everyone was sure about that never happened, and the square one quiet friend wrote that did.</p>
          <p>That loop is why this 2027 bingo card maker exists. An ideas list is a menu. Predictions bingo is dinner with people who will still be in the group chat in December.</p>
          <h2>How it differs from filling the card yourself</h2>
          <p>If you type all twenty-four squares, you are writing a vision board with bingo lines. That is fine; the generator is built for it. Predictions bingo starts emptier. You create the card, send the public link, and wait. The manage page is your kitchen counter. Approve, dismiss, move on.</p>
          <p>Do not treat pending text as public until you approve it. The public grid is the only version friends should screenshot. The private manage link can edit the card; keep it off story posts.</p>
          <p>There is no prize. There is no leaderboard of “who predicted you.” If you want a score, count bingo lines on 31 December 2027 and argue in the chat. That is the whole sport.</p>
          <p>Start with Create My 2027 Bingo, steal a few bingo card ideas if the grid feels too blank, and read how to play so nobody is surprised that FREE SPACE counts.</p>
        </div>
        <p class="home-cta"><a class="miss-btn" href="${href("/create")}">Make predictions with friends</a></p>
        <p class="miss-related"><a href="${href("/create")}">Create a 2027 bingo card</a><a href="${href("/ideas")}">2027 bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></p>
      </article>
    </div>`;
  }
  if (name === "about") {
    return `<div class="miss">
      <header class="miss-bar"><div class="miss-row">
        <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
        <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
      </div></header>
      <article class="gen-wrap">
        <h1>About 2027 Bingo</h1>
        <div class="gen-prose">
          <h2>Why 2027 Bingo exists</h2>
          <p>2027 Bingo is a small, free 2027 bingo card maker. You let friends predict your year on a 5×5 grid, you keep the manage link, and you see what comes true. It runs in the browser. It does not ask you to sign up.</p>
          <p>The site is for group chats that already share photos of whiteboards and paper cards. A link is easier to pass around than a file, and a dashed empty square is a clearer invitation than a blank note.</p>
          <p>It is not a social network. There is no feed of strangers’ cards, no follower graph, and no official ranking of who “won” 2027. Public links are public on purpose. Do not put secrets, addresses, or anyone’s private life on a square you are about to screenshot.</p>
          <p>The product is the grid plus two URLs. Everything else — ideas, templates, this about page — exists so a search for a 2027 bingo card maker lands on something you can actually use in one sitting.</p>
          <p>We do not sell accounts. We do not require email to play. Analytics count visits; they do not store the text of your predictions as marketing profiles. Hosting is on Cloudflare. The service can change. Cards created after this rebuild start empty; older visitor cards from the previous stack were not copied.</p>
          <p>The name is literal. It is a bingo card for 2027, not a generic “year bingo” template farm and not a quiz about how well your friends know you. Those are fine products; they are not this one. Squares here are predictions about a person, approved by that person, played as bingo when the calendar actually turns.</p>
          <p>If that bargain is fine, create a card. If you want the rules in order, read how to play. Privacy details live on the privacy page. Templates and ideas exist so you can start from a look or a sentence instead of a blank grid. None of them are required. You can also write twenty-four inside jokes that would make no sense on this about page, and that is still a valid card.</p>
        </div>
        <p class="home-cta"><a class="miss-btn" href="${href("/create")}">Create a card</a></p>
        <p class="miss-related"><a href="${href("/privacy")}">Privacy</a><a href="${href("/terms")}">Terms</a><a href="${href("/how-to-play")}">How to play</a></p>
      </article>
    </div>`;
  }
  if (name === "privacy" || name === "terms") {
    const privacy = name === "privacy";
    return `<div class="miss">
      <header class="miss-bar"><div class="miss-row">
        <a class="miss-brand" href="${href("/")}"><img src="/missing-icon.svg" width="32" height="32" alt="" />2027 Bingo</a>
        <nav class="miss-nav"><a href="${href("/create")}">Create a card</a><a href="${href("/ideas")}">Bingo card ideas</a><a href="${href("/how-to-play")}">How to play</a></nav>
      </div></header>
      <article class="gen-wrap legal-wrap">
        <h1>${privacy ? "Privacy" : "Terms"}</h1>
        <p class="legal-updated">Updated December 5, 2026</p>
        <div class="gen-prose">
          ${privacy
            ? `<p>2027 Bingo does not require an account. When you create a card we store the nickname, theme, title, and the predictions you and your friends type. Owner access uses a private manage link with a key in the URL hash. We cannot see that hash in ordinary server logs the way we see a query string, but anyone who has the full manage URL can edit the card.</p>
          <p>Public links show approved squares. Incoming predictions wait on the manage page until you approve them. Anyone with the public URL can view the approved grid. Anyone with the manage URL can change it.</p>
          <p>This site uses a browser cookie so the same device stays the same anonymous player. That cookie is how we cap how many cards and predictions one browser can create in a day. It is not an advertising profile.</p>
          <p>Page-view analytics run on this site so we can see which pages are used. Analytics events are not supposed to include prediction text, nicknames, or manage keys. Do not paste a manage URL into a public page if you want it to stay private.</p>
          <p>You can delete a card from the manage page. Reports of abuse are stored so obviously harmful cards can be hidden. Hosting is on Cloudflare. Network logs may include IP addresses for security and rate limits.</p>
          <p>If you sign into an optional member feature later, that account can carry player data across devices. You can skip that entirely and keep using the manage link. We do not collect email unless you later opt into a feature that needs it.</p>
          <p>This policy is for a small independent product. It is not legal advice. The terms page covers acceptable use.</p>`
            : `<p>2027 Bingo is a free entertainment website. You use it as-is, without a warranty that a card, link, or prediction will be stored forever. Hosting, spam limits, and the 2027 complete-square date can change.</p>
          <p>Do not submit illegal content, harassment, or sexual content involving minors. Do not try to scrape, spam, or break rate limits. We may hide or delete cards and predictions, including after other visitors report them.</p>
          <p>You are responsible for the private manage link. If you share it, the recipient can edit the card. If you lose it, we cannot reset it, because the product does not use accounts by default.</p>
          <p>Predictions are user-generated. They are not advice, medical claims, or a contract. Do not put passwords, official documents, or other people’s private data on a bingo square.</p>
          <p>The 2027 bingo card maker is offered as an independent project. Features may appear or disappear. If you need a copy of a card, screenshot it.</p>
          <p>See privacy for how nicknames, predictions, and analytics are stored.</p>`}
        </div>
      </article>
    </div>`;
  }
  return "";
}

function applyHead() {
  const name = state.route.name;
  if (name === "card" && state.pub) document.title = `Predict ${state.pub.nickname}'s 2027 – Fill Their Bingo Card!`;
  else if (name === "manage") document.title = "Manage your 2027 Bingo card";
  else if (name === "missing") document.title = "This 2027 bingo page is not here";
  else document.title = TITLES[name] || "2027 Bingo";
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.content = name === "home" ? HOME_DESC : document.title;
}

function siteFooter() {
  return `<footer class="site-footer"><div class="row"><p>Free 2027 bingo cards for friends. No account.</p><nav aria-label="Legal"><a href="${href("/about")}">About</a><a href="${href("/privacy")}">Privacy</a><a href="${href("/terms")}">Terms</a><a href="${href("/templates")}">Templates</a></nav></div></footer>`;
}

function render(options = {}) {
  const active = document.activeElement;
  const keep = options.keep && active?.dataset?.field ? { field: active.dataset.field, start: active.selectionStart, end: active.selectionEnd } : null;
  const bare = state.route.name === "missing" || (state.route.name === "card" && state.pubUi.missing);
  const editorial = ["home", "create", "ideas", "generator", "play", "templates", "predictions", "about", "privacy", "terms"].includes(state.route.name) || ((state.route.name === "card" || state.route.name === "manage") && !state.route.slug);
  let html = editorial ? page() : bare ? missingPage() : chrome(themeOf(state.route.name), page());
  if (editorial) {
    html = html.replace('<div class="miss">', '<div class="miss"><a class="skip" href="#main">Skip to content</a>');
    html = html.replace('<article class="gen-wrap', '<article id="main" class="gen-wrap');
    const end = html.lastIndexOf("</div>");
    if (end >= 0) html = html.slice(0, end) + siteFooter() + html.slice(end);
  }
  app.innerHTML = html;
  applyHead();
  if (!keep) return;
  const el = app.querySelector(`[data-field="${CSS.escape(keep.field)}"]`);
  if (!el) return;
  el.focus();
  try {
    el.setSelectionRange(keep.start, keep.end);
  } catch {}
}

function go(path) {
  history.pushState(null, "", path);
  onRoute();
}

async function onRoute() {
  state.route = parse(location.pathname);
  state.pub = null;
  state.pubUi = blankPub();
  state.man = null;
  state.manUi = blankMan();
  if (state.route.name === "card") await loadCard();
  if (state.route.name === "manage") await loadManage();
  render();
}

async function loadCard() {
  if (!state.route.slug) return;
  try {
    state.pub = await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}`);
  } catch {
    state.pubUi.missing = true;
  }
}

async function loadManage() {
  if (!state.route.slug) return;
  state.manUi.loading = true;
  const hash = location.hash.match(/(?:^|#|&)k=([^&]+)/);
  const fromHash = hash ? decodeURIComponent(hash[1]) : "";
  const stored = localStorage.getItem(`bingo:owner:${slug}`) || "";
  try {
    if (fromHash) {
      state.man = await api(`/api/bingo/cards/${encodeURIComponent(slug)}/session`, { method: "POST", body: { token: fromHash } });
      localStorage.setItem(`bingo:owner:${slug}`, fromHash);
      state.manToken = fromHash;
      history.replaceState(null, "", location.pathname);
    } else {
      try {
        state.man = await api(`/api/bingo/cards/${encodeURIComponent(slug)}/manage`);
        state.manToken = stored;
      } catch {
        if (!stored) throw new Error("private");
        state.man = await api(`/api/bingo/cards/${encodeURIComponent(slug)}/session`, { method: "POST", body: { token: stored } });
        state.manToken = stored;
      }
    }
    state.manUi.nick = state.man.nickname;
    state.manUi.gate = false;
  } catch (error) {
    state.manUi.gate = true;
    state.manUi.err = fromHash ? error.message : "";
  } finally {
    state.manUi.loading = false;
  }
}

function openHome(position) {
  state.homeDialog = { position, content: "", ideas: sampleIdeas(4), err: "" };
  render();
}

function openPredict(position) {
  state.pubUi.open = true;
  state.pubUi.pos = position;
  state.pubUi.content = "";
  state.pubUi.err = "";
  state.pubUi.ideas = sampleIdeas(4);
  render();
}

function openOwner(cell) {
  state.manUi.open = true;
  state.manUi.cell = cell;
  state.manUi.content = "";
  state.manUi.ideas = sampleIdeas(4);
  state.manUi.busy = false;
  render();
}

function genCells() {
  return shapeCells(
    openPositions()
      .filter((position) => state.gen.map[position])
      .map((position) => ({
        id: `g-${position}`,
        position,
        content: state.gen.map[position],
        contributorName: state.gen.nickname,
        isCompleted: false,
      })),
  );
}

async function poster(format) {
  const name = state.route.name;
  try {
    if (name === "generator") {
      await downloadPoster({
        slug: "custom",
        nickname: state.gen.nickname || "Me",
        title: state.gen.title,
        theme: state.gen.theme,
        cells: genCells(),
        format,
      });
    } else if (name === "card" && state.pub) {
      await downloadPoster({ slug: state.route.slug, nickname: state.pub.nickname, title: state.pub.title, theme: state.pub.theme, cells: state.pub.cells, format });
    } else if (name === "manage" && state.man) {
      await downloadPoster({ slug: state.route.slug, nickname: state.man.nickname, title: state.man.title, theme: state.man.theme, cells: state.man.cells, format });
    }
    toast("Image downloaded");
  } catch (error) {
    toast(error.message || "Could not export");
  }
}

async function copy(text, message) {
  await navigator.clipboard.writeText(text);
  toast(message);
}

app.addEventListener("click", async (event) => {
  const link = event.target.closest("a[href]");
  if (link && link.origin === location.origin && link.target !== "_blank") {
    event.preventDefault();
    go(link.pathname + link.search);
    return;
  }
  if (event.target.closest("[data-dismiss]") || (event.target.dataset.close && !event.target.closest("[data-dialog]"))) {
    state.homeDialog = null;
    state.pubUi.open = false;
    state.manUi.open = false;
    render();
    return;
  }
  const idea = event.target.closest("[data-idea]");
  if (idea) {
    const value = idea.dataset.idea;
    if (state.homeDialog) state.homeDialog.content = value;
    if (state.pubUi.open) state.pubUi.content = value;
    if (state.manUi.open) state.manUi.content = value;
    render();
    return;
  }
  const theme = event.target.closest("[data-theme]");
  if (theme) {
    const id = theme.dataset.theme;
    if (state.route.name === "create") state.create.theme = id;
    else if (state.route.name === "generator") state.gen.theme = id;
    else if (state.route.name === "manage" && state.man) {
      try {
        state.man = await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}`, {
          method: "PATCH",
          body: { theme: id, token: state.manToken },
        });
      } catch (error) {
        state.manUi.err = error.message;
      }
    }
    render();
    return;
  }
  const cellBtn = event.target.closest("[data-cell]");
  if (cellBtn && !cellBtn.disabled) {
    const position = Number(cellBtn.dataset.cell);
    if (state.route.name === "home") {
      const cell = state.homeCells.find((item) => item.position === position);
      if (cell && !cell.content) openHome(position);
    } else if (state.route.name === "generator") {
      const current = state.gen.map[position] || "";
      state.gen.edit = position;
      state.gen.draft = current;
      render();
    } else if (state.route.name === "card" && state.pub) {
      const cell = state.pub.cells.find((item) => item.position === position);
      if (cell && !cell.content) openPredict(position);
    } else if (state.route.name === "manage" && state.man) {
      const cell = state.man.cells.find((item) => item.position === position);
      if (cell?.content && cell.id && state.man.completionOpen) {
        try {
          state.man = await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}/predictions/${cell.id}`, {
            method: "POST",
            body: { action: cell.isCompleted ? "uncomplete" : "complete", token: state.manToken },
          });
          const wins = bingoLinePositions(cellsWithLines(state.man.cells, true));
          if (!cell.isCompleted && wins.length) toast("Bingo.");
          else render();
        } catch (error) {
          state.manUi.err = error.message;
          render();
        }
      } else openOwner(cell);
    }
    return;
  }
  const copyBtn = event.target.closest("[data-copy]");
  if (copyBtn) {
    await copy(copyBtn.dataset.copy, "Copied");
    return;
  }
  const posterBtn = event.target.closest("[data-poster]");
  if (posterBtn) {
    await poster(posterBtn.dataset.poster);
    return;
  }
  const mod = event.target.closest("[data-mod]");
  if (mod) {
    try {
      state.man = await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}/predictions/${mod.dataset.id}`, {
        method: "POST",
        body: { action: mod.dataset.mod, token: state.manToken },
      });
      render();
    } catch (error) {
      state.manUi.err = error.message;
      render();
    }
    return;
  }
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  if (action === "create") return createCard();
  if (action === "save-square") {
    state.gen.map = { ...state.gen.map, [state.gen.edit]: state.gen.draft.trim() };
    state.gen.edit = null;
    render();
    return;
  }
  if (action === "random") {
    const picks = sampleIdeas(24, Object.values(state.gen.map));
    const next = {};
    openPositions().forEach((position, index) => {
      next[position] = picks[index] || "";
    });
    state.gen.map = next;
    state.gen.edit = null;
    render();
    return;
  }
  if (action === "convert") return convertCard();
  if (action === "predict") {
    const empty = state.pub?.cells.find((cell) => !cell.content && !cell.isFree);
    openPredict(empty ? empty.position : null);
    return;
  }
  if (action === "copy-link") {
    await copy(shareText(cardUrl(state.route.slug)), "Invite copied");
    return;
  }
  if (action === "native-share") {
    const url = cardUrl(state.route.slug);
    const text = shareText(url);
    const nickname = state.pub?.nickname || state.man?.nickname || "";
    if (navigator.share) {
      try {
        await navigator.share({ title: `${nickname}'s 2027 Bingo`, text, url });
      } catch {}
    } else await copy(text, "Invite copied");
    return;
  }
  if (action === "toggle-poster") {
    if (state.route.name === "manage") return poster("post");
    state.pubUi.poster = !state.pubUi.poster;
    render();
    return;
  }
  if (action === "report-toggle") {
    state.pubUi.report = !state.pubUi.report;
    render();
    return;
  }
  if (action === "unlock") return unlock();
  if (action === "copy-private") {
    if (!state.manToken) return toast("Unlock the card again to copy its key.");
    const link = `${location.origin}/manage/${state.route.slug}#k=${encodeURIComponent(state.manToken)}`;
    await copy(link, "Private link copied. Store it somewhere safe.");
    return;
  }
  if (action === "save-card") {
    try {
      state.man = await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}`, {
        method: "PATCH",
        body: { nickname: state.manUi.nick, token: state.manToken },
      });
      state.manUi.nick = state.man.nickname;
      toast("Saved");
    } catch (error) {
      state.manUi.err = error.message;
      render();
    }
    return;
  }
  if (action === "delete-card") {
    if (!confirm("Delete this card and its predictions?")) return;
    await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}`, { method: "DELETE" });
    localStorage.removeItem(`bingo:owner:${state.route.slug}`);
    go(href("/"));
  }
});

app.addEventListener("input", (event) => {
  const field = event.target.dataset.field;
  if (!field) return;
  const value = event.target.value;
  if (field === "nickname") state.create.nickname = value;
  else if (field === "title") state.gen.title = value;
  else if (field === "genName") state.gen.nickname = value;
  else if (field === "draft") state.gen.draft = value;
  else if (field === "ideasQ") state.ideasQ = value;
  else if (field === "predict") {
    if (state.homeDialog) state.homeDialog.content = value;
    if (state.pubUi.open) state.pubUi.content = value;
    if (state.manUi.open) state.manUi.content = value;
  } else if (field === "who") state.pubUi.name = value;
  else if (field === "reason") state.pubUi.reason = value;
  else if (field === "key") state.manUi.key = value;
  else if (field === "nick") state.manUi.nick = value;
  if (field === "ideasQ") render({ keep: true });
  if (field === "predict") {
    const button = event.target.closest("form")?.querySelector("button[type=submit]");
    if (button) button.disabled = value.trim().length < 2;
  }
});

app.addEventListener("submit", async (event) => {
  const form = event.target;
  if (form.dataset.dialog) {
    event.preventDefault();
    if (state.homeDialog) {
      const content = state.homeDialog.content.trim();
      if (content.length < 2) return;
      const position = state.homeDialog.position;
      state.homeCells = state.homeCells.map((cell) =>
        cell.position === position ? { ...cell, content, tone: toneOf(position, content), glyph: glyphOf(position, content) } : cell,
      );
      state.homeDialog = null;
      render();
      return;
    }
    if (state.pubUi.open && state.pub) {
      try {
        await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}/predictions`, {
          method: "POST",
          body: { content: state.pubUi.content, contributorName: state.pubUi.name, position: state.pubUi.pos },
        });
        state.pubUi.open = false;
        state.pubUi.thanks = true;
        render();
      } catch (error) {
        state.pubUi.err = error.message;
        render();
      }
      return;
    }
    if (state.manUi.open && state.manUi.cell) {
      const cell = state.manUi.cell;
      state.manUi.busy = true;
      render({ keep: true });
      try {
        if (cell.content && cell.id) {
          await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}/predictions/${cell.id}`, {
            method: "POST",
            body: { action: "unplace", token: state.manToken },
          });
        }
        state.man = await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}/predictions`, {
          method: "POST",
          body: { asOwner: true, position: cell.position, content: state.manUi.content, token: state.manToken },
        });
        state.manUi.open = false;
        render();
      } catch (error) {
        state.manUi.err = error.message;
        state.manUi.busy = false;
        render();
      }
    }
    return;
  }
  if (form.dataset.report) {
    event.preventDefault();
    try {
      await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}/report`, {
        method: "POST",
        body: { reason: state.pubUi.reason },
      });
      state.pubUi.report = false;
      state.pubUi.reason = "";
      toast("Report sent");
    } catch (error) {
      toast(error.message);
    }
  }
});

async function createCard() {
  state.create.busy = true;
  state.create.error = "";
  render();
  const query = params();
  try {
    const created = await api("/api/bingo/cards", {
      method: "POST",
      body: {
        nickname: state.create.nickname,
        theme: state.create.theme,
        mode: "friends",
        referrerCardId: query.get("from") || "",
        source: query.get("utm_source") || "",
        medium: query.get("utm_medium") || "",
        campaign: query.get("utm_campaign") || "",
      },
    });
    localStorage.setItem(`bingo:owner:${created.slug}`, created.ownerToken);
    location.assign(created.recoveryPath);
  } catch (error) {
    state.create.error = error.message;
    state.create.busy = false;
    render();
  }
}

async function convertCard() {
  state.gen.busy = true;
  state.gen.error = "";
  render();
  try {
    const created = await api("/api/bingo/cards", {
      method: "POST",
      body: {
        nickname: state.gen.nickname,
        title: state.gen.title,
        theme: state.gen.theme,
        mode: "friends",
        cells: openPositions()
          .filter((position) => state.gen.map[position])
          .map((position) => ({ position, content: state.gen.map[position] })),
      },
    });
    localStorage.setItem(`bingo:owner:${created.slug}`, created.ownerToken);
    location.assign(created.recoveryPath);
  } catch (error) {
    state.gen.error = error.message;
    state.gen.busy = false;
    render();
  }
}

async function unlock() {
  try {
    state.man = await api(`/api/bingo/cards/${encodeURIComponent(state.route.slug)}/session`, {
      method: "POST",
      body: { token: state.manUi.key },
    });
    state.manToken = state.manUi.key;
    localStorage.setItem(`bingo:owner:${state.route.slug}`, state.manToken);
    state.manUi.gate = false;
    state.manUi.nick = state.man.nickname;
    state.manUi.err = "";
    render();
  } catch (error) {
    state.manUi.err = error.message;
    render();
  }
}

window.addEventListener("popstate", onRoute);

const catalog = await fetch("/ideas.json").then((res) => res.json());
state.ideas = catalog.items;
state.categories = catalog.categories;
await onRoute();
