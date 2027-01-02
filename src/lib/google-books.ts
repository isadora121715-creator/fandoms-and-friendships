/**
 * Google Books, as a complement: without a key Google answers no request at all, so it only joins
 * in once GOOGLE_BOOKS_API_KEY is saved among the project's secrets. Server only.
 */
import { isbnOf } from "./books";
import { publishedFrom, type EditionFacts, type FoundBook } from "./book-lookup";

const key = () => process.env["GOOGLE_BOOKS_API_KEY"] || null;
export const hasGoogleBooks = () => !!key();

export type Volume = {
  id: string;
  volumeInfo: {
    title: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    description?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    pageCount?: number;
    categories?: string[];
    imageLinks?: { thumbnail?: string };
    language?: string;
  };
  saleInfo?: { isEbook?: boolean };
};
async function ask<R>(path: string, params: Record<string, string>): Promise<R | null> {
  const k = key();
  if (!k) return null;
  const u = new URL(`https://www.googleapis.com/books/v1/${path}`);
  Object.entries({ ...params, country: "BR", key: k }).forEach(([a, b]) =>
    u.searchParams.set(a, b),
  );
  const res = await fetch(u, { signal: AbortSignal.timeout(10_000) });
  return res.ok ? ((await res.json()) as R) : null;
}

const cover = (v: Volume) =>
  v.volumeInfo.imageLinks?.thumbnail?.replace(/^http:/, "https:").replace("&edge=curl", "") ?? null;

export async function searchGoogleBooks(q: string): Promise<FoundBook[]> {
  const isbn = isbnOf(q);
  const r = await ask<{ items?: Volume[] }>("volumes", {
    q: isbn ? `isbn:${isbn}` : q,
    ...(isbn ? {} : { langRestrict: "pt" }),
    printType: "books",
    maxResults: "10",
  });
  return (r?.items ?? [])
    .filter((v) => v.volumeInfo.authors?.length)
    .map((v) => ({
      key: `g:${v.id}`,
      name: v.volumeInfo.title,
      authors: v.volumeInfo.authors!,
      // The date is the edition's: saying it is the work's year would be wrong.
      year: 0,
      publisher: v.volumeInfo.publisher ?? null,
      cover: cover(v),
    }));
}

const LANG: Record<string, string> = { pt: "por", "pt-BR": "por", en: "eng", es: "spa", fr: "fre" };
export async function googleVolume(id: string) {
  const v = await ask<Volume>(`volumes/${encodeURIComponent(id)}`, {});
  if (!v) return null;
  const i = v.volumeInfo;
  const code = (type: string) =>
    isbnOf(i.industryIdentifiers?.find((x) => x.type === type)?.identifier ?? "");
  const lang = LANG[i.language ?? ""] ?? null;
  const edition: EditionFacts = {
    source_key: `g:${v.id}`,
    name: i.title,
    isbn10: code("ISBN_10"),
    isbn13: code("ISBN_13"),
    publisher: i.publisher ?? null,
    published: publishedFrom(i.publishedDate),
    language: lang,
    pages: i.pageCount && i.pageCount <= 20000 ? i.pageCount : null,
    format: v.saleInfo?.isEbook ? "digital" : null,
    cover_url: cover(v),
  };
  return {
    title: i.title,
    authors: i.authors ?? [],
    subjects: (i.categories ?? []).join("; "),
    synopsis: lang === "por" ? (i.description ?? "").replace(/<[^>]+>/g, " ").trim() : "",
    edition,
  };
}
