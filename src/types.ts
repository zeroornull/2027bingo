export type { Cell, ThemeId } from "./lib/bingo-core";
import type { Cell } from "./lib/bingo-core";

export type PublicCard = {
  nickname: string;
  title: string;
  theme: string;
  cells: Cell[];
  filled: number;
  empty: number;
};

export type Incoming = {
  id: string;
  content: string;
  contributorName: string;
  moderationStatus: string;
};

export type ManageCard = PublicCard & {
  completionOpen: boolean;
  recoveryHint: string;
  incoming: Incoming[];
};

export type PubUi = {
  open: boolean;
  pos: number | null;
  content: string;
  name: string;
  ideas: string[];
  err: string;
  thanks: boolean;
  report: boolean;
  reason: string;
  poster: boolean;
  missing: boolean;
};

export type ManUi = {
  gate: boolean;
  key: string;
  nick: string;
  open: boolean;
  cell: Cell | null;
  content: string;
  ideas: string[];
  err: string;
  busy: boolean;
  loading: boolean;
};

export type Idea = { category: string; text: string };

export function blankPub(): PubUi {
  return {
    open: false,
    pos: null,
    content: "",
    name: "",
    ideas: [],
    err: "",
    thanks: false,
    report: false,
    reason: "",
    poster: false,
    missing: false,
  };
}

export function blankMan(): ManUi {
  return {
    gate: false,
    key: "",
    nick: "",
    open: false,
    cell: null,
    content: "",
    ideas: [],
    err: "",
    busy: false,
    loading: false,
  };
}
