import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  addMonths,
  currentMonth,
  medalsOf,
  scoreboards,
  type GenreBoard,
  type Medal,
  type Score,
} from "./competition";
import {
  firstMonth,
  friendsOf,
  logOf,
  MAX_MONTHS_BACK,
  resultsOf,
  specialMedals,
} from "./competition-db";
import type { ScreenKind as Kind } from "./db";
import { check, hiddenFrom, openDb, PERSON, type Person } from "./people-db";

/**
 * Monthly competition between friends (people who follow each other). Database triggers fill
 * watch_log whenever someone marks a film, episode or game. A finished month is saved in
 * competition_results the first time it is needed, so its medals never change afterwards.
 * Until the tables exist (docs/banco/4-competicao.sql) the feature stays hidden.
 */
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
    const [months, special] = await Promise.all([
      resultsOf(from, data.userId, first),
      specialMedals(from, data.userId, first, data.userId === context.userId),
    ]);
    return [...months, ...special]
      .filter((r) => r.medals.length > 0)
      .map(({ month, medals }) => ({ month, medals }))
      .sort((a, b) => b.month.localeCompare(a.month));
  });
