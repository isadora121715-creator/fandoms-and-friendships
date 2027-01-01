import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hiddenFrom, openDb, rowsOrNone } from "./people-db";

/**
 * Custom lists ("Jogos para jogar com amigos"): each one is public (any signed-in user can open
 * it) or private (only its owner). The tables (lists, list_items) are closed to direct access;
 * every read filters by visibility and every write checks ownership here. A private list answers
 * exactly like one that doesn't exist, so its existence never leaks. Until Lovable creates the
 * tables, reads answer { supported: false } and the feature stays hidden.
 */

const MAX_LISTS = 100;
const MAX_ITEMS = 200;

type Err = { code?: string; message: string } | null;
type Res = { data: unknown; error: Err; count?: number | null };
type Q = PromiseLike<Res> & {
  select: (cols: string, opts?: { count: "exact"; head: boolean }) => Q;
  insert: (rows: unknown) => Q;
  update: (row: unknown) => Q;
  delete: () => Q;
  eq: (col: string, v: unknown) => Q;
  ilike: (col: string, v: string) => Q;
  order: (col: string, o: { ascending: boolean }) => Q;
  limit: (n: number) => Q;
  single: () => Q;
  maybeSingle: () => Q;
};
type From = (table: string) => Q;

// The generated types don't know these tables until Lovable creates them.
async function db(): Promise<From> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return (t) => (supabaseAdmin as unknown as { from: From }).from(t);
}

const missing = (e: Err) => !!e && (e.code === "42P01" || e.code === "PGRST205");
function check<T>(r: Res): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export type ListTitle = { id: string; name: string; kind: string; year: number; hue: number };
export type ListOwner = {
  id: string;
  username: string;
  display_name: string;
  avatar_hue: number;
  avatar_url: string | null;
};
export type UserList = {
  id: string;
  user_id: string;
  name: string;
  description: string;
  is_public: boolean;
  updated_at: string;
  owner: ListOwner | null;
  titles: ListTitle[];
};
type Row = Omit<UserList, "owner" | "titles"> & {
  profiles: ListOwner | null;
  list_items: { added_at: string; titles: ListTitle | null }[];
};

const COLS =
  "id, user_id, name, description, is_public, updated_at, " +
  "profiles(id, username, display_name, avatar_hue, avatar_url), " +
  "list_items(added_at, titles(id, name, kind, year, hue))";

function toList({ profiles, list_items, ...l }: Row): UserList {
  const titles = [...list_items]
    .sort((a, b) => a.added_at.localeCompare(b.added_at))
    .map((i) => i.titles)
    .filter((t): t is ListTitle => !!t);
  return { ...l, owner: profiles, titles };
}

/** People whose public lists this user can't see either (blocks and profile privacy). */
const hiddenIds = async (userId: string) => hiddenFrom(await openDb(), userId);

const uuid = z.string().uuid();
const fields = {
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300),
  isPublic: z.boolean(),
};

async function requireOwner(from: From, listId: string, userId: string) {
  const own = check<{ id: string } | null>(
    await from("lists").select("id").eq("id", listId).eq("user_id", userId).maybeSingle(),
  );
  if (!own) throw new Error("Lista não encontrada.");
}

async function addTitle(from: From, listId: string, titleId: string) {
  const { count, error } = await from("list_items")
    .select("title_id", { count: "exact", head: true })
    .eq("list_id", listId);
  if (error) throw new Error(error.message);
  if ((count ?? 0) >= MAX_ITEMS) throw new Error(`Uma lista tem no máximo ${MAX_ITEMS} títulos.`);
  const r = await from("list_items").insert({ list_id: listId, title_id: titleId });
  if (r.error && r.error.code !== "23505") throw new Error(r.error.message); // 23505: already there
}

const touch = async (from: From, listId: string) =>
  check(await from("lists").update({ updated_at: new Date().toISOString() }).eq("id", listId));

/** Lists of a profile: all of them for the owner, only the public ones for everyone else. */
export const profileLists = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ userId: uuid }).parse(d))
  .handler(async ({ data, context }): Promise<{ supported: boolean; lists: UserList[] }> => {
    const from = await db();
    let q = from("lists").select(COLS).eq("user_id", data.userId);
    if (data.userId !== context.userId) q = q.eq("is_public", true);
    const r = await q.order("updated_at", { ascending: false }).limit(MAX_LISTS);
    if (missing(r.error)) return { supported: false, lists: [] };
    if (data.userId !== context.userId && (await hiddenIds(context.userId)).has(data.userId))
      return { supported: true, lists: [] };
    return { supported: true, lists: check<Row[]>(r).map(toList) };
  });

/** One list, or null when it doesn't exist or is someone else's private list. */
export const listDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ listId: uuid }).parse(d))
  .handler(async ({ data, context }): Promise<{ list: UserList | null }> => {
    const from = await db();
    const r = await from("lists").select(COLS).eq("id", data.listId).maybeSingle();
    if (missing(r.error)) return { list: null };
    const row = check<Row | null>(r);
    if (!row || (!row.is_public && row.user_id !== context.userId)) return { list: null };
    if (row.user_id !== context.userId && (await hiddenIds(context.userId)).has(row.user_id))
      return { list: null };
    return { list: toList(row) };
  });

/** Public lists whose name contains the search text. */
export const searchLists = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ q: z.string().trim().min(2).max(80) }).parse(d))
  .handler(async ({ data, context }): Promise<UserList[]> => {
    const from = await db();
    const hidden = await hiddenIds(context.userId);
    const r = await from("lists")
      .select(COLS)
      .eq("is_public", true)
      .ilike("name", `%${data.q.replace(/[\\%_]/g, "\\$&")}%`)
      .order("updated_at", { ascending: false })
      .limit(30);
    if (missing(r.error)) return [];
    return check<Row[]>(r)
      .filter((l) => !hidden.has(l.user_id))
      .slice(0, 6)
      .map(toList);
  });

/** Public lists to discover: from people who agreed to be suggested, closest to the taste first. */
export const suggestedLists = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<UserList[]> => {
    const from = await db();
    const open = await openDb();
    const [r, hidden, shy, mine] = await Promise.all([
      from("lists")
        .select(COLS)
        .eq("is_public", true)
        .order("updated_at", { ascending: false })
        .limit(60),
      hiddenFrom(open, context.userId),
      open("privacy_settings").select("user_id").eq("discoverable", false),
      open("library_entries").select("title_id").eq("user_id", context.userId).limit(1000),
    ]);
    if (missing(r.error)) return [];
    rowsOrNone<{ user_id: string }>(shy).forEach((p) => hidden.add(p.user_id));
    const known = new Set(rowsOrNone<{ title_id: string }>(mine).map((e) => e.title_id));
    return check<Row[]>(r)
      .filter((l) => l.user_id !== context.userId && !hidden.has(l.user_id))
      .map(toList)
      .filter((l) => l.titles.length >= 3)
      .map((l) => ({ l, n: l.titles.filter((t) => known.has(t.id)).length }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
      .map((x) => x.l);
  });

/** Creates a list, optionally with a first title in it. */
export const createList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ ...fields, titleId: z.string().min(1).max(200).optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await db();
    const { count, error } = await from("lists")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    if ((count ?? 0) >= MAX_LISTS) throw new Error(`Você pode ter no máximo ${MAX_LISTS} listas.`);
    const list = check<{ id: string }>(
      await from("lists")
        .insert({
          user_id: context.userId,
          name: data.name,
          description: data.description,
          is_public: data.isPublic,
        })
        .select("id")
        .single(),
    );
    if (data.titleId) await addTitle(from, list.id, data.titleId);
    return { id: list.id };
  });

export const updateList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ listId: uuid, ...fields }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await db();
    await requireOwner(from, data.listId, context.userId);
    check(
      await from("lists")
        .update({
          name: data.name,
          description: data.description,
          is_public: data.isPublic,
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.listId),
    );
    return { ok: true };
  });

export const deleteList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ listId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await db();
    await requireOwner(from, data.listId, context.userId);
    check(await from("lists").delete().eq("id", data.listId));
    return { ok: true };
  });

/** Puts a title in one of your lists, or takes it out. */
export const setListItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ listId: uuid, titleId: z.string().min(1).max(200), on: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await db();
    await requireOwner(from, data.listId, context.userId);
    if (data.on) await addTitle(from, data.listId, data.titleId);
    else
      check(
        await from("list_items").delete().eq("list_id", data.listId).eq("title_id", data.titleId),
      );
    await touch(from, data.listId);
    return { ok: true };
  });
