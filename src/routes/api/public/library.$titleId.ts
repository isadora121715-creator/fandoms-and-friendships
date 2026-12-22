import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { isStatusAllowed, LibraryState, Rating, statusesFor } from "@/lib/api-schemas/library";
import { toIso } from "@/lib/api-schemas/social";
import { apiDelete, apiError, apiGet, apiHandlers, apiPut } from "@/lib/api-route";

type EntryRow = { status: string | null; rating: number | null; favorite: boolean; updated_at: string };

const toEntry = (row: EntryRow) => ({
  status: row.status,
  rating: row.rating === null ? null : Number(row.rating),
  favorite: row.favorite,
  updatedAt: toIso(row.updated_at),
});

const TitleId = z.string().min(1).max(200);

export const Route = createFileRoute("/api/public/library/$titleId")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getLibraryEntry",
        input: z.object({ titleId: TitleId }),
        output: LibraryState,
        handler: async ({ input, supabase, userId }) => {
          const title = await supabase.from("titles").select("kind").eq("id", input.titleId).maybeSingle();
          if (title.error) throw title.error;
          if (!title.data) throw apiError(404, "Title not found");
          const { data, error } = await supabase
            .from("library_entries")
            .select("status, rating, favorite, updated_at")
            .eq("user_id", userId)
            .eq("title_id", input.titleId)
            .maybeSingle();
          if (error) throw error;
          return { entry: data ? toEntry(data) : null, statusOptions: statusesFor(title.data.kind) };
        },
      }),
      // Only the fields sent change; a null clears the status or the rating.
      apiPut({
        name: "saveLibraryEntry",
        input: z.object({
          titleId: TitleId,
          status: z.string().max(40).nullable().optional(),
          rating: Rating.nullable().optional(),
          favorite: z.boolean().optional(),
        }),
        output: LibraryState,
        handler: async ({ input, supabase, userId }) => {
          const title = await supabase.from("titles").select("kind").eq("id", input.titleId).maybeSingle();
          if (title.error) throw title.error;
          if (!title.data) throw apiError(404, "Title not found");
          if (input.status !== undefined && !isStatusAllowed(title.data.kind, input.status)) {
            throw apiError(400, "This status does not fit this kind of title");
          }
          const current = await supabase
            .from("library_entries")
            .select("status, rating, favorite")
            .eq("user_id", userId)
            .eq("title_id", input.titleId)
            .maybeSingle();
          if (current.error) throw current.error;
          const { data, error } = await supabase
            .from("library_entries")
            .upsert(
              {
                user_id: userId,
                title_id: input.titleId,
                status: input.status !== undefined ? input.status : (current.data?.status ?? null),
                rating: input.rating !== undefined ? input.rating : (current.data?.rating ?? null),
                favorite: input.favorite ?? current.data?.favorite ?? false,
                updated_at: new Date().toISOString(),
              },
              { onConflict: "user_id,title_id" },
            )
            .select("status, rating, favorite, updated_at")
            .single();
          if (error) throw error;
          return { entry: toEntry(data), statusOptions: statusesFor(title.data.kind) };
        },
      }),
      apiDelete({
        name: "removeLibraryEntry",
        input: z.object({ titleId: TitleId }),
        output: z.object({ removed: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("library_entries")
            .delete()
            .eq("user_id", userId)
            .eq("title_id", input.titleId);
          if (error) throw error;
          return { removed: true };
        },
      }),
    ),
  },
});
