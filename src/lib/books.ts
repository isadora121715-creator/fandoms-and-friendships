import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { missing, type From } from "./people-db";

/**
 * Books: the work is a row of `titles` (kind "livro") plus one of `books`; each printing, e-book or
 * audiobook is a row of `book_editions`. Everything is in docs/banco/12-livros.sql; until that
 * script runs the queries answer null and the book store says it isn't open yet.
 */
export const FORMATS = { fisico: "Físico", digital: "Digital", audio: "Audiolivro" } as const;
export type BookFormat = keyof typeof FORMATS;

export type SeedBook = {
  id: string;
  name: string;
  original: string | null;
  authors: string[];
  year: number;
  genres: string[];
  saga: string | null;
  order: number | null;
  characters: string[];
  synopsis: string;
  work: string | null;
  qid: string | null;
  released: string | null;
  edition: {
    isbn13: string;
    isbn10: string | null;
    publisher: string | null;
    published: string | null;
    pages: number | null;
    key: string;
  } | null;
};

export type Book = {
  title_id: string;
  work_key: string | null;
  original_title: string | null;
  authors: string[];
  saga: string | null;
  saga_order: number | null;
  characters: string[];
  cover_url: string | null;
  source: string;
};
export type Edition = {
  id: string;
  title_id: string;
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

export type Reading = {
  title_id: string;
  edition_id: string | null;
  format: BookFormat | null;
  page: number | null;
  pages: number | null;
  minutes: number | null;
  minutes_total: number | null;
  percent: number | null;
  started_on: string | null;
  finished_on: string | null;
  rereads: number;
};

// ---- ISBN ----------------------------------------------------------------------------------

/** The typed text as an ISBN without hyphens, or null when its check digit doesn't match. */
export function isbnOf(text: string): string | null {
  const s = text
    .replace(/^\s*isbn[:\s-]*/i, "")
    .replace(/[\s-]/g, "")
    .toUpperCase();
  if (/^\d{9}[\dX]$/.test(s)) {
    const sum = [...s].reduce((n, c, i) => n + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
    return sum % 11 === 0 ? s : null;
  }
  if (/^97[89]\d{10}$/.test(s)) {
    const sum = [...s].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0);
    return sum % 10 === 0 ? s : null;
  }
  return null;
}

/** ISBN-13 of an ISBN-10 ("978" + the same digits + a new check digit). */
export function isbn13Of(isbn: string): string {
  if (isbn.length === 13) return isbn;
  const body = `978${isbn.slice(0, 9)}`;
  const sum = [...body].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0);
  return body + ((10 - (sum % 10)) % 10);
}

// ---- same work -----------------------------------------------------------------------------

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
const surname = (a: string) =>
  plain(
    a
      .trim()
      .split(/\s+/)
      .filter((w) => !/^(jr|júnior|junior|filho|neto)\.?$/i.test(w))
      .at(-1) ?? "",
  );

/** The sources may list the same person twice, with and without accents. */
export const uniqueNames = (names: string[]) =>
  names.filter((n, i) => names.findIndex((x) => plain(x) === plain(n)) === i);

export type KnownBook = { id: string; name: string; original: string | null; authors: string[] };
/** The book that already is this work: same name (Portuguese or original) by the same author. */
export function sameBook(known: KnownBook[], b: Omit<KnownBook, "id">): KnownBook | null {
  const names = (x: Omit<KnownBook, "id">) => [x.name, x.original ?? ""].map(plain).filter(Boolean);
  const mine = names(b);
  const by = new Set(b.authors.map(surname));
  if (by.size === 0) return null;
  return (
    known.find(
      (k) => k.authors.some((a) => by.has(surname(a))) && names(k).some((n) => mine.includes(n)),
    ) ?? null
  );
}

// ---- genres --------------------------------------------------------------------------------

/** What gives a book's genre away in subjects (Portuguese or English), most specific first. */
const BOOK_WORDS: [string, RegExp][] = [
  ["Mangás", /\bmang[áa]s?(?!\p{L})/iu],
  ["Light novels", /light novel/i],
  ["Graphic novels", /graphic novel|romance gráfico/i],
  ["HQs", /comic (book|strip)s?|comics\b|quadrinhos/i],
  ["Romantasia", /romantasy|romantasia|romantic fantasy/i],
  ["Autobiografia", /autobiogra|memoir|memórias/i],
  ["Biografia", /(?<!auto)biogra(ph|f)/i],
  ["Distopia", /d[iy]stopi/i],
  ["Ficção científica", /science fiction|ficção científica/i],
  ["Fantasia", /fantasy|fantasia/i],
  ["Terror", /horror|terror\b/i],
  ["Policial", /detective|police|policial|crime fiction/i],
  ["Mistério", /myster(y|ies)|mistério/i],
  ["Suspense", /suspense|thriller/i],
  ["Young Adult", /young adult|juvenile fiction|infantojuvenil|juvenil/i],
  ["New Adult", /new adult/i],
  ["LGBTQIA+", /lgbt|\bgay\b|lesbian|queer|homosexual/i],
  ["Poesia", /\bpoe(try|ms?)\b|poesia|poemas/i],
  ["Literatura brasileira", /brazilian (fiction|literature|poetry)|literatura brasileira/i],
  ["Negócios", /business|entrepreneur|management|negócios|empreended/i],
  ["Finanças", /personal finance|investment|investing|finanças/i],
  ["Desenvolvimento pessoal", /self-help|self-actualization|success\b|autoajuda/i],
  ["Filosofia", /philosoph|filosof/i],
  ["Religião", /religio|christian|theology|spiritual|religiã/i],
  ["História", /\bhistory\b|história d[aeo]/i],
  ["Romance", /love stor|romance fiction|fiction, romance|romantic|romântic/i],
  ["Aventura", /adventure|aventura/i],
  ["Comédia", /humor|comed/i],
  ["Drama", /\bdrama/i],
  ["Literatura clássica", /classic literature|fiction, classics|literatura clássica/i],
];
export const bookGenresFrom = (text: string, max = 5) =>
  BOOK_WORDS.filter(([, re]) => re.test(text))
    .map(([g]) => g)
    .slice(0, max);

// ---- text ----------------------------------------------------------------------------------

const list = new Intl.ListFormat("pt-BR", { type: "conjunction" });
export const authorsText = (authors: string[]) => list.format(authors);
/** "2019", or "3 de maio de 2019" when the source knows the day. */
export const publishedText = (p: string) =>
  p.length === 4
    ? p
    : new Date(`${p}T12:00:00Z`).toLocaleDateString("pt-BR", {
        dateStyle: "long",
        timeZone: "UTC",
      });
export const sagaText = (b: Pick<Book, "saga" | "saga_order">) =>
  b.saga
    ? b.saga_order != null
      ? `${b.saga}, livro ${Number(b.saga_order).toLocaleString("pt-BR")}`
      : b.saga
    : null;
export const sourceLink = (key: string) =>
  key.startsWith("g:")
    ? { name: "Google Books", url: `https://books.google.com.br/books?id=${key.slice(2)}` }
    : key.endsWith("W")
      ? { name: "Open Library", url: `https://openlibrary.org/works/${key}` }
      : { name: "Open Library", url: `https://openlibrary.org/books/${key}` };

/** How far a reading is, 0–100, from whatever was filled in. */
export function percentOf(
  r: Pick<Reading, "format" | "page" | "pages" | "minutes" | "minutes_total" | "percent">,
): number | null {
  const [at, of] = r.format === "audio" ? [r.minutes, r.minutes_total] : [r.page, r.pages];
  if (at != null && of) return Math.min(100, Math.round((at / of) * 100));
  return r.percent;
}
/** "120 de 400 páginas", "1h20 de 9h" or "30%". */
export function progressText(r: Reading): string | null {
  const time = (m: number) =>
    m < 60 ? `${m}min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
  if (r.format === "audio" && r.minutes != null)
    return r.minutes_total ? `${time(r.minutes)} de ${time(r.minutes_total)}` : time(r.minutes);
  if (r.format !== "audio" && r.page != null)
    return r.pages ? `página ${r.page} de ${r.pages}` : `página ${r.page}`;
  return r.percent != null ? `${r.percent}%` : null;
}

// ---- queries -------------------------------------------------------------------------------

const open = (table: string) => (supabase as unknown as { from: From }).from(table);
const PAGE = 1000;

/** Every book of the catalog by title id, or null while the tables don't exist. */
export const booksQuery = queryOptions({
  queryKey: ["books"],
  staleTime: 5 * 60_000,
  queryFn: async (): Promise<Map<string, Book> | null> => {
    const all: Book[] = [];
    for (;;) {
      const r = await open("books")
        .select("*")
        .order("title_id", { ascending: true })
        .range(all.length, all.length + PAGE - 1);
      if (missing(r.error)) return null;
      if (r.error) throw new Error(r.error.message);
      const rows = r.data as Book[];
      all.push(...rows);
      if (rows.length < PAGE) break;
    }
    return new Map(all.map((b) => [b.title_id, b]));
  },
});

const br = (e: Edition) => (e.isbn13?.match(/^978(85|65)/) ? 0 : e.language === "por" ? 1 : 2);
export const editionsQuery = (titleId: string) =>
  queryOptions({
    queryKey: ["books", "editions", titleId],
    queryFn: async (): Promise<Edition[]> => {
      const r = await open("book_editions").select("*").eq("title_id", titleId);
      if (missing(r.error)) return [];
      if (r.error) throw new Error(r.error.message);
      // Brazilian editions first, then the newest.
      return (r.data as Edition[]).sort(
        (a, b) => br(a) - br(b) || (b.published ?? "").localeCompare(a.published ?? ""),
      );
    },
  });
