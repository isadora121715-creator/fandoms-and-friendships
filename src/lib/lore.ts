import type { Kind, LibEntry, Title } from "./db";

/** "Nosso Lore": what two people's libraries have in common, and where they disagree. */
export type Opinion = { title: Title; mine: number; theirs: number };
export type Lore = {
  /** 0–100, or null while there is too little to compare. */
  score: number | null;
  common: Record<Kind, Title[]>;
  genres: string[];
  /** Titles both rated. */
  rated: number;
  /** The ones with clearly different ratings, furthest apart first. */
  different: Opinion[];
};
export type Person = { genres: string[]; lib: LibEntry[] };

/** Titles each one needs before a percentage means anything. */
export const MIN_TITLES = 3;
/** Stars apart that count as a different opinion. */
export const GAP = 1.5;
/** From this many titles rated by both, ratings weigh fully. */
const FULL_RATINGS = 5;
const WEIGHT = { ratings: 0.4, titles: 0.3, genres: 0.3 };

const known = (lib: LibEntry[]) => lib.filter((e): e is LibEntry & { titles: Title } => !!e.titles);
function genreCounts(lib: { titles: Title }[]) {
  const n = new Map<string, number>();
  for (const e of lib) for (const g of new Set(e.titles.genres)) n.set(g, (n.get(g) ?? 0) + 1);
  return n;
}
/** 1 when both spread their titles over the genres in the same way, 0 when nothing coincides. */
function sameTaste(a: Map<string, number>, b: Map<string, number>) {
  const size = (m: Map<string, number>) => Math.hypot(...m.values());
  let dot = 0;
  for (const [g, n] of a) dot += n * (b.get(g) ?? 0);
  return dot ? dot / (size(a) * size(b)) : 0;
}

export function loreOf(me: Person, them: Person): Lore {
  const mine = known(me.lib);
  const theirs = known(them.lib);
  const byId = new Map(mine.map((e) => [e.title_id, e]));
  const both = theirs.flatMap((e) => {
    const m = byId.get(e.title_id);
    return m ? [{ title: e.titles, mine: m.rating, theirs: e.rating }] : [];
  });
  const common: Lore["common"] = { jogo: [], serie: [], filme: [], livro: [] };
  for (const { title } of both) common[title.kind as Kind]?.push(title);
  for (const list of Object.values(common))
    list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  // A genre is someone's when they chose it in the profile or have two titles of it.
  const [a, b] = [genreCounts(mine), genreCounts(theirs)];
  const likes = (chosen: string[], n: Map<string, number>) =>
    new Set([...chosen, ...[...n].filter(([, c]) => c >= 2).map(([g]) => g)]);
  const hers = likes(them.genres, b);
  const genres = [...likes(me.genres, a)]
    .filter((g) => hers.has(g))
    .sort((x, y) => x.localeCompare(y, "pt-BR"));

  // An untouched rating is stored as null or 0.
  const opinions = both.flatMap((x): Opinion[] =>
    x.mine && x.theirs ? [{ title: x.title, mine: +x.mine, theirs: +x.theirs }] : [],
  );
  const gap = (o: Opinion) => Math.abs(o.mine - o.theirs);

  let score: number | null = null;
  if (mine.length >= MIN_TITLES && theirs.length >= MIN_TITLES) {
    const parts: [number, number][] = [
      // The root is kinder to big libraries, which never overlap entirely.
      [WEIGHT.titles, Math.sqrt(both.length / Math.min(mine.length, theirs.length))],
      [WEIGHT.genres, sameTaste(a, b)],
    ];
    if (opinions.length)
      parts.push([
        WEIGHT.ratings * Math.min(1, opinions.length / FULL_RATINGS),
        1 - opinions.reduce((s, o) => s + gap(o), 0) / opinions.length / 4,
      ]);
    const total = parts.reduce((s, [w]) => s + w, 0);
    score = Math.round((parts.reduce((s, [w, v]) => s + w * v, 0) / total) * 100);
  }
  return {
    score,
    common,
    genres,
    rated: opinions.length,
    different: opinions
      .filter((o) => gap(o) >= GAP)
      .sort((x, y) => gap(y) - gap(x) || x.title.name.localeCompare(y.title.name, "pt-BR")),
  };
}

/** First words of a conversation about a title both rated differently. */
export const starter = (title: string) =>
  `Vi no Nosso Lore que a gente deu notas bem diferentes para ${title}. O que você achou?`;
