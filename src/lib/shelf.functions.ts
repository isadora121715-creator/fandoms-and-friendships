import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SHELF_GENRES } from "./genres";
import { check, openDb } from "./people-db";

/**
 * Which genre shelves a title sits on. The catalog is shared, so anyone may only add a title to
 * a known genre; taking it off a shelf is up to moderators.
 */
const MAX_GENRES = 10;
const genre = z.string().refine((g) => SHELF_GENRES.includes(g), "Gênero desconhecido.");
const titleId = z.string().min(1).max(200);

async function genresOf(from: Awaited<ReturnType<typeof openDb>>, id: string) {
  const t = check<{ genres: string[] | null } | null>(
    await from("titles").select("genres").eq("id", id).maybeSingle(),
  );
  if (!t) throw new Error("Título não encontrado.");
  return t.genres ?? [];
}

export const setTitleGenre = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ titleId, genre, on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const now = await genresOf(from, data.titleId);
    if (now.includes(data.genre) === data.on) return { ok: true };
    if (!data.on) {
      const mod = await from("moderators")
        .select("user_id")
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!mod.data) throw new Error("Só a moderação pode tirar um título de um gênero.");
    } else if (now.length >= MAX_GENRES)
      throw new Error(`Um título pode ter no máximo ${MAX_GENRES} gêneros.`);
    const genres = data.on ? [...now, data.genre] : now.filter((g) => g !== data.genre);
    check(await from("titles").update({ genres }).eq("id", data.titleId));
    return { ok: true };
  });

/** Files a title that has no genre yet. Never touches one that already has. */
export const fillGenres = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ titleId, genres: z.array(genre).min(1).max(6) }).parse(d))
  .handler(async ({ data }) => {
    const from = await openDb();
    if ((await genresOf(from, data.titleId)).length) return { filled: false };
    check(
      await from("titles")
        .update({ genres: [...new Set(data.genres)] })
        .eq("id", data.titleId),
    );
    return { filled: true };
  });
