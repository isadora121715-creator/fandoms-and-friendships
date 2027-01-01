import { recommendFor, type LibEntry, type Title } from "./db";
import { OUT_SHELF, releasesOf, SOON_SHELF } from "./releases";

export type Discovery = { name: string; titles: Title[] };
const SIZE = 6;

/** Another slice of the list each day, so the suggestions don't stand still. */
export function ofTheDay(list: Title[], day: number, size = SIZE): Title[] {
  if (list.length <= size) return list;
  const start = (day * size) % list.length;
  return [...list, ...list].slice(start, start + size);
}

/**
 * Rows of titles the person doesn't have yet. They depend only on the catalog, so "Para você"
 * has something to explore even when nobody has posted anything.
 */
export function discoveries(
  titles: Title[],
  lib: LibEntry[],
  genres: string[],
  day = Math.floor(Date.now() / 86_400_000),
): Discovery[] {
  const mine = new Set(lib.map((l) => l.title_id));
  const used = new Set<string>();
  const row = (name: string, pool: Title[], depth: number): Discovery[] => {
    const picked = ofTheDay(
      pool.filter((t) => !mine.has(t.id) && !used.has(t.id)).slice(0, depth),
      day,
    );
    picked.forEach((t) => used.add(t.id));
    return picked.length >= 3 ? [{ name, titles: picked }] : [];
  };
  const best = recommendFor(titles, lib, genres);
  const weight = new Map<string, number>(genres.map((g) => [g, 3]));
  lib.forEach((l) => l.titles?.genres.forEach((g) => weight.set(g, (weight.get(g) ?? 0) + 1)));
  const top = [...weight]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([g]) => g);
  return [
    ...row("Combina com você", best, 30),
    ...row("Acabaram de sair", releasesOf(titles, OUT_SHELF), 30),
    ...row("Em breve", releasesOf(titles, SOON_SHELF), 12),
    ...top.flatMap((g) =>
      row(
        `Porque você curte ${g}`,
        best.filter((t) => t.genres.includes(g)),
        30,
      ),
    ),
  ];
}
