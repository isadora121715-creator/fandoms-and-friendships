import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { blockedWith, openDb, rowsOrNone, type Audience } from "./people-db";

/**
 * Group chats ("Grupos"): a group has a name, members (picked from the people you follow) and
 * messages, optionally pointing at a game / series / film. The tables (groups, group_members,
 * group_messages) are closed to direct access; every read and write goes through these server
 * functions, which check that the signed-in user is a member first. Until Lovable creates the
 * tables, everything answers { supported: false } and the feature stays hidden.
 */

const MAX_MEMBERS = 50;
const MAX_MESSAGE = 2000;

type Err = { code?: string; message: string } | null;
type Q = PromiseLike<{ data: unknown; error: Err; count?: number | null }> & {
  select: (cols: string, opts?: { count?: "exact"; head?: boolean }) => Q;
  insert: (rows: unknown) => Q;
  update: (row: unknown) => Q;
  delete: () => Q;
  eq: (col: string, v: unknown) => Q;
  in: (col: string, v: unknown[]) => Q;
  order: (col: string, o: { ascending: boolean }) => Q;
  limit: (n: number) => Q;
  single: () => Q;
  maybeSingle: () => Q;
};
// The generated types don't know these tables until Lovable creates them.
async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return (t: string) => (supabaseAdmin as unknown as { from: (t: string) => Q }).from(t);
}

const missing = (e: Err) => !!e && (e.code === "42P01" || e.code === "PGRST205");
function check<T>(r: { data: unknown; error: Err }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export type GroupProfile = {
  id: string;
  username: string;
  display_name: string;
  avatar_hue: number;
  avatar_url: string | null;
};
export type GroupSummary = {
  id: string;
  name: string;
  hue: number;
  owner_id: string;
  memberCount: number;
  members: GroupProfile[];
  last: { body: string; created_at: string; author: string } | null;
};
export type GroupMessage = {
  id: string;
  user_id: string;
  body: string;
  title_id: string | null;
  created_at: string;
  profiles: GroupProfile | null;
  titles: { id: string; name: string; kind: string; year: number; hue: number } | null;
};

const PROFILE = "id, username, display_name, avatar_hue, avatar_url";

async function isMember(from: Awaited<ReturnType<typeof db>>, groupId: string, userId: string) {
  const r = await from("group_members")
    .select("user_id")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .maybeSingle();
  if (missing(r.error)) return null;
  return !!check<{ user_id: string } | null>(r);
}

/** People the user follows, except those blocked or whose privacy settings refuse groups. */
async function followedSubset(from: Awaited<ReturnType<typeof db>>, userId: string, ids: string[]) {
  if (!ids.length) return [];
  const rows = check<{ following_id: string }[]>(
    await from("follows").select("following_id").eq("follower_id", userId).in("following_id", ids),
  );
  const people = await openDb();
  const [blocked, settings, followMe] = await Promise.all([
    blockedWith(people, userId),
    people("privacy_settings").select("user_id, group_add").in("user_id", ids),
    people("follows").select("follower_id").eq("following_id", userId).in("follower_id", ids),
  ]);
  const rule = new Map(
    rowsOrNone<{ user_id: string; group_add: Audience }>(settings).map((s) => [
      s.user_id,
      s.group_add,
    ]),
  );
  const back = new Set(rowsOrNone<{ follower_id: string }>(followMe).map((f) => f.follower_id));
  return rows
    .map((r) => r.following_id)
    .filter((id) => {
      const who = rule.get(id) ?? "todos";
      return !blocked.has(id) && (who === "todos" || (who === "sigo" && back.has(id)));
    });
}

/** Groups you belong to, newest activity first. */
export const myGroups = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ supported: boolean; groups: GroupSummary[] }> => {
    const from = await db();
    const mine = await from("group_members").select("group_id").eq("user_id", context.userId);
    if (missing(mine.error)) return { supported: false, groups: [] };
    const ids = check<{ group_id: string }[]>(mine).map((r) => r.group_id);
    if (!ids.length) return { supported: true, groups: [] };
    const [groups, members, messages] = await Promise.all([
      from("groups").select("id, name, hue, owner_id, created_at").in("id", ids),
      from("group_members")
        .select(`group_id, profiles!group_members_user_id_fkey(${PROFILE})`)
        .in("group_id", ids),
      from("group_messages")
        .select("group_id, body, created_at, profiles(display_name)")
        .in("group_id", ids)
        .order("created_at", { ascending: false })
        .limit(500),
    ]);
    const gs =
      check<{ id: string; name: string; hue: number; owner_id: string; created_at: string }[]>(
        groups,
      );
    const ms = check<{ group_id: string; profiles: GroupProfile | null }[]>(members);
    const msgs = check<
      {
        group_id: string;
        body: string;
        created_at: string;
        profiles: { display_name: string } | null;
      }[]
    >(messages);
    const list = gs.map((g) => {
      const people = ms.filter((m) => m.group_id === g.id && m.profiles).map((m) => m.profiles!);
      const last = msgs.find((m) => m.group_id === g.id);
      return {
        id: g.id,
        name: g.name,
        hue: g.hue,
        owner_id: g.owner_id,
        memberCount: people.length,
        members: people.slice(0, 5),
        last: last
          ? {
              body: last.body,
              created_at: last.created_at,
              author: last.profiles?.display_name ?? "",
            }
          : null,
        activity: last?.created_at ?? g.created_at,
      };
    });
    list.sort((a, b) => b.activity.localeCompare(a.activity));
    return { supported: true, groups: list.map(({ activity: _a, ...g }) => g) };
  });

/** Creates a group with you plus people you follow. */
export const createGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        name: z.string().trim().min(1).max(60),
        memberIds: z
          .array(z.string().uuid())
          .min(1)
          .max(MAX_MEMBERS - 1),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await db();
    const allowed = await followedSubset(from, context.userId, [...new Set(data.memberIds)]);
    if (!allowed.length)
      throw new Error("Nenhuma dessas pessoas pode ser adicionada a clubes por você.");
    const group = check<{ id: string }>(
      await from("groups")
        .insert({
          name: data.name,
          owner_id: context.userId,
          hue: Math.floor(Math.random() * 360),
        })
        .select("id")
        .single(),
    );
    const rows = [context.userId, ...allowed].map((user_id) => ({
      group_id: group.id,
      user_id,
      added_by: context.userId,
    }));
    const r = await from("group_members").insert(rows);
    if (r.error) {
      await from("groups").delete().eq("id", group.id);
      throw new Error(r.error.message);
    }
    return { id: group.id };
  });

/** Group header, members and the latest messages (members only). */
export const groupDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ groupId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await db();
    const member = await isMember(from, data.groupId, context.userId);
    if (member === null) return { supported: false as const };
    if (!member) return { supported: true as const, allowed: false as const };
    const [blocked, group, members, messages] = await Promise.all([
      blockedWith(await openDb(), context.userId),
      from("groups").select("id, name, hue, owner_id").eq("id", data.groupId).single(),
      from("group_members")
        .select(`user_id, profiles!group_members_user_id_fkey(${PROFILE})`)
        .eq("group_id", data.groupId),
      from("group_messages")
        .select(
          `id, user_id, body, title_id, created_at, profiles(${PROFILE}), titles(id, name, kind, year, hue)`,
        )
        .eq("group_id", data.groupId)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    return {
      supported: true as const,
      allowed: true as const,
      group: check<{ id: string; name: string; hue: number; owner_id: string }>(group),
      members: check<{ user_id: string; profiles: GroupProfile | null }[]>(members)
        .map((m) => m.profiles)
        .filter((p): p is GroupProfile => !!p),
      messages: check<GroupMessage[]>(messages)
        .filter((m) => !blocked.has(m.user_id))
        .reverse(),
    };
  });

export const sendGroupMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        groupId: z.string().uuid(),
        body: z.string().trim().min(1).max(MAX_MESSAGE),
        titleId: z.string().min(1).max(200).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await db();
    if (!(await isMember(from, data.groupId, context.userId)))
      throw new Error("Você não está neste clube.");
    check(
      await from("group_messages").insert({
        group_id: data.groupId,
        user_id: context.userId,
        body: data.body,
        title_id: data.titleId,
      }),
    );
    return { ok: true };
  });

/** Deletes your own message (the group owner can delete any). */
export const deleteGroupMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await db();
    const msg = check<{ user_id: string; group_id: string } | null>(
      await from("group_messages").select("user_id, group_id").eq("id", data.id).maybeSingle(),
    );
    if (!msg) return { ok: true };
    if (msg.user_id !== context.userId) {
      const g = check<{ owner_id: string }>(
        await from("groups").select("owner_id").eq("id", msg.group_id).single(),
      );
      if (g.owner_id !== context.userId) throw new Error("Você só pode apagar suas mensagens.");
    }
    check(await from("group_messages").delete().eq("id", data.id));
    return { ok: true };
  });

/** Any member can add people they follow. */
export const addGroupMembers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({ groupId: z.string().uuid(), memberIds: z.array(z.string().uuid()).min(1).max(49) })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await db();
    if (!(await isMember(from, data.groupId, context.userId)))
      throw new Error("Você não está neste clube.");
    const current = check<{ user_id: string }[]>(
      await from("group_members").select("user_id").eq("group_id", data.groupId),
    ).map((r) => r.user_id);
    const allowed = (await followedSubset(from, context.userId, data.memberIds)).filter(
      (id) => !current.includes(id),
    );
    if (current.length + allowed.length > MAX_MEMBERS)
      throw new Error(`Um clube tem no máximo ${MAX_MEMBERS} pessoas.`);
    if (allowed.length)
      check(
        await from("group_members").insert(
          allowed.map((user_id) => ({ group_id: data.groupId, user_id, added_by: context.userId })),
        ),
      );
    return { added: allowed.length };
  });

/** Leave a group (or, as the owner, remove someone). An empty group is deleted. */
export const leaveGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ groupId: z.string().uuid(), userId: z.string().uuid().optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await db();
    const target = data.userId ?? context.userId;
    const g = check<{ owner_id: string }>(
      await from("groups").select("owner_id").eq("id", data.groupId).single(),
    );
    if (target !== context.userId && g.owner_id !== context.userId)
      throw new Error("Só quem criou o clube pode remover pessoas.");
    check(await from("group_members").delete().eq("group_id", data.groupId).eq("user_id", target));
    const rest = check<{ user_id: string }[]>(
      await from("group_members")
        .select("user_id")
        .eq("group_id", data.groupId)
        .order("joined_at", { ascending: true }),
    );
    if (!rest.length) check(await from("groups").delete().eq("id", data.groupId));
    else if (target === g.owner_id)
      check(await from("groups").update({ owner_id: rest[0]!.user_id }).eq("id", data.groupId));
    return { ok: true };
  });

export const renameGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ groupId: z.string().uuid(), name: z.string().trim().min(1).max(60) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await db();
    if (!(await isMember(from, data.groupId, context.userId)))
      throw new Error("Você não está neste clube.");
    check(await from("groups").update({ name: data.name }).eq("id", data.groupId));
    return { ok: true };
  });
