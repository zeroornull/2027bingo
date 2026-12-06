"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "./api";
import { cellsWithLines } from "./board";
import { LocaleProvider } from "./locale";
import {
  bingoLinePositions,
  openPositions,
  SAMPLE,
  shapeCells,
  shareText,
  type Cell,
  type ThemeId,
} from "./lib/bingo-core";
import { downloadPoster } from "./poster";
import { AboutPage } from "./views/AboutPage";
import { CardPage } from "./views/CardPage";
import { CreatePage } from "./views/CreatePage";
import { EmptyCardPage } from "./views/EmptyCardPage";
import { EmptyManagePage } from "./views/EmptyManagePage";
import { GeneratorPage } from "./views/GeneratorPage";
import { IdeasPage } from "./views/IdeasPage";
import { LegalPage } from "./views/LegalPage";
import { ManageGate, ManagePage } from "./views/ManagePage";
import { MissingPage } from "./views/MissingPage";
import { PlayPage } from "./views/PlayPage";
import { PredictionsPage } from "./views/PredictionsPage";
import { TemplatesPage } from "./views/TemplatesPage";
import { HomePage } from "./views/HomePage";
import { Chrome } from "./shell/Chrome";
import { blankMan, blankPub, type Idea, type ManageCard, type ManUi, type PublicCard, type PubUi } from "./types";

const TITLES: Record<string, string> = {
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

type RouteName =
  | "home"
  | "create"
  | "ideas"
  | "generator"
  | "play"
  | "templates"
  | "predictions"
  | "about"
  | "privacy"
  | "terms"
  | "card"
  | "manage"
  | "missing";

type Route = { name: RouteName; slug: string; locale: string };

type State = {
  route: Route;
  toast: string;
  ideas: Idea[];
  categories: string[];
  ideasQ: string;
  homeCells: Cell[];
  create: { nickname: string; theme: ThemeId; error: string; busy: boolean };
  gen: {
    title: string;
    nickname: string;
    theme: ThemeId;
    map: Record<number, string>;
    edit: number | null;
    draft: string;
    error: string;
    busy: boolean;
  };
  pub: PublicCard | null;
  pubUi: PubUi;
  man: ManageCard | null;
  manToken: string;
  manUi: ManUi;
};

function parse(pathname: string): Route {
  let path = pathname || "/";
  let locale = "";
  if (path === "/zh" || path.startsWith("/zh/")) {
    locale = "zh";
    path = path.slice(3) || "/";
  }
  const parts = path.split("/").filter(Boolean);
  const queryId = new URLSearchParams(location.search).get("r") || "";
  const slug = parts[1] ? decodeURIComponent(parts[1]) : queryId;
  const name: RouteName =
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

function initialMap() {
  const map: Record<number, string> = {};
  for (const cell of SAMPLE) map[cell.position] = cell.content;
  return map;
}

function initialState(): State {
  return {
    route: parse(location.pathname),
    toast: "",
    ideas: [],
    categories: [],
    ideasQ: "",
    homeCells: shapeCells(SAMPLE.map((cell, index) => ({ ...cell, id: `sample-${index}`, contributorName: "friends", isCompleted: false }))),
    create: { nickname: "", theme: "cozy", error: "", busy: false },
    gen: {
      title: "My 2027 Bingo",
      nickname: "Me",
      theme: "cozy",
      map: initialMap(),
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
}

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : "Request failed";
}

export function App() {
  const [state, setState] = useState(initialState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const toastTimer = useRef(0);
  const routeSeq = useRef(0);
  const submitGuard = useRef(false);

  function commit(recipe: (current: State) => State) {
    setState((prev) => {
      const next = recipe(prev);
      stateRef.current = next;
      return next;
    });
  }

  function toast(message: string) {
    commit((current) => ({ ...current, toast: message }));
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      commit((current) => ({ ...current, toast: "" }));
    }, 2200);
  }

  function sampleIdeas(count: number, exclude: string[] = []) {
    const skip = new Set(exclude.map((item) => item.trim().toLowerCase()));
    const pool = stateRef.current.ideas.map((item) => item.text).filter((text) => !skip.has(text.toLowerCase()));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, Math.max(0, count));
  }

  function cardUrl(slug: string) {
    return `${location.origin}/b/${slug}`;
  }

  function genCells() {
    const gen = stateRef.current.gen;
    return shapeCells(
      openPositions()
        .filter((position) => gen.map[position])
        .map((position) => ({
          id: `g-${position}`,
          position,
          content: gen.map[position],
          contributorName: gen.nickname,
          isCompleted: false,
        })),
    );
  }

  async function poster(format: string) {
    const current = stateRef.current;
    try {
      if (current.route.name === "generator") {
        await downloadPoster({
          slug: "custom",
          nickname: current.gen.nickname || "Me",
          title: current.gen.title,
          theme: current.gen.theme,
          cells: genCells(),
          format,
        });
      } else if (current.route.name === "card" && current.pub) {
        await downloadPoster({
          slug: current.route.slug,
          nickname: current.pub.nickname,
          title: current.pub.title,
          theme: current.pub.theme,
          cells: current.pub.cells,
          format,
        });
      } else if (current.route.name === "manage" && current.man) {
        await downloadPoster({
          slug: current.route.slug,
          nickname: current.man.nickname,
          title: current.man.title,
          theme: current.man.theme,
          cells: current.man.cells,
          format,
        });
      }
      toast("Image downloaded");
    } catch (error) {
      toast(messageOf(error) || "Could not export");
    }
  }

  async function copy(text: string, message: string) {
    await navigator.clipboard.writeText(text);
    toast(message);
  }

  function openPredict(position: number | null) {
    commit((current) => ({
      ...current,
      pubUi: { ...current.pubUi, open: true, pos: position, content: "", err: "", ideas: sampleIdeas(4) },
    }));
  }

  function openOwner(cell: Cell) {
    commit((current) => ({
      ...current,
      manUi: { ...current.manUi, open: true, cell, content: "", ideas: sampleIdeas(4), busy: false },
    }));
  }

  async function createCard() {
    commit((current) => ({ ...current, create: { ...current.create, busy: true, error: "" } }));
    const query = new URLSearchParams(location.search);
    try {
      const created = await api<{ slug: string; ownerToken: string; recoveryPath: string }>("/api/bingo/cards", {
        method: "POST",
        body: {
          nickname: stateRef.current.create.nickname,
          theme: stateRef.current.create.theme,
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
      commit((current) => ({ ...current, create: { ...current.create, error: messageOf(error), busy: false } }));
    }
  }

  async function convertCard() {
    commit((current) => ({ ...current, gen: { ...current.gen, busy: true, error: "" } }));
    const gen = stateRef.current.gen;
    try {
      const created = await api<{ slug: string; ownerToken: string; recoveryPath: string }>("/api/bingo/cards", {
        method: "POST",
        body: {
          nickname: gen.nickname,
          title: gen.title,
          theme: gen.theme,
          mode: "friends",
          cells: openPositions()
            .filter((position) => gen.map[position])
            .map((position) => ({ position, content: gen.map[position] })),
        },
      });
      localStorage.setItem(`bingo:owner:${created.slug}`, created.ownerToken);
      location.assign(created.recoveryPath);
    } catch (error) {
      commit((current) => ({ ...current, gen: { ...current.gen, error: messageOf(error), busy: false } }));
    }
  }

  async function unlock() {
    const current = stateRef.current;
    try {
      const man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}/session`, {
        method: "POST",
        body: { token: current.manUi.key },
      });
      const token = stateRef.current.manUi.key;
      localStorage.setItem(`bingo:owner:${current.route.slug}`, token);
      commit((latest) => ({
        ...latest,
        man,
        manToken: token,
        manUi: { ...latest.manUi, gate: false, nick: man.nickname, err: "" },
      }));
    } catch (error) {
      commit((latest) => ({ ...latest, manUi: { ...latest.manUi, err: messageOf(error) } }));
    }
  }

  async function loadManage(slug: string, seq: number) {
    const hash = location.hash.match(/(?:^|#|&)k=([^&]+)/);
    const fromHash = hash ? decodeURIComponent(hash[1]) : "";
    const stored = localStorage.getItem(`bingo:owner:${slug}`) || "";
    try {
      let man: ManageCard;
      let token = stored;
      if (fromHash) {
        man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(slug)}/session`, { method: "POST", body: { token: fromHash } });
        localStorage.setItem(`bingo:owner:${slug}`, fromHash);
        token = fromHash;
        history.replaceState(null, "", location.pathname);
      } else {
        try {
          man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(slug)}/manage`);
          token = stored;
        } catch {
          if (!stored) throw new Error("private");
          man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(slug)}/session`, { method: "POST", body: { token: stored } });
          token = stored;
        }
      }
      if (seq !== routeSeq.current) return;
      commit((current) => ({
        ...current,
        man,
        manToken: token,
        manUi: { ...current.manUi, nick: man.nickname, gate: false, loading: false },
      }));
    } catch (error) {
      if (seq !== routeSeq.current) return;
      commit((current) => ({
        ...current,
        manUi: { ...current.manUi, gate: true, err: fromHash ? messageOf(error) : "", loading: false },
      }));
    }
  }

  async function loadRoute() {
    const seq = ++routeSeq.current;
    const route = parse(location.pathname);
    commit((current) => ({
      ...current,
      route,
      pub: null,
      pubUi: blankPub(),
      man: null,
      manUi: { ...blankMan(), loading: route.name === "manage" && !!route.slug },
    }));
    if (route.name === "card" && route.slug) {
      try {
        const pub = await api<PublicCard>(`/api/bingo/cards/${encodeURIComponent(route.slug)}`);
        if (seq !== routeSeq.current) return;
        commit((current) => ({ ...current, pub }));
      } catch {
        if (seq !== routeSeq.current) return;
        commit((current) => ({ ...current, pubUi: { ...current.pubUi, missing: true } }));
      }
    }
    if (route.name === "manage" && route.slug) await loadManage(route.slug, seq);
  }

  function go(path: string) {
    history.pushState(null, "", path);
    void loadRoute();
  }

  async function handleSubmit(event: Event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.dataset.dialog) {
      event.preventDefault();
      if (submitGuard.current) return;
      submitGuard.current = true;
      try {
        const current = stateRef.current;
        if (current.pubUi.open && current.pub) {
          try {
            await api(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}/predictions`, {
              method: "POST",
              body: { content: current.pubUi.content, contributorName: current.pubUi.name, position: current.pubUi.pos },
            });
            commit((latest) => ({ ...latest, pubUi: { ...latest.pubUi, open: false, thanks: true } }));
          } catch (error) {
            commit((latest) => ({ ...latest, pubUi: { ...latest.pubUi, err: messageOf(error) } }));
          }
          return;
        }
        if (current.manUi.open && current.manUi.cell) {
          const cell = current.manUi.cell;
          commit((latest) => ({ ...latest, manUi: { ...latest.manUi, busy: true } }));
          try {
            if (cell.content && cell.id) {
              await api(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}/predictions/${cell.id}`, {
                method: "POST",
                body: { action: "unplace", token: current.manToken },
              });
            }
            const man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}/predictions`, {
              method: "POST",
              body: { asOwner: true, position: cell.position, content: stateRef.current.manUi.content, token: current.manToken },
            });
            commit((latest) => ({ ...latest, man, manUi: { ...latest.manUi, open: false, busy: false } }));
          } catch (error) {
            commit((latest) => ({ ...latest, manUi: { ...latest.manUi, err: messageOf(error), busy: false } }));
          }
        }
      } finally {
        submitGuard.current = false;
      }
      return;
    }
    if (form.dataset.report) {
      event.preventDefault();
      if (submitGuard.current) return;
      submitGuard.current = true;
      try {
        const current = stateRef.current;
        await api(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}/report`, {
          method: "POST",
          body: { reason: current.pubUi.reason },
        });
        commit((latest) => ({ ...latest, pubUi: { ...latest.pubUi, report: false, reason: "" } }));
        toast("Report sent");
      } catch (error) {
        toast(messageOf(error));
      } finally {
        submitGuard.current = false;
      }
    }
  }

  useEffect(() => {
    const app = document.querySelector("#app");
    if (!app) return;
    const onClick = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (link instanceof HTMLAnchorElement && link.origin === location.origin && link.target !== "_blank") {
        event.preventDefault();
        go(link.pathname + link.search);
        return;
      }
      if (target.closest("[data-dismiss]") || (target instanceof HTMLElement && target.dataset.close && !target.closest("[data-dialog]"))) {
        commit((current) => ({
          ...current,
          pubUi: { ...current.pubUi, open: false },
          manUi: { ...current.manUi, open: false },
        }));
        return;
      }
      const idea = target.closest("[data-idea]");
      if (idea instanceof HTMLElement && idea.dataset.idea != null) {
        const value = idea.dataset.idea;
        commit((current) => ({
          ...current,
          pubUi: current.pubUi.open ? { ...current.pubUi, content: value } : current.pubUi,
          manUi: current.manUi.open ? { ...current.manUi, content: value } : current.manUi,
        }));
        return;
      }
      const theme = target.closest("[data-theme]");
      if (theme instanceof HTMLElement && theme.dataset.theme) {
        const id = theme.dataset.theme as ThemeId;
        const current = stateRef.current;
        if (current.route.name === "manage" && current.man) {
          void (async () => {
            try {
              const man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}`, {
                method: "PATCH",
                body: { theme: id, token: current.manToken },
              });
              commit((latest) => ({ ...latest, man }));
            } catch (error) {
              commit((latest) => ({ ...latest, manUi: { ...latest.manUi, err: messageOf(error) } }));
            }
          })();
        }
        return;
      }
      const cellBtn = target.closest("[data-cell]");
      if (cellBtn instanceof HTMLButtonElement && !cellBtn.disabled) {
        const position = Number(cellBtn.dataset.cell);
        const current = stateRef.current;
        if (current.route.name === "generator") {
          commit((latest) => ({
            ...latest,
            gen: { ...latest.gen, edit: position, draft: latest.gen.map[position] || "" },
          }));
        } else if (current.route.name === "card" && current.pub) {
          const cell = current.pub.cells.find((item) => item.position === position);
          if (cell && !cell.content) openPredict(position);
        } else if (current.route.name === "manage" && current.man) {
          const cell = current.man.cells.find((item) => item.position === position);
          if (cell?.content && cell.id && current.man.completionOpen) {
            void (async () => {
              try {
                const man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}/predictions/${cell.id}`, {
                  method: "POST",
                  body: { action: cell.isCompleted ? "uncomplete" : "complete", token: current.manToken },
                });
                const wins = bingoLinePositions(man.cells);
                commit((latest) => ({ ...latest, man }));
                if (!cell.isCompleted && wins.length) toast("Bingo.");
              } catch (error) {
                commit((latest) => ({ ...latest, manUi: { ...latest.manUi, err: messageOf(error) } }));
              }
            })();
          } else if (cell) openOwner(cell);
        }
        return;
      }
      const copyBtn = target.closest("[data-copy]");
      if (copyBtn instanceof HTMLElement && copyBtn.dataset.copy != null) {
        void copy(copyBtn.dataset.copy, "Copied");
        return;
      }
      const posterBtn = target.closest("[data-poster]");
      if (posterBtn instanceof HTMLElement && posterBtn.dataset.poster) {
        void poster(posterBtn.dataset.poster);
        return;
      }
      const mod = target.closest("[data-mod]");
      if (mod instanceof HTMLElement && mod.dataset.mod && mod.dataset.id) {
        const current = stateRef.current;
        void (async () => {
          try {
            const man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}/predictions/${mod.dataset.id}`, {
              method: "POST",
              body: { action: mod.dataset.mod, token: current.manToken },
            });
            commit((latest) => ({ ...latest, man }));
          } catch (error) {
            commit((latest) => ({ ...latest, manUi: { ...latest.manUi, err: messageOf(error) } }));
          }
        })();
        return;
      }
      const action = target.closest("[data-action]")?.getAttribute("data-action");
      if (!action) return;
      if (action === "create") {
        void createCard();
        return;
      }
      if (action === "save-square") {
        commit((current) => {
          if (current.gen.edit == null) return current;
          return {
            ...current,
            gen: {
              ...current.gen,
              map: { ...current.gen.map, [current.gen.edit]: current.gen.draft.trim() },
              edit: null,
            },
          };
        });
        return;
      }
      if (action === "convert") {
        void convertCard();
        return;
      }
      if (action === "predict") {
        const empty = stateRef.current.pub?.cells.find((cell) => !cell.content && !cell.isFree);
        openPredict(empty ? empty.position : null);
        return;
      }
      if (action === "copy-link") {
        void copy(shareText(cardUrl(stateRef.current.route.slug)), "Invite copied");
        return;
      }
      if (action === "native-share") {
        const current = stateRef.current;
        const url = cardUrl(current.route.slug);
        const text = shareText(url);
        const nickname = current.pub?.nickname || current.man?.nickname || "";
        if (navigator.share) {
          void navigator.share({ title: `${nickname}'s 2027 Bingo`, text, url }).catch(() => {});
        } else void copy(text, "Invite copied");
        return;
      }
      if (action === "toggle-poster") {
        if (stateRef.current.route.name === "manage") {
          void poster("post");
          return;
        }
        commit((current) => ({ ...current, pubUi: { ...current.pubUi, poster: !current.pubUi.poster } }));
        return;
      }
      if (action === "report-toggle") {
        commit((current) => ({ ...current, pubUi: { ...current.pubUi, report: !current.pubUi.report } }));
        return;
      }
      if (action === "unlock") {
        void unlock();
        return;
      }
      if (action === "copy-private") {
        const current = stateRef.current;
        if (!current.manToken) {
          toast("Unlock the card again to copy its key.");
          return;
        }
        const link = `${location.origin}/manage/${current.route.slug}#k=${encodeURIComponent(current.manToken)}`;
        void copy(link, "Private link copied. Store it somewhere safe.");
        return;
      }
      if (action === "save-card") {
        const current = stateRef.current;
        void (async () => {
          try {
            const man = await api<ManageCard>(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}`, {
              method: "PATCH",
              body: { nickname: current.manUi.nick, token: current.manToken },
            });
            commit((latest) => ({ ...latest, man, manUi: { ...latest.manUi, nick: man.nickname } }));
            toast("Saved");
          } catch (error) {
            commit((latest) => ({ ...latest, manUi: { ...latest.manUi, err: messageOf(error) } }));
          }
        })();
        return;
      }
      if (action === "delete-card") {
        if (!confirm("Delete this card and its predictions?")) return;
        const current = stateRef.current;
        void (async () => {
          await api(`/api/bingo/cards/${encodeURIComponent(current.route.slug)}`, { method: "DELETE" });
          localStorage.removeItem(`bingo:owner:${current.route.slug}`);
          const prefix = current.route.locale === "zh" ? "/zh" : "";
          go(`${prefix}/`);
        })();
      }
    };
    const onSubmit = (event: Event) => {
      void handleSubmit(event);
    };
    app.addEventListener("click", onClick);
    app.addEventListener("submit", onSubmit);
    const onPop = () => {
      void loadRoute();
    };
    window.addEventListener("popstate", onPop);
    void fetch("/ideas.json")
      .then((res) => res.json())
      .then((catalog: { items: Idea[]; categories: string[] }) => {
        commit((current) => ({ ...current, ideas: catalog.items, categories: catalog.categories }));
      });
    void loadRoute();
    return () => {
      app.removeEventListener("click", onClick);
      app.removeEventListener("submit", onSubmit);
      window.removeEventListener("popstate", onPop);
      window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    const name = state.route.name;
    if (name === "card" && state.pub) document.title = `Predict ${state.pub.nickname}'s 2027 – Fill Their Bingo Card!`;
    else if (name === "manage") document.title = "Manage your 2027 Bingo card";
    else if (name === "missing") document.title = "This 2027 bingo page is not here";
    else document.title = TITLES[name] || "2027 Bingo";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", name === "home" ? HOME_DESC : document.title);
  }, [state.route.name, state.pub]);

  const { route } = state;
  const onDialogSubmit = (event: FormEvent<HTMLFormElement>) => {
    void handleSubmit(event.nativeEvent);
  };
  let page;
  if (route.name === "home") page = <HomePage cells={state.homeCells} />;
  else if (route.name === "create") {
    page = (
      <CreatePage
        nickname={state.create.nickname}
        theme={state.create.theme}
        error={state.create.error}
        busy={state.create.busy}
        onNickname={(nickname) => commit((current) => ({ ...current, create: { ...current.create, nickname } }))}
        onTheme={(theme) => commit((current) => ({ ...current, create: { ...current.create, theme } }))}
      />
    );
  } else if (route.name === "ideas") {
    page = (
      <IdeasPage
        ideas={state.ideas}
        categories={state.categories}
        query={state.ideasQ}
        onQuery={(ideasQ) => commit((current) => ({ ...current, ideasQ }))}
      />
    );
  } else if (route.name === "generator") {
    page = (
      <GeneratorPage
        title={state.gen.title}
        nickname={state.gen.nickname}
        theme={state.gen.theme}
        map={state.gen.map}
        edit={state.gen.edit}
        draft={state.gen.draft}
        error={state.gen.error}
        busy={state.gen.busy}
        onTitle={(title) => commit((current) => ({ ...current, gen: { ...current.gen, title } }))}
        onNickname={(nickname) => commit((current) => ({ ...current, gen: { ...current.gen, nickname } }))}
        onDraft={(draft) => commit((current) => ({ ...current, gen: { ...current.gen, draft } }))}
        onTheme={(theme) => commit((current) => ({ ...current, gen: { ...current.gen, theme } }))}
      />
    );
  } else if (route.name === "templates") page = <TemplatesPage />;
  else if (route.name === "play") page = <PlayPage />;
  else if (route.name === "predictions") page = <PredictionsPage />;
  else if (route.name === "about") page = <AboutPage />;
  else if (route.name === "privacy" || route.name === "terms") page = <LegalPage kind={route.name} />;
  else if (route.name === "missing") page = <MissingPage />;
  else if (route.name === "card" && !route.slug) page = <EmptyCardPage />;
  else if (route.name === "manage" && !route.slug) page = <EmptyManagePage />;
  else if (route.name === "card" && state.pubUi.missing) page = <MissingPage />;
  else if (route.name === "card" && !state.pub) {
    page = (
      <Chrome theme="cozy" toast={state.toast}>
        <p className="loading">Loading card…</p>
      </Chrome>
    );
  } else if (route.name === "card" && state.pub) {
    page = (
      <Chrome theme={state.pub.theme} toast={state.toast}>
        <CardPage
          slug={route.slug}
          card={state.pub}
          cells={cellsWithLines(state.pub.cells, true)}
          ui={state.pubUi}
          onContent={(content) => commit((current) => ({ ...current, pubUi: { ...current.pubUi, content } }))}
          onName={(name) => commit((current) => ({ ...current, pubUi: { ...current.pubUi, name } }))}
          onReason={(reason) => commit((current) => ({ ...current, pubUi: { ...current.pubUi, reason } }))}
          onSubmit={onDialogSubmit}
        />
      </Chrome>
    );
  } else if (route.name === "manage" && state.manUi.loading) {
    page = (
      <Chrome theme={state.man?.theme || "cozy"} toast={state.toast}>
        <p className="loading">Loading your card…</p>
      </Chrome>
    );
  } else if (route.name === "manage" && (state.manUi.gate || !state.man)) {
    page = (
      <Chrome theme={state.man?.theme || "cozy"} toast={state.toast}>
        <ManageGate ui={state.manUi} onKey={(key) => commit((current) => ({ ...current, manUi: { ...current.manUi, key } }))} />
      </Chrome>
    );
  } else if (route.name === "manage" && state.man) {
    const card = state.man;
    page = (
      <Chrome theme={card.theme} toast={state.toast}>
        <ManagePage
          slug={route.slug}
          card={card}
          cells={cellsWithLines(card.cells, card.completionOpen)}
          ui={state.manUi}
          onNick={(nick) => commit((current) => ({ ...current, manUi: { ...current.manUi, nick } }))}
          onContent={(content) => commit((current) => ({ ...current, manUi: { ...current.manUi, content } }))}
          onSubmit={onDialogSubmit}
        />
      </Chrome>
    );
  }

  return <LocaleProvider locale={route.locale}>{page}</LocaleProvider>;
}
