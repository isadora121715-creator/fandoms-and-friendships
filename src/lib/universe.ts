import { z } from "zod";
import type { Medal } from "./competition";
import { medalKey } from "./rankings";
import type { FeedPost, Kind, LibEntry, Title } from "./db";
import { image } from "./tier.functions";

/** "Meu universo geek": what a person can customize on their profile, without database access. */
export const THEMES = [
  { id: "locadora", name: "Locadora anos 90" },
  { id: "fliperama", name: "Fliperama" },
  { id: "cyberpunk", name: "Cyberpunk" },
  { id: "medieval", name: "Fantasia medieval" },
  { id: "cinema", name: "Cinema clássico" },
  { id: "minimalista", name: "Minimalista" },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];
const themeIds = THEMES.map((t) => t.id) as [ThemeId, ...ThemeId[]];

/** The first group sits above the tabs; the last four are the library tabs. */
export const SHELVES = [
  { id: "fav-filme", name: "Filmes favoritos" },
  { id: "fav-serie", name: "Séries favoritas" },
  { id: "fav-jogo", name: "Jogos favoritos" },
  { id: "fav-livro", name: "Livros favoritos" },
  { id: "andamento", name: "Em andamento" },
  { id: "desejos", name: "Quero ver, jogar e ler" },
  { id: "jogo", name: "Todos os jogos" },
  { id: "serie", name: "Todas as séries" },
  { id: "filme", name: "Todos os filmes" },
  { id: "livro", name: "Todos os livros" },
] as const;
export type ShelfId = (typeof SHELVES)[number]["id"];
const shelfIds = SHELVES.map((s) => s.id) as [ShelfId, ...ShelfId[]];

export const PLATFORMS = [
  "PC",
  "Steam Deck",
  "PS5",
  "PS4",
  "PS3",
  "PS2",
  "PS1",
  "Xbox Series",
  "Xbox One",
  "Xbox 360",
  "Switch 2",
  "Switch",
  "Nintendo 3DS",
  "Super Nintendo",
  "Mega Drive",
  "Celular",
  "Netflix",
  "Prime Video",
  "Disney+",
  "HBO Max",
  "Globoplay",
  "Crunchyroll",
  "Apple TV+",
  "Paramount+",
] as const;

export const MAX_CHARACTERS = 6;
export const MAX_MEDALS = 6;
export const MAX_FANDOMS = 12;

const id = z.string().min(1).max(200);
export const styleSchema = z.object({
  theme: z.enum(themeIds),
  /** null = same as the profile's. */
  shelfTheme: z.enum(themeIds).nullable(),
  banner: z.enum(["tema", "colagem", "foto"]),
  shelves: z.array(z.enum(shelfIds)).max(shelfIds.length),
  characters: z
    .array(
      z.object({
        id,
        name: z.string().min(1).max(120),
        image,
        from: z.string().max(200),
      }),
    )
    .max(MAX_CHARACTERS),
  /** Keys from medalKey; null = the latest ones. */
  medals: z.array(z.string().max(120)).max(MAX_MEDALS).nullable(),
  platforms: z.array(z.enum(PLATFORMS)).max(PLATFORMS.length),
  /** Title ids. */
  fandoms: z.array(id).max(MAX_FANDOMS),
  hideActivity: z.boolean(),
  /** 2 = chosen when the book shelves already existed. */
  v: z.literal(2).default(2),
});
export type ProfileStyle = z.infer<typeof styleSchema>;
export const DEFAULT_STYLE: ProfileStyle = {
  theme: "locadora",
  shelfTheme: null,
  banner: "tema",
  shelves: ["fav-filme", "fav-serie", "fav-jogo", "fav-livro", "jogo", "serie", "filme", "livro"],
  characters: [],
  medals: null,
  platforms: [],
  fandoms: [],
  hideActivity: false,
  v: 2,
};

/** Reads what is stored; a field that is missing or no longer valid falls back to the default. */
export function readStyle(raw: unknown): ProfileStyle {
  const data = (raw ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...DEFAULT_STYLE };
  for (const [key, field] of Object.entries(styleSchema.shape)) {
    const r = field.safeParse(data[key]);
    if (r.success) out[key] = r.data;
  }
  const style = out as ProfileStyle;
  // Saved before there were books: nobody chose to hide those shelves.
  if (Array.isArray(data["shelves"]) && data["v"] !== 2)
    style.shelves = [...new Set([...style.shelves, "fav-livro" as const, "livro" as const])];
  return style;
}

export type Entry = LibEntry & { titles: Title };
export const withTitle = (lib: LibEntry[]) => lib.filter((l): l is Entry => !!l.titles);
export const inProgress = (l: LibEntry) =>
  ["Jogando", "Assistindo", "Lendo", "Relendo"].includes(l.status ?? "");
export const isWish = (l: LibEntry) =>
  ["Quero jogar", "Quero assistir", "Quero ler"].includes(l.status ?? "");
export const isDone = (l: LibEntry) => ["Concluído", "Assistido", "Lido"].includes(l.status ?? "");
const kindOf = (l: Entry) => l.titles.kind as Kind;
const latestFirst = (a: LibEntry, b: LibEntry) => b.updated_at.localeCompare(a.updated_at);

/** The latest of each thing: what is on now and what was finished last. */
export function overview(lib: LibEntry[]): { label: string; entry: Entry }[] {
  const entries = withTitle(lib).sort(latestFirst);
  const pick = (label: string, kind: Kind, test: (l: LibEntry) => boolean) => {
    const entry = entries.find((l) => kindOf(l) === kind && test(l));
    return entry ? [{ label, entry }] : [];
  };
  return [
    ...pick("Jogando atualmente", "jogo", inProgress),
    ...pick("Assistindo agora", "serie", inProgress),
    ...pick("Lendo agora", "livro", inProgress),
    ...pick("Último jogo concluído", "jogo", isDone),
    ...pick("Última série concluída", "serie", isDone),
    ...pick("Último filme assistido", "filme", isDone),
    ...pick("Último livro lido", "livro", isDone),
  ];
}

/** Favorites first, then the best rated. */
export function highlights(lib: LibEntry[], max = 4): Entry[] {
  return withTitle(lib)
    .filter((l) => l.favorite || Number(l.rating ?? 0) >= 4)
    .sort(
      (a, b) =>
        Number(b.favorite) - Number(a.favorite) ||
        Number(b.rating ?? 0) - Number(a.rating ?? 0) ||
        latestFirst(a, b),
    )
    .slice(0, max);
}

export type OwnedMedal = { key: string; month: string; medal: Medal };
export function chosenMedals(
  months: { month: string; medals: Medal[] }[],
  keys: string[] | null,
): { all: OwnedMedal[]; shown: OwnedMedal[] } {
  const all = months.flatMap(({ month, medals }) =>
    medals.map((medal) => ({ key: medalKey(month, medal), month, medal })),
  );
  return { all, shown: keys ? all.filter((m) => keys.includes(m.key)) : all.slice(0, 4) };
}

export type LogEntry = {
  title_id: string;
  season: number;
  episode: number;
  day: string;
  titles: { name: string; kind: string } | null;
};
export type Activity = {
  key: string;
  day: string;
  kind: Kind | null;
  text: string;
  title: { id: string; name: string } | null;
};

const STATUS_TEXT: Record<string, string> = {
  "Quero jogar": "Quer jogar",
  "Quero assistir": "Quer assistir",
  Jogando: "Está jogando",
  Assistindo: "Está assistindo",
  Concluído: "Concluiu",
  Assistido: "Assistiu",
  Abandonado: "Abandonou",
  "Quero ler": "Quer ler",
  Lendo: "Está lendo",
  Relendo: "Está relendo",
  Lido: "Leu",
  Pausado: "Pausou",
};
/** Day in Brazil, as YYYY-MM-DD. */
export const dayOf = (at: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(at));

/**
 * What the person did, newest first: the daily log, posts, and the library entries the log
 * doesn't know (older than it, or only wished for).
 */
export function activities(
  log: LogEntry[],
  lib: LibEntry[],
  posts: Pick<FeedPost, "id" | "created_at" | "is_review" | "titles">[],
  max = 60,
): Activity[] {
  const logged = new Map<string, LogEntry[]>();
  for (const r of log) {
    if (!r.titles) continue;
    const key = `${r.day} ${r.title_id}`;
    logged.set(key, [...(logged.get(key) ?? []), r]);
  }
  const fromLog = [...logged].map(([key, rows]): Activity => {
    const r = rows[0]!;
    const kind = r.titles!.kind as Kind;
    const text =
      kind === "jogo"
        ? "Jogou"
        : kind === "filme"
          ? "Assistiu"
          : rows.length === 1
            ? `Assistiu T${r.season} · E${r.episode} de`
            : `Assistiu ${rows.length} episódios de`;
    return { key, day: r.day, kind, text, title: { id: r.title_id, name: r.titles!.name } };
  });
  const known = new Set(log.map((r) => r.title_id));
  const fromLibrary = withTitle(lib)
    .filter((l) => l.status && STATUS_TEXT[l.status] && !known.has(l.title_id))
    .map((l) => ({
      key: `lib ${l.title_id}`,
      day: dayOf(l.updated_at),
      kind: kindOf(l),
      text: STATUS_TEXT[l.status!]!,
      title: { id: l.title_id, name: l.titles.name },
    }));
  const fromPosts = posts.map((p) => ({
    key: `post ${p.id}`,
    day: dayOf(p.created_at),
    kind: null,
    text: !p.titles
      ? "Publicou no feed"
      : p.is_review
        ? "Escreveu uma resenha de"
        : "Publicou sobre",
    title: p.titles ? { id: p.titles.id, name: p.titles.name } : null,
  }));
  return [...fromLog, ...fromLibrary, ...fromPosts]
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, max);
}

export function stats(lib: LibEntry[]) {
  const entries = withTitle(lib);
  const rated = entries.filter((l) => l.rating != null);
  const genres = new Map<string, number>();
  entries
    .filter((l) => !isWish(l))
    .forEach((l) => l.titles.genres.forEach((g) => genres.set(g, (genres.get(g) ?? 0) + 1)));
  return {
    kinds: (["filme", "serie", "jogo", "livro"] as const).map((kind) => {
      const own = entries.filter((l) => kindOf(l) === kind);
      return { kind, total: own.length, done: own.filter(isDone).length };
    }),
    average: rated.length
      ? rated.reduce((sum, l) => sum + Number(l.rating), 0) / rated.length
      : null,
    rated: rated.length,
    progress: entries.filter(inProgress).length,
    wishes: entries.filter(isWish).length,
    genres: [...genres]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt"))
      .slice(0, 6)
      .map(([name, n]) => ({ name, n })),
  };
}
