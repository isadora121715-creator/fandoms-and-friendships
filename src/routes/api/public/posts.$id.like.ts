import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPut } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/posts/$id/like")({
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "setPostLike",
        input: z.object({ id: z.uuid(), liked: z.boolean() }),
        output: z.object({ liked: z.boolean(), likes: z.number() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.liked) {
            const { error } = await supabase
              .from("post_likes")
              .upsert({ post_id: input.id, user_id: userId }, { onConflict: "post_id,user_id", ignoreDuplicates: true });
            if (error) throw error;
          } else {
            const { error } = await supabase.from("post_likes").delete().eq("post_id", input.id).eq("user_id", userId);
            if (error) throw error;
          }
          const { count, error } = await supabase
            .from("post_likes")
            .select("user_id", { count: "exact", head: true })
            .eq("post_id", input.id);
          if (error) throw error;
          return { liked: input.liked, likes: count ?? 0 };
        },
      }),
    ),
  },
});
