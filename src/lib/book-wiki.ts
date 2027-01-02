/** What the Portuguese Wikipedia and Wikidata know about a book. */
const UA = { headers: { "User-Agent": "LoreboxCatalog/1.0" } };
const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const IS_BOOK =
  /\blivros?\b|romance|novela|conto|poe(ma|sia)|mang[áa]|quadrinhos|banda desenhada|light novel|ensaio|biogr|memórias|coletânea|tratado|peça de teatro/i;
const IS_OTHER =
  /(?<!\p{L})(é|foi) (um|uma) (filme|longa|minissérie|telenovela|série de televisão|jogo|álbum|canção|escritor|escritora|autor|autora)/iu;

export type WikiBookPage = {
  title: string;
  description?: string;
  extract?: string;
  pageprops?: { disambiguation?: string; wikibase_item?: string };
};
/** The page about this book: right name, its author mentioned, and a book rather than its film. */
export function pickBookPage(
  pages: WikiBookPage[],
  b: { name: string; original: string | null; authors: string[] },
): WikiBookPage | null {
  const names = [b.name, b.original ?? ""].map(plain).filter(Boolean);
  const who = b.authors.map((a) => plain(a).split(" ").at(-1)!).filter(Boolean);
  return (
    pages.find((p) => {
      const start = (p.extract ?? "").slice(0, 400);
      const text = `${p.description ?? ""} ${start}`;
      const title = plain(p.title.replace(/\s*\([^)]*\)\s*$/, ""));
      return (
        !p.pageprops?.disambiguation &&
        (names.includes(title) || names.some((n) => plain(start.slice(0, 160)).includes(n))) &&
        who.some((w) => plain(`${text} ${p.extract ?? ""}`).includes(w)) &&
        IS_BOOK.test(text) &&
        !IS_OTHER.test(start)
      );
    }) ?? null
  );
}

export async function wikiBook(b: { name: string; original: string | null; authors: string[] }) {
  const u = new URL("https://pt.wikipedia.org/w/api.php");
  Object.entries({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrsearch: `${b.name} ${b.authors[0] ?? ""}`,
    gsrlimit: "6",
    prop: "description|pageprops|extracts",
    exintro: "1",
    explaintext: "1",
    exlimit: "6",
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u, { ...UA, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) return null;
  const pages =
    ((await res.json()) as { query?: { pages?: (WikiBookPage & { index: number })[] } }).query
      ?.pages ?? [];
  const page = pickBookPage(
    pages.sort((x, y) => x.index - y.index),
    b,
  );
  return page
    ? {
        qid: page.pageprops?.wikibase_item ?? null,
        description: page.description ?? "",
        extract: (page.extract ?? "").replace(/\s+/g, " ").trim(),
      }
    : null;
}
