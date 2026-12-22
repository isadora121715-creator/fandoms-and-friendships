import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Person, toPerson } from "@/lib/api-schemas/social";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/blocks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBlockedUsers",
        output: z.object({ users: z.array(Person) }),
        handler: async ({ supabase, userId }) => {
          const blocks = await supabase
            .from("user_blocks")
            .select("blocked_id")
            .eq("blocker_id", userId)
            .order("created_at", { ascending: false });
          if (blocks.error) throw blocks.error;
          const ids = blocks.data.map((row) => row.blocked_id);
          if (ids.length === 0) return { users: [] };
          const { data, error } = await supabase
            .from("profiles")
            .select("id, username, display_name, avatar_hue")
            .in("id", ids);
          if (error) throw error;
          const byId = new Map(data.map((row) => [row.id, row]));
          return { users: ids.flatMap((id) => (byId.has(id) ? [toPerson(byId.get(id)!)] : [])) };
        },
      }),
      apiPost({
        name: "blockUser",
        input: z.object({ userId: z.uuid() }),
        output: z.object({ blocked: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(400, "You cannot block yourself");
          const { error } = await supabase
            .from("user_blocks")
            .upsert(
              { blocker_id: userId, blocked_id: input.userId },
              { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true },
            );
          if (error) throw error;
          // Blocking also ends the follow in both directions the caller controls.
          await supabase.from("follows").delete().eq("follower_id", userId).eq("following_id", input.userId);
          return { blocked: true };
        },
      }),
    ),
  },
});
