import type { Kind } from "./db";

/**
 * One entry per game, series or film. The Wikidata item of a title ("wikidata:Q...") says what it
 * is whatever the name it was added under; the name is only the fallback.
 */

/** Entries that were in the catalog twice, and where each one went. */
export const MERGED: Record<string, string> = {
  "baldur-s-gate-3": "baldurs-gate-3",
  "o-urso": "the-bear",
};

export const externalId = (qid: string) => `wikidata:${qid}`;

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

export type KnownTitle = {
  id: string;
  kind: string;
  name: string;
  year: number;
  external_id?: string | null;
};

/** Years this far apart are another version of the work, not another spelling of the year. */
const sameYear = (a: number, b: number) => !a || !b || Math.abs(a - b) <= 1;

/** The catalog entry that already is this title, if any. `ids` has the item of known entries. */
export function findSame(
  catalog: KnownTitle[],
  t: { kind: Kind; name: string; year: number; qid: string | null },
  ids: Record<string, string> = {},
): KnownTitle | null {
  const itemOf = (k: KnownTitle) => k.external_id ?? (ids[k.id] ? externalId(ids[k.id]!) : null);
  const want = t.qid && externalId(t.qid);
  const kept = catalog.filter((k) => !(k.id in MERGED));
  const exact = want && kept.find((k) => itemOf(k) === want);
  if (exact) return exact;
  return (
    kept.find((k) => {
      if (k.kind !== t.kind || plain(k.name) !== plain(t.name) || !sameYear(k.year, t.year))
        return false;
      const item = itemOf(k);
      return !want || !item || item === want;
    }) ?? null
  );
}
