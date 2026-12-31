import { QUESTIONS, type Game, type Question } from "./arcade";
import {
  CHARACTERS,
  QUIZ,
  SYNOPSES,
  YEARS,
  type QuizQuestion,
  type QuizTheme,
} from "./arcade-data";
import { TITLE_IMAGES } from "./catalog-images";
import type { Kind } from "./db";
import { RELEASE_YEAR } from "./releases";

/** Builds the questions of a round. It knows the answers: only import it on the server. */
export type CatalogTitle = {
  id: string;
  name: string;
  kind: string;
  year: number;
  genres: string[];
};
type Random = () => number;

/** The catalog has these twice, under another id. */
const TWINS = new Set(["baldur-s-gate-3", "o-urso"]);
const IN_ORDER = 5;

export function shuffle<T>(list: readonly T[], random: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
/** Shuffled, with what the person saw recently at the end. */
function fresh<T>(list: T[], keyOf: (x: T) => string, seen: Set<string>, random: Random): T[] {
  const mixed = shuffle(list, random);
  return [...mixed.filter((x) => !seen.has(keyOf(x))), ...mixed.filter((x) => seen.has(keyOf(x)))];
}

const EMPTY = { kind: null, text: null, cover: null, clues: [], open: 0, title: null, years: null };

/** One right option among three wrong ones, in random order. */
function choice(right: string, wrong: string[], random: Random) {
  const options = shuffle([right, ...wrong], random);
  return { options, answer: [options.indexOf(right)] };
}
/** Three wrong names of the same kind, preferring titles that share a genre with the right one. */
function lookalikes(t: CatalogTitle, all: CatalogTitle[], random: Random): string[] {
  const pool = shuffle(
    all.filter((x) => x.kind === t.kind && x.name !== t.name),
    random,
  );
  const near = pool.filter((x) => x.genres.some((g) => t.genres.includes(g)));
  return [...new Set([...near, ...pool].map((x) => x.name))].slice(0, 3);
}
const firstLetter = (name: string) => name.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "?";

function aboutTitles(
  game: "poster" | "sinopse",
  titles: CatalogTitle[],
  seen: Set<string>,
  random: Random,
): Question[] {
  const pool = titles.filter((t) => (game === "poster" ? !!TITLE_IMAGES[t.id] : t.id in SYNOPSES));
  const known = titles.filter((t) => t.id in TITLE_IMAGES || t.id in SYNOPSES);
  return fresh(pool, (t) => t.id, seen, random)
    .slice(0, QUESTIONS)
    .map((t) => ({
      ...EMPTY,
      key: t.id,
      kind: t.kind as Kind,
      title: t.id,
      ...(game === "poster"
        ? { cover: t.id, clues: ["", "", ""] }
        : {
            text: SYNOPSES[t.id]!,
            clues: [
              t.genres.length ? `Gênero: ${t.genres.slice(0, 2).join(", ")}` : `Ano: ${t.year}`,
              `O nome começa com “${firstLetter(t.name)}”`,
            ],
          }),
      ...choice(t.name, lookalikes(t, known, random), random),
    }));
}

function aboutCharacters(
  kinds: Set<string>,
  titles: CatalogTitle[],
  seen: Set<string>,
  random: Random,
): Question[] {
  const ids = new Set(titles.map((t) => t.id));
  const pool = CHARACTERS.filter((c) => kinds.has(c.kind));
  return fresh(pool, (c) => c.name, seen, random)
    .slice(0, QUESTIONS)
    .map((c) => ({
      ...EMPTY,
      key: c.name,
      kind: c.kind,
      clues: c.clues,
      open: 1,
      title: ids.has(c.title) ? c.title : null,
      ...choice(
        c.name,
        shuffle(
          CHARACTERS.filter((x) => x.kind === c.kind && x.name !== c.name),
          random,
        )
          .slice(0, 3)
          .map((x) => x.name),
        random,
      ),
    }));
}

function quiz(theme: string, seen: Set<string>, random: Random): Question[] {
  const all: QuizQuestion[] =
    theme === "todos" ? Object.values(QUIZ).flat() : (QUIZ[theme as QuizTheme] ?? []);
  return fresh(all, (q) => q[0], seen, random)
    .slice(0, QUESTIONS)
    .map(([text, right, ...wrong]) => ({
      ...EMPTY,
      key: text,
      text,
      ...choice(right, wrong, random),
    }));
}

function timeline(titles: CatalogTitle[], seen: Set<string>, random: Random): Question[] {
  const pool = titles.flatMap((t) => {
    const year = YEARS[t.id] ?? (t.id in TITLE_IMAGES ? t.year : 0);
    // Upcoming titles can be delayed, and a year in the name gives the answer away.
    return year > 0 && year < RELEASE_YEAR && !/\(?\d{4}/.test(t.name) ? [{ ...t, year }] : [];
  });
  let left = fresh(pool, (t) => t.id, seen, random);
  const out: Question[] = [];
  while (out.length < QUESTIONS) {
    const picked: typeof left = [];
    for (const t of left) {
      if (picked.length === IN_ORDER) break;
      if (picked.every((p) => p.year !== t.year)) picked.push(t);
    }
    if (picked.length < IN_ORDER) break;
    left = left.filter((t) => !picked.includes(t));
    const answer = picked.map((_, i) => i).sort((a, b) => picked[a]!.year - picked[b]!.year);
    out.push({
      ...EMPTY,
      key: picked.map((t) => t.id).join(" "),
      options: picked.map((t) => t.name),
      years: picked.map((t) => t.year),
      answer,
    });
  }
  return out;
}

export function buildRound(
  game: Game,
  theme: string,
  catalog: CatalogTitle[],
  /** Keys of the questions of the person's last rounds of this game. */
  recent: string[] = [],
  random: Random = Math.random,
): Question[] {
  const kinds = new Set(theme === "tudo" ? ["jogo", "serie", "filme"] : [theme]);
  const titles = catalog.filter((t) => kinds.has(t.kind) && !TWINS.has(t.id));
  const seen = new Set(recent);
  switch (game) {
    case "quiz":
    case "duelo":
      return quiz(theme, seen, random);
    case "personagem":
      return aboutCharacters(kinds, titles, seen, random);
    case "tempo":
      return timeline(titles, new Set(recent.flatMap((k) => k.split(" "))), random);
    default:
      return aboutTitles(game, titles, seen, random);
  }
}
