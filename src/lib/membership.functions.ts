import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Medal } from "./competition";
import type { ScreenKind as Kind } from "./db";
import { LIST_MIN, membershipOf, type Membership } from "./membership";
import { check, hiddenFrom, missing, openDb, type From } from "./people-db";

const PAGE = 1000;

/** Every row of the person in a table; none while the table doesn't exist. */
async function rowsOf<T>(from: From, table: string, cols: string, userId: string, order: string[]) {
  const rows: T[] = [];
  for (let i = 0; ; i += PAGE) {
    let q = from(table).select(cols).eq("user_id", userId);
    for (const col of order) q = q.order(col, { ascending: true });
    const r = await q.range(i, i + PAGE - 1);
    if (missing(r.error)) return [];
    const page = check<T[]>(r);
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

/**
 * Carteirinha Lorebox. Null when the viewer can't see the profile. Only the owner gets the
 * details: they count private lists too.
 */
export const membership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(
    async ({
      data: { userId },
      context,
    }): Promise<{ xp: number; details: Omit<Membership, "xp"> | null } | null> => {
      const from = await openDb();
      const own = userId === context.userId;
      if (!own && (await hiddenFrom(from, context.userId)).has(userId)) return null;
      type Made = { created_at: string };
      const [
        library,
        log,
        lists,
        tiers,
        posts,
        onPosts,
        onEpisodes,
        onTiers,
        onActivities,
        results,
        champions,
        events,
      ] = await Promise.all([
        rowsOf<{
          status: string | null;
          rating: number | null;
          titles: { kind: Kind; genres: string[] | null } | null;
        }>(from, "library_entries", "status, rating, titles(kind, genres)", userId, ["id"]),
        rowsOf<{ season: number }>(from, "watch_log", "season", userId, [
          "month",
          "title_id",
          "season",
          "episode",
        ]),
        rowsOf<Made & { list_items: { count: number }[] }>(
          from,
          "lists",
          "created_at, list_items(count)",
          userId,
          ["id"],
        ),
        rowsOf<Made>(from, "tier_lists", "created_at", userId, ["id"]),
        rowsOf<Made & { is_review: boolean }>(from, "posts", "created_at, is_review", userId, [
          "id",
        ]),
        rowsOf<Made>(from, "comments", "created_at", userId, ["id"]),
        rowsOf<Made>(from, "episode_comments", "created_at", userId, ["id"]),
        rowsOf<Made>(from, "tier_list_comments", "created_at", userId, ["id"]),
        rowsOf<Made>(from, "activity_comments", "created_at", userId, ["id"]),
        rowsOf<{ medals: Medal[] }>(from, "competition_results", "medals", userId, ["month"]),
        rowsOf<Pick<Medal, "place">>(from, "competition_champions", "place", userId, [
          "period",
          "category",
        ]),
        rowsOf<{ year: number }>(from, "event_medals", "year", userId, ["event", "year"]),
      ]);
      const at = (rows: Made[]) => rows.map((r) => r.created_at);
      const { xp, ...details } = membershipOf({
        library: library.flatMap(({ status, rating, titles }) =>
          titles ? [{ status, rating, kind: titles.kind, genres: titles.genres ?? [] }] : [],
        ),
        episodes: log.filter((r) => r.season > 0).length,
        lists: at(lists.filter((l) => (l.list_items[0]?.count ?? 0) >= LIST_MIN)),
        tierLists: at(tiers),
        reviews: at(posts.filter((p) => p.is_review)),
        posts: at(posts.filter((p) => !p.is_review)),
        comments: at([...onPosts, ...onEpisodes, ...onTiers, ...onActivities]),
        medals: [
          ...results.flatMap((r) => r.medals),
          ...champions,
          ...events.map(() => ({ place: 1 as const })),
        ],
      });
      return { xp, details: own ? details : null };
    },
  );
