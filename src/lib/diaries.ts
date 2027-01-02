import type { Kind } from "./db";
import type { Person } from "./people-db";

/** Rules of the diaries, without database access. */
export const DIARY_STATUS = {
  andamento: "Em andamento",
  concluido: "Concluído",
  pausado: "Pausado",
  abandonado: "Abandonado",
} as const;
export type DiaryStatus = keyof typeof DIARY_STATUS;
export const DIARY_STATUS_IDS = Object.keys(DIARY_STATUS) as [DiaryStatus, ...DiaryStatus[]];

export const MAX_IMAGES = 6;
export const MAX_CHAPTERS = 300;

export type DiaryTitle = { id: string; name: string; kind: string; year: number; hue: number };

/** What the person writes about the whole experience. */
export type DiaryValues = {
  name: string;
  subtitle: string;
  status: DiaryStatus;
  is_public: boolean;
  started_on: string | null;
  finished_on: string | null;
  hours: number | null;
  percent: number | null;
  runs: number | null;
  difficulty: string;
  favorite_character: string;
  notes: string;
};
export type DiaryCard = Pick<DiaryValues, "name" | "subtitle" | "status" | "is_public"> & {
  id: string;
  user_id: string;
  title: DiaryTitle;
  owner: Person;
  chapters: number;
  updated_at: string;
  /** Chapters published since you last opened it, in the diaries you follow. */
  fresh: number;
};
export type Shot = { path: string; url: string };
export type Chapter = {
  id: string;
  name: string;
  body: string;
  happened_on: string | null;
  created_at: string;
  images: Shot[];
  /** The chapter's card in the feed, where people like and comment it. */
  activity: { id: string; likes: number; comments: number } | null;
};
export type Diary = DiaryValues & {
  id: string;
  user_id: string;
  title: DiaryTitle;
  owner: Person;
  chapters: Chapter[];
  followers: number;
  following: boolean;
};

export const EMPTY_DIARY: DiaryValues = {
  name: "",
  subtitle: "",
  status: "andamento",
  is_public: false,
  started_on: null,
  finished_on: null,
  hours: null,
  percent: null,
  runs: null,
  difficulty: "",
  favorite_character: "",
  notes: "",
};

type Fact =
  "started_on" | "finished_on" | "hours" | "percent" | "runs" | "difficulty" | "favorite_character";
const COMMON = {
  started_on: "Data de início",
  finished_on: "Data de conclusão",
  favorite_character: "Personagem favorito",
};
/** Each kind of title has its own facts, in the order they are shown. */
const FACTS: Record<Kind, [Fact, string][]> = {
  jogo: [
    ["started_on", COMMON.started_on],
    ["finished_on", COMMON.finished_on],
    ["hours", "Horas jogadas"],
    ["percent", "Porcentagem concluída"],
    ["runs", "Número de campanhas"],
    ["difficulty", "Dificuldade"],
    ["favorite_character", COMMON.favorite_character],
  ],
  serie: [
    ["started_on", COMMON.started_on],
    ["finished_on", COMMON.finished_on],
    ["percent", "Porcentagem assistida"],
    ["runs", "Vezes que assistiu"],
    ["favorite_character", COMMON.favorite_character],
  ],
  filme: [
    ["finished_on", "Assistido em"],
    ["runs", "Vezes que assistiu"],
    ["favorite_character", COMMON.favorite_character],
  ],
  livro: [
    ["started_on", COMMON.started_on],
    ["finished_on", COMMON.finished_on],
    ["percent", "Porcentagem lida"],
    ["runs", "Vezes que leu"],
    ["favorite_character", COMMON.favorite_character],
  ],
};
export const factsOf = (kind: string) => FACTS[kind as Kind] ?? FACTS.jogo;

/** "2027-01-02" → "2 de jan. de 2027", without letting the time zone move the day. */
export const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));

/** The filled facts, ready to show. */
export function filledFacts(d: DiaryValues, kind: string): { label: string; value: string }[] {
  return factsOf(kind).flatMap(([key, label]) => {
    const v = d[key];
    if (v == null || v === "") return [];
    const value =
      key === "started_on" || key === "finished_on"
        ? dayLabel(String(v))
        : key === "hours"
          ? `${Number(v).toLocaleString("pt-BR")} h`
          : key === "percent"
            ? `${v}%`
            : String(v);
    return [{ label, value }];
  });
}

/** What is wrong with the dates, if anything. */
export const datesProblem = (d: Pick<DiaryValues, "started_on" | "finished_on">) =>
  d.started_on && d.finished_on && d.finished_on < d.started_on
    ? "A conclusão não pode ser antes do início."
    : null;

/** "Capítulo 2 — Primeira rodada", even when the person already typed the number. */
export function chapterName(n: number, name: string) {
  const own = name.replace(/^cap[ií]tulo\s+\d+\s*(?:[-–—:.]\s*)?/i, "").trim();
  return own ? `Capítulo ${n} — ${own}` : `Capítulo ${n}`;
}

export const chaptersLabel = (n: number) =>
  n === 0 ? "Nenhum capítulo ainda" : n === 1 ? "1 capítulo" : `${n} capítulos`;

/** Captures of a diary live in its own folder; nothing else may be attached to it. */
export const shotFolder = (diaryId: string) => `diary-${diaryId}`;
export const isShotOf = (diaryId: string, path: string) =>
  path.startsWith(`${shotFolder(diaryId)}/`) &&
  /^[\w-]+\.(jpg|png|webp)$/.test(path.slice(shotFolder(diaryId).length + 1));
