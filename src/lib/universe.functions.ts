import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { check, hiddenFrom, missing, openDb, rowsOrNone, type From } from "./people-db";
import { BUCKET, decodeDataUrl, ensureBucket, TEN_YEARS } from "./profile.functions";
import { readStyle, styleSchema, type LogEntry, type ProfileStyle } from "./universe";

/**
 * Profile customization. The table (profile_styles) is closed to clients; until it exists
 * everyone has the default look and `supported` is false.
 */
export type Universe = { supported: boolean; style: ProfileStyle; photo: string | null };
type Stored = { data: Record<string, unknown> } | null;

const person = z.object({ userId: z.string().uuid() });
const photoOf = (row: Stored) => {
  const photo = row?.data["photo"];
  return typeof photo === "string" ? photo : null;
};
const load = (from: From, userId: string) =>
  from("profile_styles").select("data").eq("user_id", userId).maybeSingle();
const canSee = async (from: From, viewer: string, userId: string) =>
  viewer === userId || !(await hiddenFrom(from, viewer)).has(userId);

export const profileUniverse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => person.parse(d))
  .handler(async ({ data, context }): Promise<Universe> => {
    const from = await openDb();
    const r = await load(from, data.userId);
    if (missing(r.error)) return { supported: false, style: readStyle(null), photo: null };
    const row = (await canSee(from, context.userId, data.userId)) ? check<Stored>(r) : null;
    return { supported: true, style: readStyle(row?.data), photo: photoOf(row) };
  });

/** Saves your customization. `photo` is a new banner picture, already resized in the browser. */
export const saveUniverse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ style: styleSchema, photo: z.string().max(3_000_000).nullable() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const before = await load(from, context.userId);
    if (missing(before.error)) throw new Error("A personalização ainda não foi ligada no banco.");
    const old = check<Stored>(before);
    let photo = photoOf(old);
    let clean = async () => {};
    if (data.photo) {
      const { type, bytes } = decodeDataUrl(data.photo);
      const bucket = (await ensureBucket()).storage.from(BUCKET);
      // Its own subfolder: changing the avatar clears the files of the folder above.
      const folder = `${context.userId}/banner`;
      const name = `${Date.now()}.${type === "image/jpeg" ? "jpg" : type.split("/")[1]}`;
      const up = await bucket.upload(`${folder}/${name}`, bytes, { contentType: type });
      if (up.error) throw new Error(up.error.message);
      const signed = await bucket.createSignedUrl(`${folder}/${name}`, TEN_YEARS);
      if (signed.error || !signed.data) throw new Error("Falha ao salvar o banner.");
      photo = signed.data.signedUrl;
      clean = async () => {
        const { data: files } = await bucket.list(folder);
        const old = (files ?? []).filter((f) => f.name !== name).map((f) => `${folder}/${f.name}`);
        if (old.length) await bucket.remove(old);
      };
    }
    if (data.style.banner === "foto" && !photo) throw new Error("Escolha uma foto para o banner.");
    check(
      await from("profile_styles").upsert(
        {
          user_id: context.userId,
          // The store clerk is kept in the same place (clerk.functions.ts).
          data: {
            ...data.style,
            photo,
            ...(old?.data["clerk"] ? { clerk: old.data["clerk"] } : {}),
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      ),
    );
    await clean().catch(() => {}); // an old picture left behind is harmless
    return { ok: true };
  });

/** The daily log behind "Atividades". Empty when the person hides it or the profile is restricted. */
export const profileActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => person.parse(d))
  .handler(async ({ data, context }): Promise<LogEntry[]> => {
    const from = await openDb();
    if (data.userId !== context.userId) {
      if (!(await canSee(from, context.userId, data.userId))) return [];
      const r = await load(from, data.userId);
      if (!missing(r.error) && readStyle(check<Stored>(r)?.data).hideActivity) return [];
    }
    return rowsOrNone<LogEntry>(
      await from("watch_log")
        .select("title_id, season, episode, day, titles(name, kind)")
        .eq("user_id", data.userId)
        .order("day", { ascending: false })
        .limit(500),
    );
  });
