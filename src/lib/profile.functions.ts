import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { blockedWith, openDb } from "./people-db";

/**
 * Avatar photos live in the private "avatars" bucket, one folder per user. Each upload gets a
 * long-lived signed link stored in profiles.avatar_url, so everyone can see the picture while
 * the bucket itself stays private (only its owner can list or change the folder).
 */
export const BUCKET = "avatars";
export const TEN_YEARS = 60 * 60 * 24 * 365 * 10;
const MAX_BYTES = 2 * 1024 * 1024;

export function decodeDataUrl(dataUrl: string) {
  const m = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error("Formato de imagem não suportado.");
  const bin = atob(m[2]!);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (bytes.length > MAX_BYTES) throw new Error("Imagem grande demais (máximo 2 MB).");
  return { type: m[1]!, bytes };
}

export async function ensureBucket() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.getBucket(BUCKET);
  if (data) return supabaseAdmin;
  // Requested from Lovable together with the avatar_url column; created here, private, if missing.
  const { error } = await supabaseAdmin.storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: 5 * 1024 * 1024,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  });
  if (error && !/already exists/i.test(error.message)) throw new Error(error.message);
  return supabaseAdmin;
}

export async function clearFolder(
  admin: Awaited<ReturnType<typeof ensureBucket>>,
  userId: string,
  keep?: string,
) {
  const { data } = await admin.storage.from(BUCKET).list(userId);
  const old = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== keep);
  if (old.length) await admin.storage.from(BUCKET).remove(old);
}

/** Saves an uploaded photo (already resized in the browser) as the signed-in user's avatar. */
export const uploadAvatar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ dataUrl: z.string().max(3_000_000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { type, bytes } = decodeDataUrl(data.dataUrl);
    const admin = await ensureBucket();
    const ext = type.split("/")[1] === "jpeg" ? "jpg" : type.split("/")[1];
    const path = `${context.userId}/avatar-${Date.now()}.${ext}`;
    const up = await admin.storage
      .from(BUCKET)
      .upload(path, bytes, { contentType: type, upsert: true });
    if (up.error) throw new Error(up.error.message);
    const signed = await admin.storage.from(BUCKET).createSignedUrl(path, TEN_YEARS);
    if (signed.error || !signed.data)
      throw new Error(signed.error?.message ?? "Falha ao salvar a foto.");
    const { error } = await context.supabase
      .from("profiles")
      .update({ avatar_url: signed.data.signedUrl })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    await clearFolder(admin, context.userId, path);
    return { url: signed.data.signedUrl };
  });

/** Removes the avatar photo (back to the coloured initial). */
export const removeAvatar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ avatar_url: null })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    try {
      await clearFolder(await ensureBucket(), context.userId);
    } catch {
      /* the profile no longer points at the file; leftover files are harmless */
    }
    return { ok: true };
  });

export type EpisodeStat = {
  season: number;
  episode: number;
  avg: number | null;
  votes: number;
  topCharacter: string | null;
  topCharacterVotes: number;
};

/**
 * Community averages per episode of a series. Individual ratings stay private (RLS lets each
 * person read only their own), so only aggregates leave the server.
 */
export const episodeStats = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ titleId: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<EpisodeStat[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("episode_ratings")
      .select("season, episode, rating, best_character")
      .eq("title_id", data.titleId)
      .limit(20000);
    if (error) throw new Error(error.message);
    const by = new Map<
      string,
      { s: number; e: number; sum: number; n: number; chars: Map<string, number> }
    >();
    for (const r of rows ?? []) {
      const k = `${r.season}:${r.episode}`;
      const g = by.get(k) ?? { s: r.season, e: r.episode, sum: 0, n: 0, chars: new Map() };
      if (r.rating != null) {
        g.sum += Number(r.rating);
        g.n++;
      }
      if (r.best_character) g.chars.set(r.best_character, (g.chars.get(r.best_character) ?? 0) + 1);
      by.set(k, g);
    }
    // Hide episodes with too few votes so no individual's rating can be worked out.
    const MIN_VOTES = 3;
    return [...by.values()]
      .filter((g) => g.n >= MIN_VOTES)
      .map((g) => {
        const top = [...g.chars.entries()].sort((a, b) => b[1] - a[1])[0];
        return {
          season: g.s,
          episode: g.e,
          avg: g.n ? Math.round((g.sum / g.n) * 10) / 10 : null,
          votes: g.n,
          topCharacter: top && top[1] >= MIN_VOTES ? top[0] : null,
          topCharacterVotes: top && top[1] >= MIN_VOTES ? top[1] : 0,
        };
      });
  });

export type PublicEpisodeComment = {
  id: string;
  user_id: string;
  season: number;
  episode: number;
  body: string;
  created_at: string;
  profiles: {
    username: string;
    display_name: string;
    avatar_hue: number;
    avatar_url: string | null;
  } | null;
};

/**
 * Everyone's comments on the episodes of one series, for signed-in users. The table's own read
 * policy only lets each person see their own rows, so the shared list is built here; writing and
 * deleting still go through the policies (own comments only).
 */
export const listEpisodeComments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ titleId: z.string().min(1).max(200) }).parse(d))
  .handler(
    async ({
      data,
      context,
    }): Promise<{ supported: boolean; comments: PublicEpisodeComment[] }> => {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: rows, error } = await supabaseAdmin
        .from("episode_comments")
        .select(
          "id, user_id, season, episode, body, created_at, profiles(username, display_name, avatar_hue, avatar_url)",
        )
        .eq("title_id", data.titleId)
        .order("created_at", { ascending: true })
        .limit(1000);
      if (error) {
        if (error.code === "42P01" || error.code === "PGRST205")
          return { supported: false, comments: [] };
        throw new Error(error.message);
      }
      const blocked = await blockedWith(await openDb(), context.userId);
      const visible = (rows ?? []) as unknown as PublicEpisodeComment[];
      return { supported: true, comments: visible.filter((c) => !blocked.has(c.user_id)) };
    },
  );
