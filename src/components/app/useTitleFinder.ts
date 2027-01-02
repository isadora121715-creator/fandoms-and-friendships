import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { importTitle, searchWeb } from "@/lib/catalog.functions";
import { searchOpenLibrary, type FoundBook } from "@/lib/book-lookup";
import { authorsText, booksQuery, isbnOf, sameBook } from "@/lib/books";
import { importBook, searchBooks } from "@/lib/books.functions";
import { slugify, titlesQuery, type Kind, type ScreenKind, type Title } from "@/lib/db";
import { findCharacters, searchTitlesOnWeb, type Character } from "@/lib/lookup";
import { supabase } from "@/integrations/supabase/client";
import { rememberCover } from "./useCover";

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** `pageTitle` is the Wikipedia page, or the key of a book in its source. */
export type FoundTitle = {
  pageTitle: string;
  name: string;
  description: string;
  kind: Kind;
  cover?: string | null;
};

/** Characters to choose from: a book lists its own, the others are looked up. */
export async function charactersOf(t: Title): Promise<Character[]> {
  if (t.kind !== "livro")
    return findCharacters({ name: t.name, kind: t.kind as ScreenKind, year: t.year });
  const { data } = await supabase
    .from("books" as "titles")
    .select("*")
    .eq("title_id" as "id", t.id);
  const book = data?.[0] as unknown as { characters: string[] } | undefined;
  return (book?.characters ?? []).map((name) => ({
    id: `livro-${slugify(name)}`,
    name,
    image: null,
  }));
}

/** Catalog titles whose name (or author, for books) has the typed text, ignoring accents and punctuation. */
export function matchByName(titles: Title[], q: string, kind?: Kind) {
  const want = slugify(q);
  if (!want) return [];
  const rank = (t: Title) => {
    const n = slugify(t.name);
    return n === want ? 0 : n.startsWith(want) ? 1 : n.includes(want) ? 2 : 3;
  };
  return titles
    .filter(
      (t) =>
        (!kind || t.kind === kind) &&
        (slugify(t.name).includes(want) || (t.kind === "livro" && slugify(t.info).includes(want))),
    )
    .sort((a, b) => rank(a) - rank(b));
}

/** Books from Open Library (browser first, server as a backup) and, when it has a key, Google Books. */
async function findBooks(q: string): Promise<FoundBook[]> {
  const google = searchBooks({ data: { q, googleOnly: true } }).catch(() => []);
  const ol = await searchOpenLibrary(q).catch(() => searchBooks({ data: { q } }));
  const isbn = isbnOf(q);
  // One line per work: Google lists every edition as another book.
  const out: FoundBook[] = [];
  for (const b of [...ol, ...(await google)]) {
    const known = out.map((x) => ({ id: x.key, name: x.name, original: null, authors: x.authors }));
    if (!isbn && sameBook(known, { name: b.name, original: null, authors: b.authors })) continue;
    if (isbn && out.length) break;
    out.push(b);
  }
  return out;
}

/** Books listed next to the other kinds, when the search is for anything. */
const FEW_BOOKS = 4;

/**
 * Titles that match the typed name but aren't in the catalog yet. Browser first (no
 * shared-server rate limits), server as a backup.
 */
export function useNewTitles(q: string, kind?: Kind, enabled = true) {
  const typed = q.trim().slice(0, 100);
  const dq = useDebounced(typed, 450);
  const { data: catalog } = useQuery({ ...titlesQuery, enabled });
  const { data: books } = useQuery({ ...booksQuery, enabled });
  const on = enabled && typed.length >= 2;
  const isbn = isbnOf(typed);
  const askScreen = on && kind !== "livro" && !isbn;
  const askBooks = on && !!books && (!kind || kind === "livro");
  const options = {
    staleTime: 10 * 60_000,
    // The sources may refuse for a few seconds when they get many requests.
    retry: 2,
    retryDelay: (n: number) => 2000 * (n + 1),
  };
  const screen = useQuery({
    ...options,
    queryKey: ["web-search", kind ?? "all", dq],
    enabled: askScreen && dq.length >= 2,
    queryFn: () => {
      const k = kind as ScreenKind | undefined;
      return searchTitlesOnWeb(dq, k).catch(() =>
        searchWeb({ data: k ? { q: dq, kind: k } : { q: dq } }),
      );
    },
  });
  const shelf = useQuery({
    ...options,
    queryKey: ["web-search", "livro", dq],
    enabled: askBooks && dq.length >= 2,
    queryFn: () => findBooks(dq),
  });
  const known = new Set((catalog ?? []).map((t) => `${t.kind}:${slugify(t.name)}`));
  const here: Title[] = [];
  const found: FoundTitle[] = askScreen
    ? (screen.data ?? []).filter((r) => !known.has(`${r.kind}:${slugify(r.name)}`))
    : [];
  if (askBooks && shelf.data && catalog) {
    const mine = [...books.values()].map((b) => ({
      id: b.title_id,
      name: catalog.find((t) => t.id === b.title_id)?.name ?? "",
      original: b.original_title,
      authors: b.authors,
    }));
    const byWork = new Map([...books.values()].map((b) => [b.work_key, b.title_id]));
    const news: FoundTitle[] = [];
    for (const b of shelf.data) {
      const id =
        byWork.get(b.key.split("/")[0]!) ??
        sameBook(mine, { name: b.name, original: null, authors: b.authors })?.id;
      const t = id && catalog.find((x) => x.id === id);
      if (t) here.push(t);
      else
        news.push({
          pageTitle: b.key,
          name: b.name,
          description: [authorsText(b.authors), b.publisher, b.year || null]
            .filter(Boolean)
            .join(" · "),
          kind: "livro",
          cover: b.cover,
        });
    }
    found.push(...(kind ? news : news.slice(0, FEW_BOOKS)));
  }
  const asked = [...(askScreen ? [screen] : []), ...(askBooks ? [shelf] : [])];
  return {
    found: on && catalog ? found : [],
    /** Books of the catalog found by something else than their name: an ISBN, the original title. */
    here,
    searching: on && (asked.some((x) => x.isFetching) || dq !== typed),
    failed: on && asked.length > 0 && asked.every((x) => x.isError),
  };
}

/** Puts a found title in the catalog (name, year, genres, synopsis, cover) and hands it over. */
export function useImportTitle(onReady: (t: Title) => void) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (r: FoundTitle): Promise<Title> => {
      const { id, cover } =
        r.kind === "livro"
          ? await importBook({ data: { key: r.pageTitle } })
          : await importTitle({ data: { pageTitle: r.pageTitle, kind: r.kind } });
      if (r.kind === "livro") await qc.invalidateQueries({ queryKey: ["books"] });
      else rememberCover(qc, id, cover);
      const titles = await qc.fetchQuery({ ...titlesQuery, staleTime: 0 });
      const t = titles.find((x) => x.id === id);
      if (!t) throw new Error("Não deu para adicionar esse título agora. Tente de novo.");
      return t;
    },
    onSuccess: onReady,
    onError: (e) => toast.error(e.message),
  });
  return {
    add: (r: FoundTitle) => m.mutate(r),
    adding: m.isPending ? (m.variables?.pageTitle ?? null) : null,
  };
}
