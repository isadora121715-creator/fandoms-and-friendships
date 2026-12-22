import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { FeedPost, toIso, toPerson } from "@/lib/api-schemas/social";
import { toTitleCard } from "@/lib/api-schemas/title";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { TITLE_IMAGES } from "@/lib/catalog-images";

const POST_SELECT =
  "id, user_id, body, rating, spoiler, is_review, created_at, profiles(id, username, display_name, avatar_hue), titles(id, name, kind, year, genres, hue), post_likes(user_id), comments(count)";

type PostRow = {
  id: string;
  user_id: string;
  body: string;
  rating: number | null;
  spoiler: boolean;
  is_review: boolean;
  created_at: string;
  profiles: { id: string; username: string; display_name: string; avatar_hue: number | null } | null;
  titles: {
    id: string;
    name: string;
    kind: string;
    year: number | null;
    genres: string[] | null;
    hue: number | null;
  } | null;
  post_likes: { user_id: string }[];
  comments: { count: number }[];
};

function toFeedPost(row: PostRow, userId: string) {
  return {
    id: row.id,
    body: row.body,
    rating: row.rating === null ? null : Number(row.rating),
    spoiler: row.spoiler,
    isReview: row.is_review,
    createdAt: toIso(row.created_at),
    author: toPerson(
      row.profiles ?? { id: row.user_id, username: "conta-removida", display_name: "Conta removida", avatar_hue: 270 },
    ),
    title: row.titles ? toTitleCard(row.titles, TITLE_IMAGES[row.titles.id] ?? null) : null,
    likes: row.post_likes.length,
    liked: row.post_likes.some((like) => like.user_id === userId),
    comments: row.comments[0]?.count ?? 0,
    mine: row.user_id === userId,
  };
}

export const Route = createFileRoute("/api/public/feed")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFeed",
        input: z.object({ scope: z.enum(["todos", "seguindo"]) }),
        output: z.object({ posts: z.array(FeedPost) }),
        handler: async ({ input, supabase, userId }) => {
          // People the caller blocked never appear in their feed.
          const blocks = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId);
          if (blocks.error) throw blocks.error;
          const blocked = blocks.data.map((row) => row.blocked_id);

          let query = supabase
            .from("posts")
            .select(POST_SELECT)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(50);
          if (input.scope === "seguindo") {
            const follows = await supabase.from("follows").select("following_id").eq("follower_id", userId);
            if (follows.error) throw follows.error;
            query = query.in("user_id", [userId, ...follows.data.map((row) => row.following_id)]);
          }
          if (blocked.length > 0) query = query.not("user_id", "in", `(${blocked.join(",")})`);
          const { data, error } = await query;
          if (error) throw error;
          return { posts: (data as unknown as PostRow[]).map((row) => toFeedPost(row, userId)) };
        },
      }),
      apiPost({
        name: "createPost",
        input: z.object({
          body: z.string().trim().min(1).max(2000),
          titleId: z.string().min(1).max(200).optional(),
          spoiler: z.boolean().optional(),
        }),
        output: FeedPost,
        handler: async ({ input, supabase, userId }) => {
          if (input.titleId) {
            const title = await supabase.from("titles").select("id").eq("id", input.titleId).maybeSingle();
            if (title.error) throw title.error;
            if (!title.data) throw apiError(404, "Title not found");
          }
          const { data, error } = await supabase
            .from("posts")
            .insert({
              user_id: userId,
              body: input.body,
              title_id: input.titleId ?? null,
              spoiler: input.spoiler ?? false,
            })
            .select(POST_SELECT)
            .single();
          if (error) throw error;
          return toFeedPost(data as unknown as PostRow, userId);
        },
      }),
    ),
  },
});
