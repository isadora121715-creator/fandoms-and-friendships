import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { LibraryItem } from "@/lib/api-schemas/library";
import { toIso } from "@/lib/api-schemas/social";
import { toTitleCard } from "@/lib/api-schemas/title";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { TITLE_IMAGES } from "@/lib/catalog-images";

type Row = {
  status: string | null;
  rating: number | null;
  favorite: boolean;
  updated_at: string;
  titles: {
    id: string;
    name: string;
    kind: string;
    year: number | null;
    genres: string[] | null;
    hue: number | null;
  } | null;
};

export const Route = createFileRoute("/api/public/library")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLibrary",
        output: z.object({ items: z.array(LibraryItem) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("library_entries")
            .select("status, rating, favorite, updated_at, titles(id, name, kind, year, genres, hue)")
            .eq("user_id", userId)
            .order("updated_at", { ascending: false })
            .order("id")
            .limit(1000);
          if (error) throw error;
          return {
            items: (data as unknown as Row[]).flatMap((row) =>
              row.titles
                ? [
                    {
                      status: row.status,
                      rating: row.rating === null ? null : Number(row.rating),
                      favorite: row.favorite,
                      updatedAt: toIso(row.updated_at),
                      title: toTitleCard(row.titles, TITLE_IMAGES[row.titles.id] ?? null),
                    },
                  ]
                : [],
            ),
          };
        },
      }),
    ),
  },
});
