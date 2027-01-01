import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { every } from "./competition-db";
import { hiddenFrom, openDb } from "./people-db";

/**
 * Numbers of the communities. A community is a genre: its members are who has it among their
 * favorite genres (that is what "Acompanhar" changes) and its discussions are the posts about its
 * titles.
 */
export type CommunityNumbers = {
  members: Record<string, number>;
  discussions: Record<string, number>;
};

export function countCommunities(
  people: { genres: string[] }[],
  posts: { user_id: string; titles: { genres: string[] } | null }[],
  hidden: Set<string>,
): CommunityNumbers {
  const tally = (lists: string[][]) => {
    const n: Record<string, number> = {};
    for (const list of lists) for (const g of new Set(list)) n[g] = (n[g] ?? 0) + 1;
    return n;
  };
  return {
    members: tally(people.map((p) => p.genres)),
    discussions: tally(
      posts.filter((p) => !hidden.has(p.user_id)).map((p) => p.titles?.genres ?? []),
    ),
  };
}

export const communityNumbers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CommunityNumbers> => {
    const from = await openDb();
    const [people, posts, hidden] = await Promise.all([
      every<{ genres: string[] }>(() => from("profiles").select("genres"), ["id"]),
      every<{ user_id: string; titles: { genres: string[] } | null }>(
        () => from("posts").select("user_id, titles!inner(genres)"),
        ["id"],
      ),
      hiddenFrom(from, context.userId),
    ]);
    return countCommunities(people, posts, hidden);
  });
