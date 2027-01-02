import type { ScreenKind as Kind } from "./db";

/** Rules of the monthly competition, without any database access. */
export type Place = 1 | 2 | 3;
/** genre null = the overall ranking of that kind. n = films, episodes or games. */
export type Medal = {
  kind: Kind;
  genre: string | null;
  place: Place;
  n: number;
  /** Medals beyond the friends' month: general ranking, collective challenges and events. */
  special?: {
    name: string;
    when: string;
    icon: string;
    /** What it was won with ("12 votos"). */
    what: string;
    /** Only events: their medal has its own colour instead of a metal. */
    hue?: number;
  };
};
export type LogRow = {
  user_id: string;
  title_id: string;
  day: string;
  titles: { kind: Kind; genres: string[] | null } | null;
};
export type Score = { id: string; n: number };
export type GenreBoard = { kind: Kind; genre: string; top: Score[] };

export const COMPETITION_KINDS: Kind[] = ["filme", "serie", "jogo"];
/** Marks beyond this on one day don't count: it is someone filling in what they saw years ago. */
export const DAILY_LIMIT: Record<Kind, number> = { filme: 8, serie: 30, jogo: 5 };
/** A genre medal needs more than a single film. */
export const GENRE_MIN: Record<Kind, number> = { filme: 2, serie: 5, jogo: 2 };

/** Today's month in Brazil, as YYYY-MM-01. */
export function currentMonth(now = new Date()): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now);
  return `${day.slice(0, 7)}-01`;
}
export function addMonths(month: string, n: number): string {
  const d = new Date(`${month}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
export function monthName(month: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}T00:00:00Z`));
}

const byScore = (m: Map<string, number>): Score[] =>
  [...m].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id));

export function scoreboards(rows: LogRow[]) {
  const perDay = new Map<string, number>();
  const overall = Object.fromEntries(
    COMPETITION_KINDS.map((k) => [k, new Map<string, number>()]),
  ) as Record<Kind, Map<string, number>>;
  const genres = new Map<string, { kind: Kind; genre: string; by: Map<string, number> }>();
  for (const r of rows) {
    if (!r.titles) continue;
    const { kind } = r.titles;
    const day = `${r.user_id} ${kind} ${r.day}`;
    const already = perDay.get(day) ?? 0;
    if (already >= DAILY_LIMIT[kind]) continue;
    perDay.set(day, already + 1);
    const add = (m: Map<string, number>) => m.set(r.user_id, (m.get(r.user_id) ?? 0) + 1);
    add(overall[kind]);
    for (const genre of new Set(r.titles.genres ?? [])) {
      const key = `${kind} ${genre}`;
      if (!genres.has(key)) genres.set(key, { kind, genre, by: new Map() });
      add(genres.get(key)!.by);
    }
  }
  return {
    boards: Object.fromEntries(COMPETITION_KINDS.map((k) => [k, byScore(overall[k])])) as Record<
      Kind,
      Score[]
    >,
    /** Only who is in first place of each genre (more than one person in a tie). */
    genres: [...genres.values()]
      .map(({ kind, genre, by }): GenreBoard => {
        const all = byScore(by);
        return { kind, genre, top: all.filter((s) => s.n === all[0]!.n) };
      })
      .filter((g) => g.top[0]!.n >= GENRE_MIN[g.kind])
      .sort((a, b) => b.top[0]!.n - a.top[0]!.n || a.genre.localeCompare(b.genre, "pt")),
  };
}

/** Position in a ranking; people with the same score share it. */
export const placeOf = (list: Score[], n: number) => 1 + list.filter((s) => s.n > n).length;

/** Gold, silver and bronze for the overall rankings; gold for the best of each genre. */
export function medalsOf(userId: string, s: ReturnType<typeof scoreboards>): Medal[] {
  const medals: Medal[] = [];
  for (const kind of COMPETITION_KINDS) {
    const mine = s.boards[kind].find((x) => x.id === userId);
    if (!mine) continue;
    const place = placeOf(s.boards[kind], mine.n);
    if (place <= 3) medals.push({ kind, genre: null, place: place as Place, n: mine.n });
  }
  for (const g of s.genres) {
    const mine = g.top.find((x) => x.id === userId);
    if (mine) medals.push({ kind: g.kind, genre: g.genre, place: 1, n: mine.n });
  }
  return medals;
}

const THINGS: Record<Kind, [string, string]> = {
  filme: ["filme", "filmes"],
  serie: ["episódio", "episódios"],
  jogo: ["jogo", "jogos"],
};
export const countLabel = (kind: Kind, n: number) => `${n} ${THINGS[kind][n === 1 ? 0 : 1]}`;
const OVERALL: Record<Kind, string> = { filme: "Filmes", serie: "Episódios", jogo: "Jogos" };
const PLURAL: Record<Kind, string> = { filme: "Filmes", serie: "Séries", jogo: "Jogos" };
export const medalName = (m: Pick<Medal, "kind" | "genre" | "special">) =>
  m.special?.name ??
  (m.genre ? `${PLURAL[m.kind]} · ${m.genre}` : `Mais ${OVERALL[m.kind].toLowerCase()}`);
/** When it was won: the month, the season or the year of the event. */
export const medalWhen = (month: string, m: Medal) => m.special?.when ?? monthName(month);
