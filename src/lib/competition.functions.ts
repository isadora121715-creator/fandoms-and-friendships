import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  addMonths,
  currentMonth,
  medalsOf,
  scoreboards,
  type GenreBoard,
  type LogRow,
  type Medal,
  type Score,
} from "./competition";
import type { Kind } from "./db";
import { check, hiddenFrom, missing, openDb, PERSON, type From, type Person } from "./people-db";

/**
 * Monthly competition between friends (people who follow each other). Database triggers fill
 * watch_log whenever someone marks a film, episode or game. A finished month is saved in
 * competition_results the first time it is needed, so its medals never change afterwards.
 * Until the tables exist (docs/banco/4-competicao.sql) the feature stays hidden.
 */
const PAGE = 1000;
const MAX_CIRCLE = 200;
const MAX_MONTHS_BACK = 12;

async function friendsOf(from: From, userId: string): Promise<string[]> {
  const [following, followers, hidden] = await Promise.all([
    from("follows").select("following_id").eq("follower_id", userId),
    from("follows").select("follower_id").eq("following_id", userId),
    hiddenFrom(from, userId),
  ]);
  const back = new Set(check<{ follower_id: string }[]>(followers).map((r) => r.follower_id));
  return check<{ following_id: string }[]>(following)
    .map((r) => r.following_id)
    .filter((id) => id !== userId && back.has(id) && !hidden.has(id))
    .slice(0, MAX_CIRCLE);
}

/** Everything the group marked in the month. The database answers at most 1000 rows at a time. */
async function logOf(from: From, month: string, ids: string[]): Promise<LogRow[]> {
  const rows: LogRow[] = [];
  for (let i = 0; ; i += PAGE) {
    const page = check<LogRow[]>(
      await from("watch_log")
        .select("user_id, title_id, day, titles(kind, genres)")
        .eq("month", month)
        .in("user_id", ids)
        .order("user_id", { ascending: true })
        .order("title_id", { ascending: true })
        .order("season", { ascending: true })
        .order("episode", { ascending: true })
        .range(i, i + PAGE - 1),
    );
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

/** The first month anyone's activity was recorded, or null while the tables don't exist. */
async function firstMonth(from: From): Promise<string | null> {
  const r = await from("watch_log").select("month").order("month", { ascending: true }).limit(1);
  if (missing(r.error)) return null;
  return check<{ month: string }[]>(r)[0]?.month ?? currentMonth();
}

type Result = { month: string; circle: string[]; medals: Medal[] };

/** Saves the finished months that weren't saved yet and returns all of them, oldest first. */
async function resultsOf(from: From, userId: string, first: string): Promise<Result[]> {
  const now = currentMonth();
  const saved = check<Result[]>(
    await from("competition_results").select("month, circle, medals").eq("user_id", userId),
  );
  const have = new Set(saved.map((r) => r.month));
  const open: string[] = [];
  for (let i = 1; i <= MAX_MONTHS_BACK; i++) {
    const month = addMonths(now, -i);
    if (month < first) break;
    if (!have.has(month)) open.push(month);
  }
  if (open.length) {
    const circle = [userId, ...(await friendsOf(from, userId))];
    for (const month of open) {
      // Without friends there is no competition, so no medals.
      const medals =
        circle.length > 1 ? medalsOf(userId, scoreboards(await logOf(from, month, circle))) : [];
      const row = { month, circle, medals };
      check(
        await from("competition_results").upsert(
          { user_id: userId, ...row },
          { onConflict: "user_id,month" },
        ),
      );
      saved.push(row);
    }
  }
  return saved.sort((a, b) => a.month.localeCompare(b.month));
}

export type Competition = {
  month: string;
  first: string;
  current: string;
  friends: number;
  people: Person[];
  boards: Record<Kind, Score[]>;
  genres: GenreBoard[];
  /** Yours: provisional while the month is running, final afterwards. */
  medals: Medal[];
};

export const competition = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        month: z
          .string()
          .regex(/^\d{4}-(0[1-9]|1[0-2])-01$/)
          .nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<Competition | null> => {
    const from = await openDb();
    const me = context.userId;
    const start = await firstMonth(from);
    if (!start) return null;
    const current = currentMonth();
    const oldest = addMonths(current, -MAX_MONTHS_BACK);
    const first = start < oldest ? oldest : start;
    const month = data.month && data.month >= first && data.month < current ? data.month : current;
    const done =
      month < current
        ? (await resultsOf(from, me, first)).find((r) => r.month === month)
        : undefined;
    const circle = done?.circle ?? [me, ...(await friendsOf(from, me))];
    const scores = scoreboards(circle.length > 1 ? await logOf(from, month, circle) : []);
    const medals = done?.medals ?? medalsOf(me, scores);
    // Someone who was in a past month may have blocked you or closed the profile since then.
    const hidden = done ? await hiddenFrom(from, me) : new Set<string>();
    const seen = (list: Score[]) => list.filter((s) => !hidden.has(s.id));
    const people = check<Person[]>(await from("profiles").select(PERSON).in("id", circle));
    return {
      month,
      first,
      current,
      friends: circle.length - 1,
      people: people.filter((p) => !hidden.has(p.id)),
      boards: {
        filme: seen(scores.boards.filme),
        serie: seen(scores.boards.serie),
        jogo: seen(scores.boards.jogo),
      },
      genres: scores.genres
        .map((g) => ({ ...g, top: seen(g.top) }))
        .filter((g) => g.top.length > 0),
      medals,
    };
  });

/** Medals someone won in finished months, latest first. */
export const profileMedals = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ month: string; medals: Medal[] }[]> => {
    const from = await openDb();
    const first = await firstMonth(from);
    if (!first) return [];
    if (data.userId !== context.userId && (await hiddenFrom(from, context.userId)).has(data.userId))
      return [];
    return (await resultsOf(from, data.userId, first))
      .filter((r) => r.medals.length > 0)
      .map(({ month, medals }) => ({ month, medals }))
      .reverse();
  });
