import type { Title } from "@/lib/db";

export type ShelfData = { name: string; genre: string | null; titles: Title[]; total: number };

const PER_SHELF = 20;
const MIN_PER_GENRE = 4;
const MAX_GENRES = 12;

/** Newest titles first, then one shelf per genre, from the fullest to the emptiest. */
export function buildShelves(titles: Title[]): ShelfData[] {
  if (titles.length === 0) return [];
  const byGenre = new Map<string, Title[]>();
  for (const t of titles)
    for (const g of new Set(t.genres)) byGenre.set(g, [...(byGenre.get(g) ?? []), t]);
  const newest = titles
    .filter((t) => t.year > 0)
    .sort((a, b) => b.year - a.year)
    .slice(0, PER_SHELF);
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
    ...(newest.length > 0
      ? [{ name: "Lançamentos", genre: null, titles: newest, total: newest.length }]
      : []),
    ...genres,
    ...(rest.length > 0 ? [{ name: "Outros", genre: null, titles: rest, total: rest.length }] : []),
  ];
}

/** Titles matching the typed text (name or genre) inside the open genre shelf, if any. */
export function matchTitles(titles: Title[], text: string, genre: string | null): Title[] {
  const ql = text.trim().toLowerCase();
  return titles.filter(
    (t) =>
      (!genre || t.genres.includes(genre)) &&
      (!ql ||
        t.name.toLowerCase().includes(ql) ||
        t.genres.some((g) => g.toLowerCase().includes(ql))),
  );
}
