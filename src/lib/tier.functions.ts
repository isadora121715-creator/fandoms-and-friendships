import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  blockedWith,
  check,
  hiddenFrom,
  missing,
  openDb,
  PERSON,
  type From,
  type Person,
} from "./people-db";

/**
 * Tier lists, top 5 and top 10 of series, films, games, or the characters of one title. Anyone
 * who can see the owner's profile can open and comment. The tables (tier_lists,
 * tier_list_comments) are closed to clients; until Lovable creates them everything answers
 * { supported: false } and the feature stays hidden.
 */

export const TIER_KINDS = ["serie", "filme", "jogo", "livro", "personagem"] as const;
export type TierKind = (typeof TIER_KINDS)[number];
export const TIER_FORMATS = ["tier", "top5", "top10"] as const;
export type TierFormat = (typeof TIER_FORMATS)[number];
export type TierItem = { id: string; name: string; image: string | null };
export type TierRow = { label: string; items: TierItem[] };
export type TierTitle = { id: string; name: string; kind: string; year: number; hue: number };
export type TierList = {
  id: string;
  user_id: string;
  name: string;
  kind: TierKind;
  format: TierFormat;
  rows: TierRow[];
  updated_at: string;
  owner: Person | null;
  title: TierTitle | null;
};
export type TierComment = {
  id: string;
  user_id: string;
  body: string;
  created_at: string;
  profiles: Person | null;
};
export const topSize = (f: TierFormat) => (f === "top5" ? 5 : f === "top10" ? 10 : null);

const MAX_LISTS = 100;
const MAX_ITEMS = 100;
type Row = Omit<TierList, "owner" | "title"> & {
  profiles: Person | null;
  titles: TierTitle | null;
};
const COLS =
  "id, user_id, name, kind, format, rows, updated_at, " +
  `profiles!tier_lists_user_id_fkey(${PERSON}), titles(id, name, kind, year, hue)`;
const toList = ({ profiles, titles, ...l }: Row): TierList => ({
  ...l,
  owner: profiles,
  title: titles,
});

const uuid = z.string().uuid();
/** Pictures only come from the services the character search uses. */
const IMAGE_HOSTS = ["static.tvmaze.com", "upload.wikimedia.org", "commons.wikimedia.org"];
export const image = z
  .string()
  .max(600)
  .refine((u) => {
    try {
      const { protocol, hostname } = new URL(u);
      return protocol === "https:" && IMAGE_HOSTS.includes(hostname);
    } catch {
      return false;
    }
  }, "Imagem não permitida.")
  .nullable();
const rowsSchema = z
  .array(
    z.object({
      label: z.string().trim().max(16),
      items: z
        .array(
          z.object({
            id: z.string().min(1).max(200),
            name: z.string().trim().min(1).max(120),
            image,
          }),
        )
        .max(MAX_ITEMS),
    }),
  )
  .min(1)
  .max(8);

/** One list the user may see, or null (missing, or the owner is blocked / restricted). */
async function visibleList(from: From, id: string, me: string) {
  const r = await from("tier_lists").select(COLS).eq("id", id).maybeSingle();
  if (missing(r.error)) return null;
  const row = check<Row | null>(r);
  if (!row) return null;
  if (row.user_id !== me && (await hiddenFrom(from, me)).has(row.user_id)) return null;
  return toList(row);
}

export const profileTierLists = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ userId: uuid }).parse(d))
  .handler(async ({ data, context }): Promise<{ supported: boolean; lists: TierList[] }> => {
    const from = await openDb();
    const r = await from("tier_lists")
      .select(COLS)
      .eq("user_id", data.userId)
      .order("updated_at", { ascending: false })
      .limit(MAX_LISTS);
    if (missing(r.error)) return { supported: false, lists: [] };
    if (data.userId !== context.userId && (await hiddenFrom(from, context.userId)).has(data.userId))
      return { supported: true, lists: [] };
    return { supported: true, lists: check<Row[]>(r).map(toList) };
  });

/** Everyone's character lists about one title, newest first. */
export const titleTierLists = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ titleId: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data, context }): Promise<{ supported: boolean; lists: TierList[] }> => {
    const from = await openDb();
    const r = await from("tier_lists")
      .select(COLS)
      .eq("title_id", data.titleId)
      .order("updated_at", { ascending: false })
      .limit(60);
    if (missing(r.error)) return { supported: false, lists: [] };
    const hidden = await hiddenFrom(from, context.userId);
    return {
      supported: true,
      lists: check<Row[]>(r)
        .filter((l) => !hidden.has(l.user_id))
        .slice(0, 12)
        .map(toList),
    };
  });

export const tierListDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(
    async ({ data, context }): Promise<{ list: TierList | null; comments: TierComment[] }> => {
      const from = await openDb();
      const list = await visibleList(from, data.id, context.userId);
      if (!list) return { list: null, comments: [] };
      const [comments, blocked] = await Promise.all([
        from("tier_list_comments")
          .select(`id, user_id, body, created_at, profiles(${PERSON})`)
          .eq("tier_list_id", list.id)
          .order("created_at", { ascending: true })
          .limit(500),
        blockedWith(from, context.userId),
      ]);
      return {
        list,
        comments: check<TierComment[]>(comments).filter((c) => !blocked.has(c.user_id)),
      };
    },
  );

/** Creates a list, or updates one of yours. */
export const saveTierList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        name: z.string().trim().min(1).max(80),
        kind: z.enum(TIER_KINDS),
        titleId: z.string().min(1).max(200).nullable(),
        format: z.enum(TIER_FORMATS),
        rows: rowsSchema,
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const items = data.rows.flatMap((r) => r.items);
    if (!items.length) throw new Error("Coloque pelo menos um item.");
    if (items.length > MAX_ITEMS) throw new Error(`O máximo é ${MAX_ITEMS} itens.`);
    if (new Set(items.map((i) => i.id)).size !== items.length)
      throw new Error("Há um item repetido.");
    const top = topSize(data.format);
    if (top && (data.rows.length !== 1 || items.length > top))
      throw new Error(`Um top ${top} tem no máximo ${top} itens.`);
    if ((data.kind === "personagem") !== !!data.titleId)
      throw new Error("Escolha de onde são os personagens.");

    const from = await openDb();
    let rows = data.rows;
    if (data.kind === "personagem") {
      const t = check(await from("titles").select("id").eq("id", data.titleId).maybeSingle());
      if (!t) throw new Error("Título não encontrado.");
    } else {
      // Names come from the catalog, never from the browser.
      const names = new Map(
        check<{ id: string; name: string }[]>(
          await from("titles")
            .select("id, name")
            .eq("kind", data.kind)
            .in(
              "id",
              items.map((i) => i.id),
            ),
        ).map((t) => [t.id, t.name]),
      );
      if (items.some((i) => !names.has(i.id)))
        throw new Error("Há um título que não é desta categoria.");
      rows = rows.map((r) => ({
        ...r,
        items: r.items.map((i) => ({ id: i.id, name: names.get(i.id)!, image: null })),
      }));
    }

    const values = {
      name: data.name,
      kind: data.kind,
      title_id: data.titleId,
      format: data.format,
      rows,
      updated_at: new Date().toISOString(),
    };
    if (data.id) {
      const mine = check(
        await from("tier_lists").select("id").eq("id", data.id).eq("user_id", me).maybeSingle(),
      );
      if (!mine) throw new Error("Tier list não encontrada.");
      check(await from("tier_lists").update(values).eq("id", data.id).eq("user_id", me));
      return { id: data.id };
    }
    const n = await from("tier_lists")
      .select("id", { count: "exact", head: true })
      .eq("user_id", me);
    if (n.error) throw new Error(n.error.message);
    if ((n.count ?? 0) >= MAX_LISTS)
      throw new Error(`Você pode ter no máximo ${MAX_LISTS} tier lists.`);
    return check<{ id: string }>(
      await from("tier_lists")
        .insert({ user_id: me, ...values })
        .select("id")
        .single(),
    );
  });

export const deleteTierList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    check(await from("tier_lists").delete().eq("id", data.id).eq("user_id", context.userId));
    return { ok: true };
  });

export const commentTierList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ id: uuid, body: z.string().trim().min(1).max(1000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await openDb();
    if (!(await visibleList(from, data.id, context.userId)))
      throw new Error("Esta tier list não está mais disponível.");
    check(
      await from("tier_list_comments").insert({
        tier_list_id: data.id,
        user_id: context.userId,
        body: data.body,
      }),
    );
    return { ok: true };
  });

/** Deletes your own comment, or any comment on a list of yours. */
export const deleteTierComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const c = check<{ user_id: string; tier_list_id: string } | null>(
      await from("tier_list_comments")
        .select("user_id, tier_list_id")
        .eq("id", data.id)
        .maybeSingle(),
    );
    if (!c) return { ok: true };
    if (c.user_id !== context.userId) {
      const mine = check(
        await from("tier_lists")
          .select("id")
          .eq("id", c.tier_list_id)
          .eq("user_id", context.userId)
          .maybeSingle(),
      );
      if (!mine) throw new Error("Você só pode apagar seus comentários.");
    }
    check(await from("tier_list_comments").delete().eq("id", data.id));
    return { ok: true };
  });
