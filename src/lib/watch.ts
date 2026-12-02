import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * How many times someone watched an episode (or a film) lives in episode_ratings.watch_count.
 * That column is added through Lovable; until it exists the counter stays hidden and the app
 * behaves as before. Films use one fixed slot of the table: season 1, episode 1.
 */
export const FILM_SLOT = { season: 1, episode: 1 } as const;

// Typed loosely on purpose: generated types only gain watch_count once Lovable adds the column.
type Untyped = {
  select: (cols: string) => Untyped;
  limit: (n: number) => Promise<{ error: { code?: string } | null }>;
  match: (m: Record<string, unknown>) => Untyped;
  maybeSingle: () => Promise<{ data: { watch_count?: number } | null; error: unknown }>;
  upsert: (
    row: Record<string, unknown>,
    opts: { onConflict: string },
  ) => Promise<{ error: { message: string } | null }>;
};
const table = () => supabase.from("episode_ratings") as unknown as Untyped;

/** True once the watch_count column exists in the database. */
export function useWatchSupport() {
  const { data } = useQuery({
    queryKey: ["watch-count-support"],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { error } = await table().select("watch_count").limit(1);
      return !error;
    },
  });
  return data === true;
}

/** Saves how many times one episode (or the film slot) was watched. */
export async function saveWatchCount(
  userId: string,
  titleId: string,
  season: number,
  episode: number,
  count: number,
) {
  const { error } = await table().upsert(
    {
      user_id: userId,
      title_id: titleId,
      season,
      episode,
      watch_count: Math.max(0, Math.min(999, count)),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,title_id,season,episode" },
  );
  if (error) throw new Error(error.message);
}

/** Times the person watched this film (0 when never recorded). */
export function useFilmWatches(userId: string, titleId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["film-watches", userId, titleId],
    enabled,
    queryFn: async () => {
      const { data } = await table()
        .select("watch_count")
        .match({ user_id: userId, title_id: titleId, ...FILM_SLOT })
        .maybeSingle();
      return data?.watch_count ?? 0;
    },
  });
}

/** "2x", "3x"… — nothing for a single watch. */
export const timesLabel = (n: number) => (n >= 2 ? `${n}x` : "");
