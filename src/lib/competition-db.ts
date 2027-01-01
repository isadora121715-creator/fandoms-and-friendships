import {
  addMonths,
  currentMonth,
  medalsOf,
  scoreboards,
  type LogRow,
  type Medal,
} from "./competition";
import { check, hiddenFrom, missing, rowsOrNone, type From, type Q } from "./people-db";
import {
  boardsOf,
  championMedal,
  collectiveOf,
  collectiveTarget,
  endOf,
  eventMedal,
  fandomBoard,
  firstMonthOf,
  isSeason,
  measure,
  metricAmount,
  monthsOf,
  occurrences,
  openEvents,
  podium,
  seasonOf,
  shiftPeriod,
  startsAt,
  type Facts,
  type Occurrence,
} from "./rankings";

/**
 * Database side of the competition, shared by competition.functions.ts and
 * rankings.functions.ts. Only call these inside server handlers.
 */
const PAGE = 1000;
const MAX_CIRCLE = 200;
export const MAX_MONTHS_BACK = 12;

export async function friendsOf(from: From, userId: string): Promise<string[]> {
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
export async function logOf(from: From, month: string, ids: string[]): Promise<LogRow[]> {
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
export async function firstMonth(from: From): Promise<string | null> {
  const r = await from("watch_log").select("month").order("month", { ascending: true }).limit(1);
  if (missing(r.error)) return null;
  return check<{ month: string }[]>(r)[0]?.month ?? currentMonth();
}

export type Result = { month: string; circle: string[]; medals: Medal[] };

/** Saves the finished months that weren't saved yet and returns all of them, oldest first. */
export async function resultsOf(from: From, userId: string, first: string): Promise<Result[]> {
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

/** Today in Brazil, as YYYY-MM-DD. */
export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

/** Every row of a query, or none while its table doesn't exist. */
export async function every<T>(make: () => Q, order: string[]): Promise<T[]> {
  const rows: T[] = [];
  for (let i = 0; ; i += PAGE) {
    let q = make();
    for (const col of order) q = q.order(col, { ascending: true });
    const page = rowsOrNone<T>(await q.range(i, i + PAGE - 1));
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

export type Range = { months: string[]; start: string; end: string };
export const rangeOf = (period: string): Range => ({
  months: monthsOf(period),
  start: firstMonthOf(period),
  end: endOf(period),
});
/** From one day to the day before `end`. */
export function rangeOfDays(start: string, end: string): Range {
  const months: string[] = [];
  for (let m = `${start.slice(0, 7)}-01`; m < end; m = addMonths(m, 1)) months.push(m);
  return { months, start, end };
}

const LOG = "user_id, title_id, month, day, titles(kind, genres)";
/** What these people (null = everyone) did in the range. */
export async function factsOf(from: From, range: Range, ids: string[] | null): Promise<Facts> {
  const of = (table: string, cols: string) => {
    const q = from(table).select(cols);
    return ids ? q.in("user_id", ids) : q;
  };
  const during = (table: string, cols: string, at = "created_at") =>
    of(table, cols).gte(at, startsAt(range.start)).lt(at, startsAt(range.end));
  const logged = ["user_id", "month", "title_id", "season", "episode"];
  const previous = [1, 2, 3].map((i) => addMonths(range.months[0]!, -i));
  const [log, before, posts, tiers, lists, votes, arcade] = await Promise.all([
    every<Facts["log"][number]>(() => of("watch_log", LOG).in("month", range.months), logged),
    every<Facts["log"][number]>(() => of("watch_log", LOG).in("month", previous), logged),
    every<Facts["posts"][number]>(
      () =>
        during(
          "posts",
          "id, user_id, body, is_review, spoiler, title_id, titles(name), " +
            "post_likes(user_id), comments(user_id)",
        ),
      ["id"],
    ),
    every<Facts["tiers"][number]>(
      () => during("tier_lists", "user_id, tier_list_comments(user_id)"),
      ["id"],
    ),
    every<Facts["lists"][number]>(
      () => during("lists", "user_id, list_items(count)").eq("is_public", true),
      ["id"],
    ),
    // Whoever votes doesn't matter here, only whose list it is: boardsOf keeps the right people.
    every<Facts["votes"][number]>(
      () =>
        from("list_votes")
          .select("user_id, lists(id, user_id, name, is_public, list_items(count))")
          .gte("created_at", startsAt(range.start))
          .lt("created_at", startsAt(range.end)),
      ["list_id", "user_id"],
    ),
    every<Facts["arcade"][number]>(
      () => during("arcade_rounds", "user_id, game, score, finished_at", "finished_at"),
      ["id"],
    ),
  ]);
  const inside = log.filter((r) => r.day >= range.start && r.day < range.end);
  return { log: inside, before, posts, tiers, lists, votes, arcade };
}

/** People who don't appear in anything shown to strangers. */
export async function outOfPublic(from: From): Promise<Set<string>> {
  const [closed, shy, left, off] = await Promise.all([
    from("privacy_settings").select("user_id").in("profile_visibility", ["sigo", "ninguem"]),
    from("privacy_settings").select("user_id").eq("discoverable", false),
    from("competition_settings").select("user_id").eq("public_ranking", false),
    from("profile_styles").select("user_id").eq("data->hideActivity", true),
  ]);
  return new Set(
    [closed, shy, left, off].flatMap((r) =>
      rowsOrNone<{ user_id: string }>(r).map((x) => x.user_id),
    ),
  );
}

export async function fandomsOf(from: From, facts: Facts, out: Set<string>) {
  const styles = await every<{ user_id: string; fandoms: unknown }>(
    () => from("profile_styles").select("user_id, fandoms:data->fandoms"),
    ["user_id"],
  );
  return fandomBoard(
    styles.flatMap((s) =>
      Array.isArray(s.fandoms) && !out.has(s.user_id)
        ? [{ user_id: s.user_id, fandoms: s.fandoms.filter((f) => typeof f === "string") }]
        : [],
    ),
    facts,
  );
}

export async function peopleBefore(from: From, month: string): Promise<number> {
  const r = await from("profiles")
    .select("id", { count: "exact", head: true })
    .lt("created_at", startsAt(month));
  if (r.error) throw new Error(r.error.message);
  return r.count ?? 0;
}

/**
 * Saves the podium of finished months and seasons the first time anyone needs it, so champions
 * don't change afterwards. Answers false while the tables don't exist.
 */
export async function closePeriods(from: From, first: string): Promise<boolean> {
  const r = await from("competition_periods").select("period");
  if (missing(r.error)) return false;
  const closed = new Set(check<{ period: string }[]>(r).map((x) => x.period));
  const now = currentMonth();
  const open: string[] = [];
  for (let m = first; m < now; m = addMonths(m, 1)) open.push(m);
  for (let s = seasonOf(first); endOf(s) <= now; s = shiftPeriod(s, 1)) open.push(s);
  const pending = open.filter((p) => !closed.has(p));
  if (!pending.length) return true;
  const out = await outOfPublic(from);
  for (const period of pending) {
    const facts = await factsOf(from, rangeOf(period), null);
    const rows: Record<string, unknown>[] = podium(boardsOf(facts, (id) => !out.has(id))).map(
      (w) => ({ period, ...w }),
    );
    if (!isSeason(period)) {
      const people = await peopleBefore(from, period);
      for (const c of collectiveOf(period)) {
        const each = measure(c.metric, facts, c.genres);
        const total = [...each.values()].reduce((a, b) => a + b, 0);
        if (total < collectiveTarget(c, people)) continue;
        for (const [user_id, n] of each)
          rows.push({
            period,
            category: `desafio:${c.id}`,
            user_id,
            place: 1,
            n,
            what: metricAmount(c.metric, n),
          });
      }
    }
    if (rows.length)
      check(
        await from("competition_champions").upsert(rows, {
          onConflict: "period,category,user_id",
        }),
      );
    const top = (await fandomsOf(from, facts, out))[0];
    check(
      await from("competition_periods").upsert(
        {
          period,
          fandom_id: top?.points ? top.id : null,
          fandom_points: top?.points ?? 0,
        },
        { onConflict: "period" },
      ),
    );
  }
  return true;
}

export type EventProgress = Occurrence & { done: number[]; earned: boolean };
/** Progress in the events still open, saving the medal of each one just completed. */
export async function eventsOf(from: From, userId: string): Promise<EventProgress[]> {
  const day = today();
  const open = openEvents(day);
  const saved = new Set(
    rowsOrNone<{ event: string; year: number }>(
      await from("event_medals").select("event, year").eq("user_id", userId),
    ).map((e) => `${e.event} ${e.year}`),
  );
  return Promise.all(
    open.map(async (o) => {
      const had = saved.has(`${o.event.id} ${o.year}`);
      if (had && o.end <= day)
        return { ...o, done: o.event.tasks.map((t) => t.target), earned: true };
      const facts = await factsOf(from, rangeOfDays(o.start, o.end), [userId]);
      const done = o.event.tasks.map((t) => measure(t.metric, facts, t.genres).get(userId) ?? 0);
      const complete = o.event.tasks.every((t, i) => done[i]! >= t.target);
      if (complete && !had)
        check(
          await from("event_medals").upsert(
            { user_id: userId, event: o.event.id, year: o.year },
            { onConflict: "user_id,event,year" },
          ),
        );
      // A medal already won stays, even if the person later deletes what counted.
      return { ...o, done, earned: had || complete };
    }),
  );
}

/** Medals of the general ranking, collective challenges and events. */
export async function specialMedals(
  from: From,
  userId: string,
  first: string,
  own: boolean,
): Promise<{ month: string; medals: Medal[] }[]> {
  if (!(await closePeriods(from, first))) return [];
  if (own) await eventsOf(from, userId);
  const [champion, events] = await Promise.all([
    from("competition_champions").select("period, category, place, n, what").eq("user_id", userId),
    from("event_medals").select("event, year").eq("user_id", userId),
  ]);
  return [
    ...check<Parameters<typeof championMedal>[0][]>(champion).map((c) => ({
      month: firstMonthOf(c.period),
      medals: [championMedal(c)],
    })),
    ...check<{ event: string; year: number }[]>(events).flatMap((e) => {
      const medal = eventMedal(e);
      const when = occurrences(e.year).find((o) => o.event.id === e.event);
      return medal && when ? [{ month: `${when.start.slice(0, 7)}-01`, medals: [medal] }] : [];
    }),
  ];
}
