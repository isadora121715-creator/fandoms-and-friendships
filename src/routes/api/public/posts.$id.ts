import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/posts/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deletePost",
        input: z.object({ id: z.uuid() }),
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("posts")
            .delete()
            .eq("id", input.id)
            .eq("user_id", userId)
            .select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Post not found");
          return { deleted: true };
        },
      }),
    ),
  },
});
