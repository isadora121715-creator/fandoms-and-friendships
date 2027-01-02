import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { tasteOf } from "@/lib/clerk";
import { libraryQuery, meQuery, must, type LibEntry, type Title } from "@/lib/db";
import { notOutYet } from "@/lib/releases";
import type { ShelfData } from "@/lib/shelves";

const SHOWN = 20;
/** A whole saga would take the shelf for itself. */
const PER_AUTHOR = 2;
/** A shelf with one or two books says nothing. */
const ENOUGH = 3;

/** Books in the most libraries; the ones people only want to read count too. */
export function popularBooks(books: Title[], owned: string[]): Title[] {
  const n = new Map<string, number>();
  owned.forEach((id) => n.set(id, (n.get(id) ?? 0) + 1));
  return books
    .filter((t) => n.has(t.id))
    .sort((a, b) => n.get(b.id)! - n.get(a.id)! || a.name.localeCompare(b.name))
    .slice(0, SHOWN);
}

/** Books not read yet, by the genres of what the person liked: films, series and games included. */
export function booksForYou(books: Title[], lib: LibEntry[]): Title[] {
  const mine = new Set(lib.map((l) => l.title_id));
  const taste = tasteOf(lib);
  const fit = (t: Title) => t.genres.reduce((n, g) => n + (taste.get(g) ?? 0), 0);
  const byAuthor = new Map<string, number>();
  return books
    .filter((t) => !mine.has(t.id) && !notOutYet(t) && fit(t) > 0)
    .sort((a, b) => fit(b) - fit(a) || a.name.localeCompare(b.name))
    .filter((t) => {
      const n = (byAuthor.get(t.info) ?? 0) + 1;
      byAuthor.set(t.info, n);
      return n <= PER_AUTHOR;
    })
    .slice(0, SHOWN);
}

/** The two shelves of the book store that depend on people. */
export function useBookShelves(books: Title[], enabled: boolean): ShelfData[] {
  const { data: me } = useQuery({ ...meQuery, enabled });
  const { data: lib } = useQuery({ ...libraryQuery(me?.id ?? ""), enabled: enabled && !!me });
  const { data: owned } = useQuery({
    queryKey: ["library", "popular-books"],
    enabled,
    queryFn: async () =>
      // The database already leaves out people who keep their library private.
      must(
        await supabase
          .from("library_entries")
          .select("title_id, titles!inner(kind)")
          .eq("titles.kind", "livro")
          .order("updated_at", { ascending: false })
          .limit(1000),
      ).map((l) => l.title_id),
  });
  return useMemo(() => {
    if (!enabled) return [];
    return [
      { name: "Recomendados para você", titles: booksForYou(books, lib ?? []) },
      { name: "Populares no Lorebox", titles: popularBooks(books, owned ?? []) },
    ]
      .filter((s) => s.titles.length >= ENOUGH)
      .map((s) => ({ ...s, genre: null, total: s.titles.length }));
  }, [enabled, books, lib, owned]);
}
