import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Me, toPerson } from "@/lib/api-schemas/social";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";

type Client = Parameters<Parameters<typeof apiGet>[0]["handler"]>[0]["supabase"];

async function loadMe(supabase: Client, userId: string) {
  const profile = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_hue, bio, genres")
    .eq("id", userId)
    .maybeSingle();
  if (profile.error) throw profile.error;
  if (!profile.data) throw apiError(404, "Profile not found");
  const [library, posts, followers, following] = await Promise.all([
    supabase.from("library_entries").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", userId),
    supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", userId),
  ]);
  for (const result of [library, posts, followers, following]) if (result.error) throw result.error;
  return {
    ...toPerson(profile.data),
    bio: profile.data.bio ?? "",
    genres: profile.data.genres ?? [],
    counts: {
      library: library.count ?? 0,
      posts: posts.count ?? 0,
      followers: followers.count ?? 0,
      following: following.count ?? 0,
    },
  };
}

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: Me,
        handler: ({ supabase, userId }) => loadMe(supabase, userId),
      }),
      apiPatch({
        name: "updateMe",
        input: z.object({
          displayName: z.string().trim().min(1).max(40).optional(),
          bio: z.string().trim().max(280).optional(),
        }),
        output: Me,
        handler: async ({ input, supabase, userId }) => {
          const patch = withoutUndefined({ display_name: input.displayName, bio: input.bio });
          if (Object.keys(patch).length > 0) {
            const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
            if (error) throw error;
          }
          return loadMe(supabase, userId);
        },
      }),
      // Deletes the caller's own account; the profile and everything that hangs from it go with it.
      apiDelete({
        name: "deleteAccount",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ userId }) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) throw error;
          return { deleted: true };
        },
      }),
    ),
  },
});
