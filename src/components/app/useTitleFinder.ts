import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { importTitle, searchWeb } from "@/lib/catalog.functions";
import { slugify, titlesQuery, type Kind, type Title } from "@/lib/db";
import { searchTitlesOnWeb, type FoundTitle } from "@/lib/lookup";
import { rememberCover } from "./useCover";

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Catalog titles whose name has the typed text, ignoring accents and punctuation. */
export function matchByName(titles: Title[], q: string, kind?: Kind) {
  const want = slugify(q);
  if (!want) return [];
  const rank = (t: Title) => {
    const n = slugify(t.name);
    return n === want ? 0 : n.startsWith(want) ? 1 : 2;
  };
  return titles
    .filter((t) => (!kind || t.kind === kind) && slugify(t.name).includes(want))
    .sort((a, b) => rank(a) - rank(b));
}

/**
 * Titles that match the typed name but aren't in the catalog yet. Browser first (no
 * shared-server rate limits), server as a backup.
 */
export function useNewTitles(q: string, kind?: Kind, enabled = true) {
  const typed = q.trim().slice(0, 100);
  const dq = useDebounced(typed, 450);
  const { data: catalog } = useQuery({ ...titlesQuery, enabled });
  const on = enabled && typed.length >= 2;
  const { data, isFetching, isError } = useQuery({
    queryKey: ["web-search", kind ?? "all", dq],
    enabled: on && dq.length >= 2,
    staleTime: 10 * 60_000,
    // Wikipedia may refuse for a few seconds when it gets many requests.
    retry: 2,
    retryDelay: (n) => 2000 * (n + 1),
    queryFn: () =>
      searchTitlesOnWeb(dq, kind).catch(() =>
        searchWeb({ data: kind ? { q: dq, kind } : { q: dq } }),
      ),
  });
  const known = new Set((catalog ?? []).map((t) => `${t.kind}:${slugify(t.name)}`));
  return {
    found:
      on && catalog ? (data ?? []).filter((r) => !known.has(`${r.kind}:${slugify(r.name)}`)) : [],
    searching: on && (isFetching || dq !== typed),
    failed: on && isError,
  };
}

/** Puts a found title in the catalog (name, year, genres, synopsis, cover) and hands it over. */
export function useImportTitle(onReady: (t: Title) => void) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (r: FoundTitle): Promise<Title> => {
      const { id, cover } = await importTitle({ data: { pageTitle: r.pageTitle, kind: r.kind } });
      rememberCover(qc, id, cover);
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
