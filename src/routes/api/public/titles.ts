import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { TitleCard, toTitleCard } from "@/lib/api-schemas/title";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { TITLE_IMAGES } from "@/lib/catalog-images";

export const Route = createFileRoute("/api/public/titles")({
  server: {
    handlers: apiHandlers(
      // The catalog is public on the website too (titles are readable without an account).
      apiGet({
        name: "listTitles",
        public: true,
        input: z.object({
          kind: z.enum(["jogo", "serie", "filme"]),
          q: z.string().trim().max(80).optional(),
        }),
        output: z.object({ titles: z.array(TitleCard) }),
        handler: async ({ input, supabase }) => {
          let query = supabase
            .from("titles")
            .select("id, name, kind, year, genres, hue")
            .eq("kind", input.kind)
            .order("name")
            .order("id")
            .limit(500);
          if (input.q) query = query.ilike("name", `%${input.q.replace(/[%_\\]/g, "\\$&")}%`);
          const { data, error } = await query;
          if (error) throw error;
          return { titles: data.map((row) => toTitleCard(row, TITLE_IMAGES[row.id] ?? null)) };
        },
      }),
    ),
  },
});
