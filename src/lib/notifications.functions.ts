import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { NOTICE_KINDS, type Notice, type NoticeKind } from "./notifications";
import {
  blockedWith,
  check,
  missing,
  openDb,
  PERSON,
  rowsOrNone,
  type From,
  type Person,
} from "./people-db";

/**
 * Notifications of the signed-in person, and only theirs. The table is closed to clients and
 * filled by triggers; until it exists `supported` is false and the bell doesn't show. Whoever
 * blocked or was blocked never appears.
 */
const LIMIT = 100;
type Row = {
  id: string;
  actor_id: string;
  kind: NoticeKind;
  place: string;
  created_at: string;
  read_at: string | null;
};

/** The names of what the notices are about, by "table id". */
async function namesOf(from: From, rows: Row[]): Promise<Map<string, string>> {
  const places = (...kinds: NoticeKind[]) => [
    ...new Set(rows.filter((r) => kinds.includes(r.kind)).map((r) => r.place)),
  ];
  const names = new Map<string, string>();
  const read = async <T extends { id: string }>(
    table: string,
    cols: string,
    ids: string[],
    name: (r: T) => string | null | undefined,
  ) => {
    if (!ids.length) return;
    for (const r of rowsOrNone<T>(await from(table).select(`id, ${cols}`).in("id", ids))) {
      const n = name(r);
      if (n) names.set(`${table} ${r.id}`, n);
    }
  };
  type Named = { id: string; name: string };
  await Promise.all([
    read<{ id: string; body: string }>(
      "posts",
      "body",
      places("curtiu_post", "comentou_post"),
      (r) => (r.body.length > 90 ? `${r.body.slice(0, 90).trimEnd()}…` : r.body),
    ),
    read<{ id: string; titles: { name: string } | null }>(
      "activities",
      "titles(name)",
      places("curtiu_atividade", "comentou_atividade"),
      (r) => r.titles?.name,
    ),
    read<Named>("tier_lists", "name", places("comentou_tier"), (r) => r.name),
    read<Named>("diaries", "name", places("diario"), (r) => r.name),
    read<Named>("groups", "name", places("clube"), (r) => r.name),
    read<Named>("titles", "name", places("indicou"), (r) => r.name),
  ]);
  return names;
}
const TABLE: Partial<Record<NoticeKind, string>> = {
  curtiu_post: "posts",
  comentou_post: "posts",
  curtiu_atividade: "activities",
  comentou_atividade: "activities",
  comentou_tier: "tier_lists",
  diario: "diaries",
  clube: "groups",
  indicou: "titles",
};
/** Without its thing (deleted, or the person left), these have nowhere to go. */
const NEEDS_IT = new Set<NoticeKind>([
  "curtiu_post",
  "comentou_post",
  "comentou_tier",
  "diario",
  "clube",
  "indicou",
]);

export const myNotifications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ supported: boolean; items: Notice[] }> => {
    const from = await openDb();
    const [r, blocked] = await Promise.all([
      from("notifications")
        .select("id, actor_id, kind, place, created_at, read_at")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(LIMIT),
      blockedWith(from, context.userId),
    ]);
    if (missing(r.error)) return { supported: false, items: [] };
    const rows = check<Row[]>(r).filter((n) => !blocked.has(n.actor_id) && n.kind in NOTICE_KINDS);
    if (!rows.length) return { supported: true, items: [] };
    const [people, names] = await Promise.all([
      from("profiles")
        .select(PERSON)
        .in("id", [...new Set(rows.map((n) => n.actor_id))]),
      namesOf(from, rows),
    ]);
    const who = new Map(check<Person[]>(people).map((p) => [p.id, p]));
    return {
      supported: true,
      items: rows.flatMap((n): Notice[] => {
        const actor = who.get(n.actor_id);
        const about = names.get(`${TABLE[n.kind]} ${n.place}`) ?? null;
        if (!actor || (!about && NEEDS_IT.has(n.kind))) return [];
        return [
          {
            id: n.id,
            kind: n.kind,
            place: n.place,
            created_at: n.created_at,
            read: !!n.read_at,
            actor,
            about,
          },
        ];
      }),
    };
  });

/** Marks as read what had arrived when the page was loaded, not what came after. */
export const readNotifications = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ ids: z.array(z.string().uuid()).max(LIMIT) }).parse(d))
  .handler(async ({ data, context }) => {
    if (!data.ids.length) return { ok: true };
    const from = await openDb();
    check(
      await from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", context.userId)
        .in("id", data.ids),
    );
    return { ok: true };
  });
