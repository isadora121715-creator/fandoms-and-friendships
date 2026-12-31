import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ACTIVITY_GROUPS,
  DEFAULT_ACTIVITY_SETTINGS,
  thin,
  visibleActivity,
  type ActivityGroup,
  type ActivityRow,
  type ActivitySettings,
  type FeedActivity,
  type Viewer,
} from "./activity";
import { signShots, withChapters } from "./diary-db";
import {
  blockedWith,
  check,
  hiddenFrom,
  missing,
  openDb,
  PERSON,
  rowsOrNone,
  type From,
  type Person,
} from "./people-db";
import { readStyle } from "./universe";

/**
 * Activity feed. Database triggers fill `activities` (docs/banco/6-feed-de-atividades.sql); all
 * its tables are closed to clients, and everything that leaves here went through
 * visibleActivity. Until the tables exist, `supported` is false and the feed has only posts.
 */
const uuid = z.string().uuid();
const RECENT = 250;
const MAX_ITEMS = 60;
const COLS =
  "id, user_id, friend_id, kind, ref, created_at, data, titles(*), " +
  `person:profiles!activities_user_id_fkey(${PERSON}), ` +
  `friend:profiles!activities_friend_id_fkey(${PERSON}), ` +
  "lists(id, name, is_public, list_items(count)), tier_lists(id, name, format), " +
  "activity_likes(user_id), activity_comments(count)";

async function viewerOf(from: From, me: string, rows: ActivityRow[]): Promise<Viewer> {
  const ids = [
    ...new Set(rows.flatMap((r) => (r.friend_id ? [r.user_id, r.friend_id] : [r.user_id]))),
  ];
  const [hidden, settings, styles] = await Promise.all([
    hiddenFrom(from, me),
    from("activity_settings").select("user_id, hidden, episode_rating").in("user_id", ids),
    from("profile_styles").select("user_id, off:data->hideActivity").in("user_id", ids),
  ]);
  return {
    id: me,
    hidden,
    settings: new Map(
      check<(ActivitySettings & { user_id: string })[]>(settings).map((s) => [s.user_id, s]),
    ),
    off: new Set(
      rowsOrNone<{ user_id: string; off: boolean | null }>(styles)
        .filter((s) => s.off === true)
        .map((s) => s.user_id),
    ),
  };
}

/** Turns the path of each chapter's capture into a link that works. */
async function withShots(list: FeedActivity[]): Promise<FeedActivity[]> {
  const links = await signShots(list.flatMap((a) => a.chapter?.image ?? []));
  return list.map((a) =>
    a.chapter?.image
      ? { ...a, chapter: { ...a.chapter, image: links.get(a.chapter.image) ?? null } }
      : a,
  );
}

/** Adds how each title is in its owner's library now, and the captures. */
async function ready(from: From, list: FeedActivity[]): Promise<FeedActivity[]> {
  return withEntries(from, await withShots(list));
}
async function withEntries(from: From, list: FeedActivity[]): Promise<FeedActivity[]> {
  const about = list.filter((a) => a.kind === "comecou" || a.kind === "concluiu");
  if (!about.length) return list;
  const rows = check<
    {
      user_id: string;
      title_id: string;
      status: string | null;
      platform: string | null;
      rating: number | null;
    }[]
  >(
    await from("library_entries")
      .select("user_id, title_id, status, platform, rating")
      .in("user_id", [...new Set(about.map((a) => a.user.id))])
      .in("title_id", [...new Set(about.map((a) => a.title!.id))]),
  );
  const by = new Map(rows.map((r) => [`${r.user_id} ${r.title_id}`, r]));
  return list.map((a) => {
    const e = about.includes(a) ? by.get(`${a.user.id} ${a.title!.id}`) : undefined;
    return e ? { ...a, entry: { status: e.status, platform: e.platform, rating: e.rating } } : a;
  });
}

export type ActivityPage = { supported: boolean; items: FeedActivity[] };

export const activityFeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ scope: z.enum(["para-voce", "seguindo", "fandoms"]) }).parse(d),
  )
  .handler(async ({ data: { scope }, context }): Promise<ActivityPage> => {
    const me = context.userId;
    const from = await openDb();
    const following = check<{ following_id: string }[]>(
      await from("follows").select("following_id").eq("follower_id", me),
    ).map((r) => r.following_id);
    let q = from("activities").select(COLS);
    if (scope === "seguindo") q = q.in("user_id", [me, ...following].slice(0, 300));
    const r = await q.order("created_at", { ascending: false }).limit(RECENT);
    if (missing(r.error)) return { supported: false, items: [] };
    let rows = check<ActivityRow[]>(r);

    if (scope === "para-voce") {
      const near = new Set([me, ...following]);
      const shy = new Set(
        rowsOrNone<{ user_id: string }>(
          await from("privacy_settings").select("user_id").eq("discoverable", false),
        ).map((p) => p.user_id),
      );
      rows = rows.filter((x) => near.has(x.user_id) || !shy.has(x.user_id));
    }
    if (scope === "fandoms") {
      const [style, profile] = await Promise.all([
        from("profile_styles").select("data").eq("user_id", me).maybeSingle(),
        from("profiles").select("genres").eq("id", me).single(),
      ]);
      const fandoms = missing(style.error)
        ? []
        : readStyle(check<{ data: unknown } | null>(style)?.data).fandoms;
      const { genres } = check<{ genres: string[] }>(profile);
      rows = rows.filter(
        (x) =>
          x.titles &&
          (fandoms.includes(x.titles.id) || x.titles.genres.some((g) => genres.includes(g))),
      );
    }
    if (!rows.length) return { supported: true, items: [] };
    rows = await withChapters(from, rows);
    const viewer = await viewerOf(from, me, rows);
    const items = thin(rows.flatMap((x) => visibleActivity(x, viewer) ?? [])).slice(0, MAX_ITEMS);
    return { supported: true, items: await ready(from, items) };
  });

/** One activity, or null when it doesn't exist or this person can't see it. */
async function findActivity(from: From, me: string, id: string): Promise<FeedActivity | null> {
  const r = await from("activities").select(COLS).eq("id", id).maybeSingle();
  if (missing(r.error)) return null;
  const row = check<ActivityRow | null>(r);
  if (!row) return null;
  const [full] = await withChapters(from, [row]);
  return visibleActivity(full!, await viewerOf(from, me, [row]));
}

/** The feed cards of these chapters, by chapter, leaving out what this person can't see there. */
export async function chapterActivities(from: From, me: string, owner: string, ids: string[]) {
  const found = new Map<string, FeedActivity>();
  if (!ids.length) return found;
  const r = await from("activities")
    .select(COLS)
    .eq("user_id", owner)
    .eq("kind", "capitulo")
    .in("ref", ids);
  const rows = await withChapters(from, rowsOrNone<ActivityRow>(r));
  if (!rows.length) return found;
  const viewer = await viewerOf(from, me, rows);
  for (const x of rows) {
    const a = visibleActivity(x, viewer);
    if (a) found.set(x.ref, a);
  }
  return found;
}
async function requireActivity(from: From, me: string, id: string) {
  if (!(await findActivity(from, me, id)))
    throw new Error("Esta atividade não está mais disponível.");
}

const one = (d: unknown) => z.object({ id: uuid }).parse(d);

export const activityDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(one)
  .handler(async ({ data, context }): Promise<FeedActivity | null> => {
    const from = await openDb();
    const a = await findActivity(from, context.userId, data.id);
    return a ? (await ready(from, [a]))[0]! : null;
  });

export const likeActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid, on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const row = { activity_id: data.id, user_id: context.userId };
    if (data.on) {
      await requireActivity(from, context.userId, data.id);
      check(await from("activity_likes").upsert(row, { onConflict: "activity_id,user_id" }));
    } else
      check(
        await from("activity_likes")
          .delete()
          .eq("activity_id", data.id)
          .eq("user_id", context.userId),
      );
    return { ok: true };
  });

export const saveActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid, on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const row = { activity_id: data.id, user_id: context.userId };
    if (data.on) {
      await requireActivity(from, context.userId, data.id);
      check(await from("activity_saves").upsert(row, { onConflict: "activity_id,user_id" }));
    } else
      check(
        await from("activity_saves")
          .delete()
          .eq("activity_id", data.id)
          .eq("user_id", context.userId),
      );
    return { ok: true };
  });

/** What you saved and can still see, last saved first. */
export const savedActivities = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FeedActivity[]> => {
    const from = await openDb();
    const r = await from("activity_saves")
      .select("activity_id")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    const ids = rowsOrNone<{ activity_id: string }>(r).map((s) => s.activity_id);
    if (!ids.length) return [];
    const rows = await withChapters(
      from,
      check<ActivityRow[]>(await from("activities").select(COLS).in("id", ids)),
    );
    const viewer = await viewerOf(from, context.userId, rows);
    const items = rows
      .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
      .flatMap((x) => visibleActivity(x, viewer) ?? []);
    return ready(from, items);
  });

/** Takes one of your activities out of the feed. Your library and lists stay as they are. */
export const removeActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(one)
  .handler(async ({ data, context }) => {
    const from = await openDb();
    check(await from("activities").delete().eq("id", data.id).eq("user_id", context.userId));
    return { ok: true };
  });

export type ActivityComment = {
  id: string;
  user_id: string;
  body: string;
  created_at: string;
  profiles: Person | null;
};
export const activityComments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(one)
  .handler(async ({ data, context }): Promise<ActivityComment[]> => {
    const from = await openDb();
    await requireActivity(from, context.userId, data.id);
    const [rows, blocked] = await Promise.all([
      from("activity_comments")
        .select(`id, user_id, body, created_at, profiles(${PERSON})`)
        .eq("activity_id", data.id)
        .order("created_at", { ascending: true })
        .limit(500),
      blockedWith(from, context.userId),
    ]);
    return check<ActivityComment[]>(rows).filter((c) => !blocked.has(c.user_id));
  });

export const commentActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ id: uuid, body: z.string().trim().min(1).max(1000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await openDb();
    await requireActivity(from, context.userId, data.id);
    check(
      await from("activity_comments").insert({
        activity_id: data.id,
        user_id: context.userId,
        body: data.body,
      }),
    );
    return { ok: true };
  });

/** Deletes your own comment, or any comment on an activity of yours. */
export const deleteActivityComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(one)
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const c = check<{ user_id: string; activities: { user_id: string } | null } | null>(
      await from("activity_comments")
        .select("user_id, activities(user_id)")
        .eq("id", data.id)
        .maybeSingle(),
    );
    if (!c) return { ok: true };
    if (c.user_id !== context.userId && c.activities?.user_id !== context.userId)
      throw new Error("Você só pode apagar seus comentários.");
    check(await from("activity_comments").delete().eq("id", data.id));
    return { ok: true };
  });

export const myActivitySettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ supported: boolean; settings: ActivitySettings }> => {
    const r = await (
      await openDb()
    )("activity_settings")
      .select("hidden, episode_rating")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (missing(r.error)) return { supported: false, settings: DEFAULT_ACTIVITY_SETTINGS };
    return {
      supported: true,
      settings: check<ActivitySettings | null>(r) ?? DEFAULT_ACTIVITY_SETTINGS,
    };
  });

const groups = ACTIVITY_GROUPS.map((g) => g.id) as [ActivityGroup, ...ActivityGroup[]];
export const updateActivitySettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({ hidden: z.array(z.enum(groups)).max(groups.length), episode_rating: z.boolean() })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    check(
      await (
        await openDb()
      )("activity_settings").upsert(
        { user_id: context.userId, ...data, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      ),
    );
    return { ok: true };
  });
