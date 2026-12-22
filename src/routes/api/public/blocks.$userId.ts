import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/blocks/$userId")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "unblockUser",
        input: z.object({ userId: z.uuid() }),
        output: z.object({ blocked: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("user_blocks")
            .delete()
            .eq("blocker_id", userId)
            .eq("blocked_id", input.userId);
          if (error) throw error;
          return { blocked: false };
        },
      }),
    ),
  },
});
