/**
 * Shared by the server functions: loose access to tables the generated types may not know yet,
 * plus the rules about who may see or contact whom. Only call these inside server handlers.
 */
type Err = { code?: string; message: string } | null;
type Res = { data: unknown; error: Err; count?: number | null };
export type Q = PromiseLike<Res> & {
  select: (cols: string, opts?: { count: "exact"; head: boolean }) => Q;
  insert: (rows: unknown) => Q;
  upsert: (rows: unknown, opts?: { onConflict: string; ignoreDuplicates?: boolean }) => Q;
  update: (row: unknown) => Q;
  delete: () => Q;
  eq: (col: string, v: unknown) => Q;
  neq: (col: string, v: unknown) => Q;
  in: (col: string, v: unknown[]) => Q;
  gt: (col: string, v: unknown) => Q;
  gte: (col: string, v: unknown) => Q;
  lt: (col: string, v: unknown) => Q;
  is: (col: string, v: null) => Q;
  order: (col: string, o: { ascending: boolean }) => Q;
  limit: (n: number) => Q;
  range: (first: number, last: number) => Q;
  single: () => Q;
  maybeSingle: () => Q;
};
export type From = (table: string) => Q;

export async function openDb(): Promise<From> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return (t) => (supabaseAdmin as unknown as { from: From }).from(t);
}

/** The table doesn't exist yet (Lovable hasn't created it). */
export const missing = (e: Err) => !!e && (e.code === "42P01" || e.code === "PGRST205");
/** A column doesn't exist yet. */
export const missingColumn = (e: Err) => !!e && (e.code === "42703" || e.code === "PGRST204");
export function check<T>(r: Res): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}
/** Rows, or none while the table doesn't exist. */
export function rowsOrNone<T>(r: Res): T[] {
  return missing(r.error) ? [] : check<T[]>(r);
}

export type Person = {
  id: string;
  username: string;
  display_name: string;
  avatar_hue: number;
  avatar_url: string | null;
};
export const PERSON = "id, username, display_name, avatar_hue, avatar_url";

export type Audience = "todos" | "sigo" | "ninguem";
export type Privacy = {
  profile_visibility: Audience;
  dm_from: Audience;
  group_add: Audience;
  discoverable: boolean;
};
export const DEFAULT_PRIVACY: Privacy = {
  profile_visibility: "todos",
  dm_from: "sigo",
  group_add: "todos",
  discoverable: true,
};

export async function privacyOf(from: From, userId: string): Promise<Privacy> {
  const r = await from("privacy_settings").select("*").eq("user_id", userId).maybeSingle();
  if (missing(r.error)) return DEFAULT_PRIVACY;
  return { ...DEFAULT_PRIVACY, ...(check<Partial<Privacy> | null>(r) ?? {}) };
}

export async function follows(from: From, follower: string, following: string) {
  return !!check(
    await from("follows")
      .select("follower_id")
      .eq("follower_id", follower)
      .eq("following_id", following)
      .maybeSingle(),
  );
}

/** Everyone you blocked or who blocked you. */
export async function blockedWith(from: From, userId: string): Promise<Set<string>> {
  const [mine, theirs] = await Promise.all([
    from("user_blocks").select("blocked_id").eq("blocker_id", userId),
    from("user_blocks").select("blocker_id").eq("blocked_id", userId),
  ]);
  return new Set([
    ...rowsOrNone<{ blocked_id: string }>(mine).map((r) => r.blocked_id),
    ...rowsOrNone<{ blocker_id: string }>(theirs).map((r) => r.blocker_id),
  ]);
}

/** People whose library, posts and lists `userId` can't see (same rule as the database's). */
export async function hiddenFrom(from: From, userId: string): Promise<Set<string>> {
  const [hidden, limited] = await Promise.all([
    blockedWith(from, userId),
    from("privacy_settings")
      .select("user_id, profile_visibility")
      .in("profile_visibility", ["sigo", "ninguem"]),
  ]);
  const rows = rowsOrNone<{ user_id: string; profile_visibility: Audience }>(limited).filter(
    (r) => r.user_id !== userId,
  );
  if (rows.length) {
    const followMe = new Set(
      check<{ follower_id: string }[]>(
        await from("follows").select("follower_id").eq("following_id", userId),
      ).map((r) => r.follower_id),
    );
    for (const r of rows)
      if (r.profile_visibility === "ninguem" || !followMe.has(r.user_id)) hidden.add(r.user_id);
  }
  return hidden;
}

/** Full years between two YYYY-MM-DD dates. */
export function ageOn(birth: string, today = new Date().toISOString().slice(0, 10)) {
  const years = Number(today.slice(0, 4)) - Number(birth.slice(0, 4));
  return today.slice(5) < birth.slice(5, 10) ? years - 1 : years;
}

/** Age from the private birth date, or null when it was never given. */
export async function ageOf(from: From, userId: string): Promise<number | null> {
  const r = await from("birth_dates").select("birth_date").eq("user_id", userId).maybeSingle();
  if (missing(r.error)) return null;
  const row = check<{ birth_date: string } | null>(r);
  return row ? ageOn(row.birth_date) : null;
}

/** Both chose each other in the 18+ area. */
export async function isDatingMatch(from: From, a: string, b: string) {
  const [x, y] = await Promise.all(
    [
      [a, b],
      [b, a],
    ].map(([f, t]) =>
      from("dating_choices")
        .select("liked")
        .eq("from_user", f)
        .eq("to_user", t)
        .eq("liked", true)
        .maybeSingle(),
    ),
  );
  if (missing(x!.error) || missing(y!.error)) return false;
  return !!check(x!) && !!check(y!);
}
