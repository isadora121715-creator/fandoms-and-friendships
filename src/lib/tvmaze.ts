import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { titleShow } from "./catalog.functions";
import { TITLE_IMAGES } from "./catalog-images";
import type { Title } from "./db";
import { findShow } from "./lookup";
import { NEW_SEASONS, RELEASE_YEAR, todayIso, type Seasons } from "./releases";

/** Seasons, episodes and characters of a series come from TVMaze (public API, CORS-enabled). */
export type Episode = {
  id: number;
  season: number;
  number: number | null;
  name: string;
  airdate: string;
  runtime: number | null;
  image: { medium: string } | null;
};
export type CastMember = {
  person: { id: number; name: string; image: { medium: string } | null };
  character: { id: number; name: string; image: { medium: string } | null };
};

const LS_KEY = "lorebox_tvmaze_show";

function cached(id: string): number | null | undefined {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, number | null>;
    return all[id];
  } catch {
    return undefined;
  }
}
function remember(id: string, showId: number) {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, number | null>;
    localStorage.setItem(LS_KEY, JSON.stringify({ ...all, [id]: showId }));
  } catch {
    /* storage unavailable: looked up again next time */
  }
}

/**
 * TVMaze id for one of our series (null when it can't be matched). Looked up in the browser
 * first, which avoids the rate limits services apply to shared servers; the server is a backup.
 */
export function useShowId(title: { id: string; name: string; year: number } | null) {
  return useQuery({
    queryKey: ["tvmaze-show", title?.id],
    enabled: !!title,
    staleTime: Infinity,
    retry: 1,
    queryFn: async () => {
      const t = title!;
      const hit = cached(t.id);
      if (typeof hit === "number") return hit;
      let showId = (await findShow(t).catch(() => null))?.id ?? null;
      if (!showId) {
        showId = (await titleShow({ data: { id: t.id } }).catch(() => null))?.showId ?? null;
      }
      if (showId) remember(t.id, showId);
      return showId;
    },
  });
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.tvmaze.com${path}`);
  if (!res.ok) throw new Error("Não foi possível carregar os episódios agora.");
  return (await res.json()) as T;
}

export function useEpisodes(showId: number | null | undefined) {
  return useQuery({
    queryKey: ["tvmaze-episodes", showId],
    enabled: !!showId,
    staleTime: 60 * 60_000,
    queryFn: async () =>
      (await get<Episode[]>(`/shows/${showId}/episodes`)).filter((e) => e.number != null),
  });
}

export function useCast(showId: number | null | undefined) {
  return useQuery({
    queryKey: ["tvmaze-cast", showId],
    enabled: !!showId,
    staleTime: 60 * 60_000,
    queryFn: () => get<CastMember[]>(`/shows/${showId}/cast`),
  });
}

type Season = { number: number; premiereDate: string | null };

/**
 * The latest season since RELEASE_YEAR, or the one to come when none is out. Series people added
 * later aren't in NEW_SEASONS, so they are
 * asked on TVMaze (one at a time: it limits requests per visitor).
 */
export function useNewSeasons(titles: Title[] | undefined): Seasons {
  const added = (titles ?? []).filter(
    (t) => t.kind === "serie" && !(t.id in TITLE_IMAGES) && !(t.id in NEW_SEASONS),
  );
  const { data } = useQuery({
    queryKey: ["new-seasons", added.map((t) => t.id).join()],
    enabled: added.length > 0,
    staleTime: Infinity,
    placeholderData: (before: Seasons | undefined) => before,
    queryFn: async () => {
      const found: Seasons = {};
      for (const t of added.slice(-15)) {
        const showId = cached(t.id) ?? (await findShow(t).catch(() => null))?.id;
        if (!showId) continue;
        remember(t.id, showId);
        const seasons = await get<Season[]>(`/shows/${showId}/seasons`).catch(() => []);
        const recent = seasons.filter((s) => (s.premiereDate ?? "") >= String(RELEASE_YEAR));
        const last = recent.filter((s) => s.premiereDate! <= todayIso()).at(-1) ?? recent[0];
        if (last) found[t.id] = { season: last.number, date: last.premiereDate! };
      }
      return found;
    },
  });
  return useMemo(() => ({ ...NEW_SEASONS, ...data }), [data]);
}
