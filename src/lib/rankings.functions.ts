import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { addMonths, currentMonth } from "./competition";
import {
  closePeriods,
  eventsOf,
  factsOf,
  fandomsOf,
  firstMonth,
  friendsOf,
  MAX_MONTHS_BACK,
  outOfPublic,
  peopleBefore,
  rangeOf,
  resultsOf,
  today,
  type EventProgress,
} from "./competition-db";
import type { Title } from "./db";
import {
  check,
  hiddenFrom,
  missing,
  openDb,
  PERSON,
  rowsOrNone,
  type From,
  type Person,
} from "./people-db";
import {
  bigEnough,
  boardsOf,
  CATEGORIES,
  collectiveOf,
  collectiveTarget,
  endOf,
  isSeason,
  measure,
  METRIC_IDS,
  nextEvent,
  PERIOD,
  seasonOf,
  type Boards,
  type Category,
  type Collective,
  type Facts,
  type FandomScore,
  type Metric,
  type Occurrence,
} from "./rankings";

/**
 * Rankings, seasons, champions, challenges and personal goals (docs/banco/8-competicao-completa.sql).
 * Privacy: friends and groups follow hiddenFrom; anything shown to the whole site also leaves out
 * the people in outOfPublic. Goals only ever go to their owner.
 */
const uuid = z.string().uuid();
const SHOWN = 20;
const NOT_READY = "Esta parte da competição ainda não está disponível.";

/** The first month that can be opened, or null while the competition doesn't exist. */
async function oldestMonth(from: From): Promise<string | null> {
  const start = await firstMonth(from);
  const limit = addMonths(currentMonth(), -MAX_MONTHS_BACK);
  return start && (start < limit ? limit : start);
}
/** The period asked for when it can be opened, otherwise the current one of the same type. */
function pickPeriod(asked: string, first: string): string {
  const now = isSeason(asked) ? seasonOf(currentMonth()) : currentMonth();
  const oldest = isSeason(asked) ? seasonOf(first) : first;
  return asked >= oldest && asked <= now ? asked : now;
}
const periodInput = z.string().regex(PERIOD);

export type Scope = { type: "amigos" } | { type: "geral" } | { type: "grupo"; id: string };
export type Rankings = {
  period: string;
  /** Limits of the arrows. */
  first: string;
  current: string;
  /** People being compared; null in the general ranking. */
  size: number | null;
  boards: Boards;
  people: Person[];
  /** You don't appear in the general ranking: by choice, or because your profile isn't open. */
  out: "escolha" | "privacidade" | null;
};

export const rankings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        period: periodInput,
        scope: z.discriminatedUnion("type", [
          z.object({ type: z.literal("amigos") }),
          z.object({ type: z.literal("geral") }),
          z.object({ type: z.literal("grupo"), id: uuid }),
        ]),
      })
      .parse(d),
  )
  .handler(async ({ data: { scope, period: asked }, context }): Promise<Rankings | null> => {
    const me = context.userId;
    const from = await openDb();
    const first = await oldestMonth(from);
    if (!first) return null;
    const period = pickPeriod(asked, first);
    const current = isSeason(period) ? seasonOf(currentMonth()) : currentMonth();
    const hidden = await hiddenFrom(from, me);

    let ids: string[] | null = null;
    let allowed = (_id: string): boolean => true;
    let out: Rankings["out"] = null;
    if (scope.type === "geral") {
      const [excluded, choice] = await Promise.all([
        outOfPublic(from),
        from("competition_settings").select("public_ranking").eq("user_id", me).maybeSingle(),
      ]);
      allowed = (id) => !excluded.has(id);
      if (excluded.has(me))
        out =
          !missing(choice.error) &&
          check<{ public_ranking: boolean } | null>(choice)?.public_ranking === false
            ? "escolha"
            : "privacidade";
    } else if (scope.type === "grupo") {
      const members = rowsOrNone<{ user_id: string }>(
        await from("group_members").select("user_id").eq("group_id", scope.id),
      ).map((m) => m.user_id);
      if (!members.includes(me)) throw new Error("Você não está neste grupo.");
      ids = members.filter((id) => !hidden.has(id));
    } else {
      // A finished month keeps the circle it had.
      const done =
        !isSeason(period) && period < current
          ? (await resultsOf(from, me, first)).find((r) => r.month === period)
          : undefined;
      ids = done?.circle ?? [me, ...(await friendsOf(from, me))];
    }
    const inside = ids && new Set(ids);
    const all = boardsOf(
      await factsOf(from, rangeOf(period), ids),
      (id) => (!inside || inside.has(id)) && allowed(id),
    );
    // Blocked people lose the line, but the places stay the same for everyone.
    const boards = Object.fromEntries(
      CATEGORIES.map(({ id }) => [
        id,
        all[id].filter((e) => !hidden.has(e.id)).filter((e, i) => i < SHOWN || e.id === me),
      ]),
    ) as Boards;
    const shown = [...new Set(Object.values(boards).flatMap((b) => b.map((e) => e.id)))];
    const people = shown.length
      ? check<Person[]>(await from("profiles").select(PERSON).in("id", shown))
      : [];
    return {
      period,
      first: isSeason(period) ? seasonOf(first) : first,
      current,
      size: ids && ids.length,
      boards,
      people,
      out,
    };
  });

export const setPublicRanking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const r = await (
      await openDb()
    )("competition_settings").upsert(
      { user_id: context.userId, public_ranking: data.on },
      { onConflict: "user_id" },
    );
    if (missing(r.error)) throw new Error(NOT_READY);
    check(r);
    return { ok: true };
  });

type FandomTitle = Pick<Title, "id" | "name" | "kind" | "year" | "hue">;
export type FandomRanking = {
  period: string;
  first: string;
  current: string;
  mine: string[];
  list: (FandomScore & { title: FandomTitle })[];
};
export const fandomRanking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ period: periodInput }).parse(d))
  .handler(async ({ data, context }): Promise<FandomRanking | null> => {
    const from = await openDb();
    const first = await oldestMonth(from);
    if (!first) return null;
    const period = pickPeriod(data.period, first);
    const [facts, out, style] = await Promise.all([
      factsOf(from, rangeOf(period), null),
      outOfPublic(from),
      from("profile_styles")
        .select("fandoms:data->fandoms")
        .eq("user_id", context.userId)
        .maybeSingle(),
    ]);
    const saved = missing(style.error) ? null : check<{ fandoms: unknown } | null>(style)?.fandoms;
    const mine = Array.isArray(saved) ? saved.filter((f) => typeof f === "string") : [];
    const list = (await fandomsOf(from, facts, out)).filter(
      (f, i) => i < SHOWN || mine.includes(f.id),
    );
    const titles = new Map(
      list.length
        ? check<FandomTitle[]>(
            await from("titles")
              .select("id, name, kind, year, hue")
              .in(
                "id",
                list.map((f) => f.id),
              ),
          ).map((t) => [t.id, t])
        : [],
    );
    return {
      period,
      first: isSeason(period) ? seasonOf(first) : first,
      current: isSeason(period) ? seasonOf(currentMonth()) : currentMonth(),
      mine,
      list: list.flatMap((f) => {
        const title = titles.get(f.id);
        return title ? [{ ...f, title }] : [];
      }),
    };
  });

export type ChampionPeriod = {
  period: string;
  fandom: { title: FandomTitle; points: number } | null;
  winners: { category: Category; place: number; what: string; person: Person }[];
};
export const champions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ChampionPeriod[] | null> => {
    const from = await openDb();
    const first = await oldestMonth(from);
    if (!first || !(await closePeriods(from, first))) return null;
    const [periods, hidden, out] = await Promise.all([
      from("competition_periods")
        .select("period, fandom_points, titles(id, name, kind, year, hue)")
        .order("period", { ascending: false })
        .limit(40),
      hiddenFrom(from, context.userId),
      outOfPublic(from),
    ]);
    const list =
      check<{ period: string; fandom_points: number; titles: FandomTitle | null }[]>(periods);
    if (!list.length) return [];
    const winners = check<
      {
        period: string;
        category: string;
        place: number;
        what: string;
        profiles: Person | null;
      }[]
    >(
      await from("competition_champions")
        .select(`period, category, place, what, profiles(${PERSON})`)
        .in(
          "period",
          list.map((p) => p.period),
        )
        .in(
          "category",
          CATEGORIES.map((c) => c.id),
        )
        .order("place", { ascending: true })
        .limit(1000),
    );
    return (
      list
        .map((p) => ({
          period: p.period,
          fandom: p.titles && { title: p.titles, points: p.fandom_points },
          winners: winners.flatMap((w) =>
            // Whoever left the general ranking since then also leaves its history.
            w.period === p.period &&
            w.profiles &&
            !hidden.has(w.profiles.id) &&
            !out.has(w.profiles.id)
              ? [
                  {
                    category: w.category as Category,
                    place: w.place,
                    what: w.what,
                    person: w.profiles,
                  },
                ]
              : [],
          ),
        }))
        // Latest first; the season comes before its last month.
        .sort(
          (a, b) =>
            endOf(b.period).localeCompare(endOf(a.period)) ||
            Number(isSeason(b.period)) - Number(isSeason(a.period)),
        )
    );
  });

export type Challenges = {
  /** Medals can only be saved after the script of this part runs. */
  supported: boolean;
  collective: (Pick<Collective, "id" | "name" | "text" | "metric"> & {
    target: number;
    total: number;
    mine: number;
    people: number;
  })[];
  events: EventProgress[];
  next: Occurrence;
  today: string;
};
export const challenges = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Challenges | null> => {
    const me = context.userId;
    const from = await openDb();
    const first = await oldestMonth(from);
    if (!first) return null;
    if (!(await closePeriods(from, first)))
      return {
        supported: false,
        collective: [],
        events: [],
        next: nextEvent(today()),
        today: today(),
      };
    const month = currentMonth();
    const [facts, size, events] = await Promise.all([
      factsOf(from, rangeOf(month), null),
      peopleBefore(from, month),
      eventsOf(from, me),
    ]);
    return {
      supported: true,
      // Only sums leave the server here, so everyone's part counts, whatever their privacy.
      collective: collectiveOf(month).map((c) => {
        const each = measure(c.metric, facts, c.genres);
        return {
          id: c.id,
          name: c.name,
          text: c.text,
          metric: c.metric,
          target: collectiveTarget(c, size),
          total: [...each.values()].reduce((a, b) => a + b, 0),
          mine: each.get(me) ?? 0,
          people: each.size,
        };
      }),
      // An event that ended without the medal can't be finished anymore.
      events: events.filter((o) => o.earned || o.end > today()),
      next: nextEvent(today()),
      today: today(),
    };
  });

/* ---------- Personal goals ---------- */
const MAX_GOALS = 10;
export type Goal = {
  id: string;
  metric: Metric;
  target: number;
  period: string;
  done: number;
  running: boolean;
};
type GoalRow = Pick<Goal, "id" | "metric" | "target" | "period">;
const running = (period: string) => endOf(period) > currentMonth();

export const myGoals = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Goal[] | null> => {
    const me = context.userId;
    const from = await openDb();
    const r = await from("personal_goals")
      .select("id, metric, target, period")
      .eq("user_id", me)
      .order("created_at", { ascending: false })
      .limit(40);
    if (missing(r.error)) return null;
    const rows = check<GoalRow[]>(r).filter((g) => METRIC_IDS.includes(g.metric));
    const facts = new Map<string, Facts>(
      await Promise.all(
        [...new Set(rows.map((g) => g.period))].map(
          async (p) => [p, await factsOf(from, rangeOf(p), [me])] as const,
        ),
      ),
    );
    return rows.map((g) => ({
      ...g,
      done: measure(g.metric, facts.get(g.period)!).get(me) ?? 0,
      running: running(g.period),
    }));
  });

export const addGoal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        metric: z.enum(METRIC_IDS),
        target: z.number().int().min(1).max(1000),
        season: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data: { metric, target, season }, context }) => {
    const from = await openDb();
    const period = season ? seasonOf(currentMonth()) : currentMonth();
    const r = await from("personal_goals")
      .select("period, metric")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (missing(r.error)) throw new Error(NOT_READY);
    const open = check<GoalRow[]>(r).filter((g) => running(g.period));
    if (open.some((g) => g.metric === metric && g.period === period))
      throw new Error("Você já tem uma meta destas neste prazo.");
    if (open.length >= MAX_GOALS)
      throw new Error(`Você pode ter até ${MAX_GOALS} metas ao mesmo tempo.`);
    check(await from("personal_goals").insert({ user_id: context.userId, metric, target, period }));
    return { ok: true };
  });

export const removeGoal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    check(
      await (
        await openDb()
      )("personal_goals")
        .delete()
        .eq("id", data.id)
        .eq("user_id", context.userId),
    );
    return { ok: true };
  });

/* ---------- Votes on lists ---------- */
type VotedList = { user_id: string; is_public: boolean; list_items: { count: number }[] };
async function openList(from: From, me: string, id: string): Promise<VotedList | null> {
  const [r, hidden] = await Promise.all([
    from("lists").select("user_id, is_public, list_items(count)").eq("id", id).maybeSingle(),
    hiddenFrom(from, me),
  ]);
  if (missing(r.error)) return null;
  const list = check<VotedList | null>(r);
  return list?.is_public && !hidden.has(list.user_id) ? list : null;
}

export type ListVotes = { votes: number; mine: boolean; can: "sim" | "dona" | "curta" };
export const listVotes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ listId: uuid }).parse(d))
  .handler(async ({ data, context }): Promise<ListVotes | null> => {
    const from = await openDb();
    const list = await openList(from, context.userId, data.listId);
    if (!list) return null;
    const [total, own] = await Promise.all([
      from("list_votes")
        .select("user_id", { count: "exact", head: true })
        .eq("list_id", data.listId),
      from("list_votes")
        .select("user_id")
        .eq("list_id", data.listId)
        .eq("user_id", context.userId)
        .maybeSingle(),
    ]);
    if (missing(own.error)) return null;
    return {
      votes: total.count ?? 0,
      mine: !!check(own),
      can: list.user_id === context.userId ? "dona" : bigEnough(list) ? "sim" : "curta",
    };
  });

export const voteList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ listId: uuid, on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const from = await openDb();
    if (!data.on) {
      check(await from("list_votes").delete().eq("list_id", data.listId).eq("user_id", me));
      return { ok: true };
    }
    const list = await openList(from, me, data.listId);
    if (!list) throw new Error("Esta lista não está disponível.");
    if (list.user_id === me) throw new Error("Você não pode votar na sua própria lista.");
    if (!bigEnough(list)) throw new Error("Esta lista ainda tem poucos títulos para votar.");
    check(
      await from("list_votes").upsert(
        { list_id: data.listId, user_id: me },
        { onConflict: "list_id,user_id" },
      ),
    );
    return { ok: true };
  });
