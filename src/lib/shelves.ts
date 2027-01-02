import type { Title } from "@/lib/db";
import { isReleaseShelf, RELEASE_SHELVES, releasesOf, type Seasons } from "@/lib/releases";

export type ShelfData = { name: string; genre: string | null; titles: Title[]; total: number };

const PER_SHELF = 20;
const MIN_PER_GENRE = 4;
const MAX_GENRES = 12;

/** What just came out and what is coming first, then one shelf per genre, from the fullest to the emptiest. */
export function buildShelves(titles: Title[], seasons?: Seasons): ShelfData[] {
  if (titles.length === 0) return [];
  const byGenre = new Map<string, Title[]>();
  for (const t of titles)
    for (const g of new Set(t.genres)) byGenre.set(g, [...(byGenre.get(g) ?? []), t]);
  const releases = RELEASE_SHELVES.map((name) => ({
    name,
    genre: name,
    titles: releasesOf(titles, name, seasons),
  })).filter((s) => s.titles.length > 0);
  const genres = [...byGenre]
    .filter(([, list]) => list.length >= MIN_PER_GENRE)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, MAX_GENRES)
    .map(([g, list]) => ({
      name: g,
      genre: g,
      titles: list.slice(0, PER_SHELF),
      total: list.length,
    }));
  // Too few titles to fill any genre: one shelf with everything, so nothing is hidden.
  if (genres.length === 0) return [{ name: "Na loja", genre: null, titles, total: titles.length }];
  // Titles whose genres got no shelf still need a place to be found.
  const shown = new Set(genres.map((s) => s.genre));
  const rest = titles.filter((t) => !t.genres.some((g) => shown.has(g)));
  return [
    ...releases.map((s) => ({
      ...s,
      titles: s.titles.slice(0, PER_SHELF),
      total: s.titles.length,
    })),
    ...genres,
    ...(rest.length > 0 ? [{ name: "Outros", genre: null, titles: rest, total: rest.length }] : []),
  ];
}

/** Titles matching the typed text (name or genre) inside the open shelf, if any. */
export function matchTitles(
  titles: Title[],
  text: string,
  genre: string | null,
  seasons?: Seasons,
): Title[] {
  const ql = text.trim().toLowerCase();
  const onReleases = isReleaseShelf(genre);
  return (onReleases ? releasesOf(titles, genre, seasons) : titles).filter(
    (t) =>
      (!genre || onReleases || t.genres.includes(genre)) &&
      (!ql ||
        t.name.toLowerCase().includes(ql) ||
        // A book is also found by who wrote it.
        (t.kind === "livro" && t.info.toLowerCase().includes(ql)) ||
        t.genres.some((g) => g.toLowerCase().includes(ql))),
  );
}
