import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { TitleDetail, toTitleCard } from "@/lib/api-schemas/title";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { TITLE_IMAGES } from "@/lib/catalog-images";

export const Route = createFileRoute("/api/public/titles/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getTitle",
        public: true,
        input: z.object({ id: z.string().min(1).max(200) }),
        output: TitleDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("titles")
            .select("id, name, kind, year, genres, hue, synopsis, info")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Title not found");
          return {
            ...toTitleCard(data, TITLE_IMAGES[data.id] ?? null),
            synopsis: data.synopsis ?? "",
            info: data.info ?? "",
          };
        },
      }),
    ),
  },
});
