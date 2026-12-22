import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/posts/$id/report")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportPost",
        input: z.object({ id: z.uuid(), reason: z.string().trim().min(1).max(500) }),
        output: z.object({ reported: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const post = await supabase.from("posts").select("id, user_id").eq("id", input.id).maybeSingle();
          if (post.error) throw post.error;
          if (!post.data) throw apiError(404, "Post not found");
          const { error } = await supabase.from("content_reports").insert({
            reporter_id: userId,
            post_id: post.data.id,
            reported_user_id: post.data.user_id,
            reason: input.reason,
          });
          if (error) throw error;
          return { reported: true };
        },
      }),
    ),
  },
});
