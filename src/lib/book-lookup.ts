/**
 * Open Library (openlibrary.org): free, without a key, and it allows requests from the visitor's
 * browser. Used there for searching and on the server for importing, where everything is read again
 * from the source: the browser only says which work and edition were chosen.
 */
import { isbn13Of, isbnOf, uniqueNames, type BookFormat } from "./books";

const OL = "https://openlibrary.org";

export type FoundBook = {
  /** "OL123W", "OL123W/OL456M" (a chosen edition) or "g:abc" (Google Books). */
  key: string;
  name: string;
  authors: string[];
  year: number;
  /** ISBN and publisher of the edition shown, when known. */
  publisher: string | null;
  cover: string | null;
};

async function json<R>(url: string): Promise<R | null> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15_000),
    ...(typeof window === "undefined" ? { headers: { "User-Agent": "LoreboxCatalog/1.0" } } : {}),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as R;
}

export type SearchDoc = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  subject?: string[];
  editions?: {
    docs: {
      key: string;
      title: string;
      language?: string[];
      cover_i?: number;
      publisher?: string[];
    }[];
  };
};
const FIELDS =
  "key,title,author_name,first_publish_year,cover_i,editions,editions.key,editions.title," +
  "editions.language,editions.cover_i,editions.publisher";

export const coverUrl = (id: number | null | undefined, size: "M" | "L" = "L") =>
  id && id > 0 ? `https://covers.openlibrary.org/b/id/${id}-${size}.jpg` : null;
const last = (key: string) => key.split("/").pop()!;

/** The Portuguese edition gives the name when there is one; the work, otherwise. */
export function foundFrom(d: SearchDoc, exact: boolean): FoundBook {
  const e = d.editions?.docs[0];
  const pt = !!e?.language?.includes("por");
  const use = e && (pt || exact) ? e : null;
  return {
    key: last(d.key) + (use ? `/${last(use.key)}` : ""),
    name: use?.title ?? d.title,
    authors: uniqueNames(d.author_name ?? []),
    year: d.first_publish_year ?? 0,
    publisher: use?.publisher?.[0] ?? null,
    cover: coverUrl(use?.cover_i, "M") ?? coverUrl(d.cover_i, "M"),
  };
}

/** Books by title, author or ISBN, with the Portuguese edition of each when it exists. */
export async function searchOpenLibrary(q: string, limit = 10): Promise<FoundBook[]> {
  const isbn = isbnOf(q);
  const u = new URL(`${OL}/search.json`);
  Object.entries({
    q: isbn ? `isbn:${isbn}` : q.replace(/[^\p{L}\p{N}\s'.-]+/gu, " ").trim(),
    lang: "pt",
    fields: FIELDS,
    limit: String(limit),
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await json<{ docs: SearchDoc[] }>(u.toString());
  return (r?.docs ?? [])
    .filter((d) => d.author_name?.length || isbn)
    .map((d) => foundFrom(d, !!isbn));
}

// ---- one work, one edition (server) --------------------------------------------------------

export type WorkFacts = {
  key: string;
  title: string;
  authors: string[];
  year: number;
  subjects: string;
  cover: string | null;
};
export async function openLibraryWork(key: string): Promise<WorkFacts | null> {
  const u = new URL(`${OL}/search.json`);
  u.searchParams.set("q", `key:/works/${key}`);
  u.searchParams.set("fields", "key,title,author_name,first_publish_year,cover_i,subject");
  const d = (await json<{ docs: SearchDoc[] }>(u.toString()))?.docs[0];
  return d
    ? {
        key: last(d.key),
        title: d.title,
        authors: uniqueNames(d.author_name ?? []),
        year: d.first_publish_year ?? 0,
        subjects: (d.subject ?? []).slice(0, 80).join("; "),
        cover: coverUrl(d.cover_i),
      }
    : null;
}

export type RawEdition = {
  key: string;
  title?: string;
  subtitle?: string;
  isbn_10?: string[];
  isbn_13?: string[];
  publishers?: string[];
  publish_date?: string;
  number_of_pages?: number;
  physical_format?: string;
  languages?: { key: string }[];
  covers?: number[];
  series?: string[];
  works?: { key: string }[];
};
export type EditionFacts = {
  source_key: string;
  name: string | null;
  isbn10: string | null;
  isbn13: string | null;
  publisher: string | null;
  published: string | null;
  language: string | null;
  pages: number | null;
  format: BookFormat | null;
  cover_url: string | null;
};

const MONTHS =
  "january february march april may june july august september october november december".split(
    " ",
  );
/** What the source says, never more: the day only when it is complete, otherwise just the year. */
export function publishedFrom(text: string | undefined): string | null {
  if (!text) return null;
  const t = text.trim();
  const day = (y: string, m: number, d: number) => {
    const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const at = new Date(`${iso}T00:00:00Z`);
    return at.toString() !== "Invalid Date" && at.toISOString().startsWith(iso) ? iso : y;
  };
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return day(m[1]!, Number(m[2]), Number(m[3]));
  m = t.match(/^([A-Za-z]{3,9})\.? (\d{1,2}), (\d{4})$/);
  if (m) {
    const month = MONTHS.findIndex((x) => x.startsWith(m![1]!.toLowerCase().slice(0, 3))) + 1;
    if (month) return day(m[3]!, month, Number(m[2]));
  }
  return t.match(/\b(1[5-9]\d{2}|20\d{2})\b/)?.[1] ?? null;
}
export function formatFrom(text: string | undefined): BookFormat | null {
  if (!text) return null;
  if (/audio|cd|cassette/i.test(text)) return "audio";
  if (/e-?book|kindle|epub|electronic|digital/i.test(text)) return "digital";
  return /paper|hard|cover|capa|brochura|library|mass market|board|spiral/i.test(text)
    ? "fisico"
    : null;
}

export function editionFrom(e: RawEdition): EditionFacts {
  const isbn10 = e.isbn_10?.map((x) => isbnOf(x)).find((x) => x?.length === 10) ?? null;
  const isbn13 =
    e.isbn_13?.map((x) => isbnOf(x)).find((x) => x?.length === 13) ??
    // Same number, written in the current format.
    (isbn10 ? isbn13Of(isbn10) : null);
  const pages = e.number_of_pages ?? 0;
  return {
    source_key: last(e.key),
    name: e.title ?? null,
    isbn10,
    isbn13,
    publisher: e.publishers?.[0]?.trim() || null,
    published: publishedFrom(e.publish_date),
    language: e.languages?.[0] ? last(e.languages[0].key) : null,
    pages: pages > 0 && pages <= 20000 ? pages : null,
    format: formatFrom(e.physical_format),
    cover_url: coverUrl(e.covers?.find((c) => c > 0)),
  };
}

export const openLibraryEdition = (key: string) => json<RawEdition>(`${OL}/books/${key}.json`);

/** The editions of a work in Portuguese that can be told apart (ISBN), newest first. */
export async function portugueseEditions(work: string, max = 12): Promise<EditionFacts[]> {
  const r = await json<{ entries: RawEdition[] }>(`${OL}/works/${work}/editions.json?limit=300`);
  return (r?.entries ?? [])
    .map(editionFrom)
    .filter((e) => e.language === "por" && e.isbn13)
    .sort((a, b) => (b.published ?? "").localeCompare(a.published ?? ""))
    .slice(0, max);
}

/** "Duna #1", "Duna ; 1", "As crônicas de gelo e fogo, livro 2" → name and order. */
export function seriesFrom(
  series: string[] | undefined,
): { name: string; order: number | null } | null {
  const s = series?.[0]?.trim();
  if (!s) return null;
  const m = s.match(
    /^(.*?)[\s,;:(#-]*(?:#|;|\b(?:livro|vol(?:ume)?\.?|book|n[ºo.]))\s*(\d{1,3})\)?\s*$/i,
  );
  const name = (m?.[1] || s).replace(/[\s,;:(-]+$/, "");
  return name ? { name, order: m ? Number(m[2]) : null } : null;
}
