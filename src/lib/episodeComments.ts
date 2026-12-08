import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { listEpisodeComments } from "./profile.functions";

/**
 * Comments on series episodes live in the episode_comments table, created through Lovable.
 * Until that table exists the comment section stays hidden and nothing else changes.
 */
export type EpisodeComment = {
  id: string;
  user_id: string;
  season: number;
  episode: number;
  body: string;
  created_at: string;
  profiles: {
    username: string;
    display_name: string;
    avatar_hue: number;
    avatar_url: string | null;
  } | null;
};

// Loosely typed on purpose: generated types only gain the table once Lovable creates it.
type Res<T> = Promise<{ data: T | null; error: { code?: string; message: string } | null }>;
type Untyped = {
  select: (cols: string) => Untyped & Res<EpisodeComment[]>;
  eq: (col: string, v: unknown) => Untyped & Res<EpisodeComment[]>;
  order: (col: string, o: { ascending: boolean }) => Untyped & Res<EpisodeComment[]>;
  limit: (n: number) => Res<EpisodeComment[]>;
  insert: (row: Record<string, unknown>) => Res<null>;
  delete: () => Untyped & Res<null>;
};
const table = () => supabase.from("episode_comments" as never) as unknown as Untyped;

const key = (season: number, episode: number) => `${season}:${episode}`;
export const MAX_COMMENT = 1000;

/** Your own comments only (what the table's read policy allows directly). */
async function ownComments(titleId: string) {
  const { data, error } = await table()
    .select(
      "id, user_id, season, episode, body, created_at, profiles(username, display_name, avatar_hue, avatar_url)",
    )
    .eq("title_id", titleId)
    .order("created_at", { ascending: true })
    .limit(1000);
  return error ? null : (data ?? []);
}

/**
 * All episode comments of one series (everyone's), grouped by "season:episode". The shared list
 * comes from the server; if that fails, your own comments are still shown.
 */
export function useEpisodeComments(titleId: string) {
  const query = useQuery({
    queryKey: ["episode-comments", titleId],
    staleTime: 30_000,
    queryFn: async () => {
      let list: EpisodeComment[] | null;
      try {
        const r = await listEpisodeComments({ data: { titleId } });
        list = r.supported ? r.comments : null;
      } catch {
        list = await ownComments(titleId);
      }
      // Table not created yet → comments are simply unavailable.
      if (!list) return { supported: false, byEpisode: new Map<string, EpisodeComment[]>() };
      const byEpisode = new Map<string, EpisodeComment[]>();
      for (const c of list) {
        const k = key(c.season, c.episode);
        byEpisode.set(k, [...(byEpisode.get(k) ?? []), c]);
      }
      return { supported: true, byEpisode };
    },
  });
  return {
    supported: query.data?.supported ?? false,
    loading: query.isLoading,
    of: (season: number, episode: number) => query.data?.byEpisode.get(key(season, episode)) ?? [],
  };
}

export function useCommentActions(titleId: string, userId: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["episode-comments", titleId] });
  const add = useMutation({
    mutationFn: async (c: { season: number; episode: number; body: string }) => {
      const body = c.body.trim().slice(0, MAX_COMMENT);
      if (!body) throw new Error("Escreva um comentário.");
      const { error } = await table().insert({
        user_id: userId,
        title_id: titleId,
        season: c.season,
        episode: c.episode,
        body,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await table().delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: refresh,
  });
  return { add, remove };
}
