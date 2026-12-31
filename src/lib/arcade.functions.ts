import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  duelState,
  GAME_IDS,
  hintsLeft,
  pointsOf,
  QUESTIONS,
  rank,
  themesOf,
  validPick,
  viewRound,
  weekStart,
  type DuelView,
  type Game,
  type Question,
  type Ranked,
  type Round,
  type RoundRow,
} from "./arcade";
import type { CatalogTitle } from "./arcade-build";
import {
  blockedWith,
  check,
  follows,
  hiddenFrom,
  missing,
  openDb,
  PERSON,
  type From,
  type Person,
} from "./people-db";

/**
 * Lorebox Arcade. Rounds live on the server with their answers (docs/banco/7-arcade.sql); the
 * browser only gets what viewRound shows, and every answer and hint is checked here.
 */
const uuid = z.string().uuid();
const ROUND = "id, user_id, game, theme, questions, results, step, hints, score, finished_at";
const RECENT_ROUNDS = 8;
const MAX_WAITING = 20;
const NOT_READY = "O Arcade ainda não está disponível.";

async function catalogOf(from: From, theme: string): Promise<CatalogTitle[]> {
  const kinds = theme === "tudo" ? ["jogo", "serie", "filme"] : [theme];
  // One query per kind: each answer from the database has at most 1000 rows.
  const pages = await Promise.all(
    kinds.map((k) =>
      from("titles")
        .select("id, name, kind, year, genres")
        .eq("kind", k)
        .order("id", { ascending: true })
        .limit(1000),
    ),
  );
  return pages.flatMap((p) => check<CatalogTitle[]>(p));
}

async function insertRound(
  from: From,
  row: { user_id: string; game: Game; theme: string; questions: Question[] },
): Promise<RoundRow> {
  const r = await from("arcade_rounds").insert(row).select(ROUND).single();
  if (missing(r.error)) throw new Error(NOT_READY);
  return check<RoundRow>(r);
}

async function myRound(from: From, me: string, id: string): Promise<RoundRow> {
  const r = await from("arcade_rounds").select(ROUND).eq("id", id).eq("user_id", me).maybeSingle();
  if (missing(r.error)) throw new Error(NOT_READY);
  const row = check<RoundRow | null>(r);
  if (!row) throw new Error("Esta rodada não existe mais.");
  return row;
}

export const startRound = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({ game: z.enum(GAME_IDS), theme: z.string().max(40) })
      .refine((v) => themesOf(v.game).some((t) => t.id === v.theme))
      .parse(d),
  )
  .handler(async ({ data: { game, theme }, context }): Promise<Round> => {
    const from = await openDb();
    const last = await from("arcade_rounds")
      .select("questions")
      .eq("user_id", context.userId)
      .eq("game", game)
      .order("created_at", { ascending: false })
      .limit(RECENT_ROUNDS);
    if (missing(last.error)) throw new Error(NOT_READY);
    const recent = check<{ questions: Question[] }[]>(last).flatMap((r) =>
      r.questions.map((q) => q.key),
    );
    const { buildRound } = await import("./arcade-build");
    const catalog = game === "quiz" || game === "duelo" ? [] : await catalogOf(from, theme);
    const questions = buildRound(game, theme, catalog, recent);
    if (questions.length < QUESTIONS) throw new Error("Faltam títulos para montar esta rodada.");
    return viewRound(await insertRound(from, { user_id: context.userId, game, theme, questions }));
  });

/** Saves only if nobody moved the round meanwhile (a double tap, another tab). */
async function advance(from: From, before: RoundRow, change: Partial<RoundRow>): Promise<Round> {
  const saved = check<RoundRow[]>(
    await from("arcade_rounds")
      .update(change)
      .eq("id", before.id)
      .eq("step", before.step)
      .eq("hints", before.hints)
      .select(ROUND),
  );
  return viewRound(saved[0] ?? (await myRound(from, before.user_id, before.id)));
}

export const takeHint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid, step: z.number().int() }).parse(d))
  .handler(async ({ data, context }): Promise<Round> => {
    const from = await openDb();
    const r = await myRound(from, context.userId, data.id);
    const q = r.questions[r.step];
    if (!q || r.step !== data.step || hintsLeft(q, r.hints) < 1) return viewRound(r);
    return advance(from, r, { hints: r.hints + 1 });
  });

export const answerRound = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({ id: uuid, step: z.number().int(), pick: z.array(z.number().int()).min(1).max(10) })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<Round> => {
    const from = await openDb();
    const r = await myRound(from, context.userId, data.id);
    const q = r.questions[r.step];
    if (!q || r.step !== data.step) return viewRound(r);
    if (!validPick(q, data.pick)) throw new Error("Resposta inválida.");
    const points = pointsOf(q, data.pick, r.hints);
    const step = r.step + 1;
    return advance(from, r, {
      results: [...r.results, { pick: data.pick, points }],
      score: r.score + points,
      step,
      hints: 0,
      finished_at: step === r.questions.length ? new Date().toISOString() : null,
    });
  });

type DuelRow = {
  id: string;
  challenger_id: string;
  opponent_id: string;
  declined: boolean;
  opponent_round_id: string | null;
  challenger: Person | null;
  opponent: Person | null;
  first: { id: string; game: Game; theme: string; score: number } | null;
  second: { id: string; score: number; finished_at: string | null } | null;
};
const DUEL =
  "id, challenger_id, opponent_id, declined, opponent_round_id, " +
  `challenger:profiles!arcade_duels_challenger_id_fkey(${PERSON}), ` +
  `opponent:profiles!arcade_duels_opponent_id_fkey(${PERSON}), ` +
  "first:arcade_rounds!arcade_duels_round_id_fkey(id, game, theme, score), " +
  "second:arcade_rounds!arcade_duels_opponent_round_id_fkey(id, score, finished_at)";

function viewDuel(d: DuelRow, me: string): DuelView | null {
  const mine = d.challenger_id === me;
  const rival = mine ? d.opponent : d.challenger;
  if (!rival || !d.first) return null;
  const done = !!d.second?.finished_at;
  const state = duelState({ mine, declined: d.declined, opponentDone: done });
  if (state === "recusado" && !mine) return null;
  return {
    id: d.id,
    rival,
    game: d.first.game,
    theme: d.first.theme,
    state,
    mine: mine ? d.first.score : done ? d.second!.score : null,
    theirs: done ? (mine ? d.second!.score : d.first.score) : null,
    round: mine ? d.first.id : (d.second?.id ?? null),
  };
}

async function duelsOf(from: From, me: string): Promise<DuelView[]> {
  const list = (col: string) =>
    from("arcade_duels")
      .select(DUEL)
      .eq(col, me)
      .order("created_at", { ascending: false })
      .limit(30);
  const [sent, received, blocked] = await Promise.all([
    list("challenger_id"),
    list("opponent_id"),
    blockedWith(from, me),
  ]);
  const order: DuelView["state"][] = ["sua-vez", "esperando", "fim", "recusado"];
  return [...check<DuelRow[]>(received), ...check<DuelRow[]>(sent)]
    .flatMap((d) => viewDuel(d, me) ?? [])
    .filter((d) => !blocked.has(d.rival.id))
    .sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state));
}

export type ArcadeHome = {
  supported: boolean;
  best: Partial<Record<Game, number>>;
  duels: DuelView[];
  ranking: Ranked[];
};
export const arcadeHome = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArcadeHome> => {
    const me = context.userId;
    const from = await openDb();
    const records = await Promise.all(
      GAME_IDS.map((g) =>
        from("arcade_rounds")
          .select("score")
          .eq("user_id", me)
          .eq("game", g)
          .gt("score", 0)
          .order("score", { ascending: false })
          .limit(1),
      ),
    );
    if (missing(records[0]!.error)) return { supported: false, best: {}, duels: [], ranking: [] };
    const best: ArcadeHome["best"] = {};
    GAME_IDS.forEach((g, i) => {
      const top = check<{ score: number }[]>(records[i]!)[0];
      if (top) best[g] = top.score;
    });
    const [following, hidden, duels] = await Promise.all([
      from("follows").select("following_id").eq("follower_id", me),
      hiddenFrom(from, me),
      duelsOf(from, me),
    ]);
    const ids = [
      me,
      ...check<{ following_id: string }[]>(following)
        .map((f) => f.following_id)
        .filter((id) => !hidden.has(id)),
    ].slice(0, 200);
    const [rounds, people] = await Promise.all([
      from("arcade_rounds")
        .select("user_id, game, score")
        .in("user_id", ids)
        .gt("finished_at", weekStart())
        .order("score", { ascending: false })
        .limit(1000),
      from("profiles").select(PERSON).in("id", ids),
    ]);
    return {
      supported: true,
      best,
      duels,
      ranking: rank(check(rounds), new Map(check<Person[]>(people).map((p) => [p.id, p]))),
    };
  });

/** How many challenges wait for you, for the menu. */
export const waitingDuels = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<number> => {
    const from = await openDb();
    const r = await from("arcade_duels")
      .select(
        "challenger_id, second:arcade_rounds!arcade_duels_opponent_round_id_fkey(finished_at)",
      )
      .eq("opponent_id", context.userId)
      .eq("declined", false)
      .order("created_at", { ascending: false })
      .limit(30);
    if (missing(r.error)) return 0;
    const rows = check<{ challenger_id: string; second: { finished_at: string | null } | null }[]>(
      r,
    ).filter((d) => !d.second?.finished_at);
    if (!rows.length) return 0;
    const blocked = await blockedWith(from, context.userId);
    return rows.filter((d) => !blocked.has(d.challenger_id)).length;
  });

/** People you can challenge: they follow you, and nobody blocked anybody. */
export const rivals = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Person[]> => {
    const from = await openDb();
    const [rows, blocked] = await Promise.all([
      from("follows")
        .select(`person:profiles!follows_follower_id_fkey(${PERSON})`)
        .eq("following_id", context.userId)
        .limit(500),
      blockedWith(from, context.userId),
    ]);
    return check<{ person: Person | null }[]>(rows)
      .flatMap((r) => r.person ?? [])
      .filter((p) => !blocked.has(p.id))
      .sort((a, b) => a.display_name.localeCompare(b.display_name, "pt-BR"));
  });

export const challenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ roundId: uuid, friendId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const from = await openDb();
    const round = await myRound(from, me, data.roundId);
    if (!round.finished_at) throw new Error("Termine a rodada antes de desafiar.");
    const [allowed, blocked, sent, copy] = await Promise.all([
      follows(from, data.friendId, me),
      blockedWith(from, me),
      from("arcade_duels")
        .select(DUEL)
        .eq("challenger_id", me)
        .eq("declined", false)
        .order("created_at", { ascending: false })
        .limit(200),
      from("arcade_duels").select("challenger_id").eq("opponent_round_id", round.id).maybeSingle(),
    ]);
    if (data.friendId === me || !allowed || blocked.has(data.friendId))
      throw new Error("Você só pode desafiar quem segue você.");
    if (check<{ challenger_id: string } | null>(copy)?.challenger_id === data.friendId)
      throw new Error("Esta pessoa já jogou esta rodada. Comece outra para desafiar de volta.");
    const waiting = check<DuelRow[]>(sent).filter((d) => !d.second?.finished_at);
    if (waiting.length >= MAX_WAITING)
      throw new Error("Você já tem muitos desafios esperando resposta.");
    const r = await from("arcade_duels").insert({
      round_id: round.id,
      challenger_id: me,
      opponent_id: data.friendId,
    });
    if (r.error?.code === "23505") throw new Error("Você já desafiou esta pessoa nesta rodada.");
    check(r);
    return { ok: true };
  });

async function challengeForMe(from: From, me: string, id: string) {
  const d = check<
    | (Pick<DuelRow, "challenger_id" | "declined" | "opponent_round_id"> & {
        first: Pick<RoundRow, "game" | "theme" | "questions"> | null;
      })
    | null
  >(
    await from("arcade_duels")
      .select(
        "challenger_id, declined, opponent_round_id, " +
          "first:arcade_rounds!arcade_duels_round_id_fkey(game, theme, questions)",
      )
      .eq("id", id)
      .eq("opponent_id", me)
      .maybeSingle(),
  );
  if (!d?.first || d.declined || (await blockedWith(from, me)).has(d.challenger_id))
    throw new Error("Este desafio não está mais disponível.");
  return { ...d, first: d.first };
}

/** Accepts a challenge: opens your copy of the same questions, or goes on with it. */
export const acceptDuel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }): Promise<Round> => {
    const me = context.userId;
    const from = await openDb();
    const d = await challengeForMe(from, me, data.id);
    if (d.opponent_round_id) return viewRound(await myRound(from, me, d.opponent_round_id));
    const { game, theme, questions } = d.first;
    const mine = await insertRound(from, { user_id: me, game, theme, questions });
    // Two taps at once: only the first copy stays.
    const linked = check<unknown[]>(
      await from("arcade_duels")
        .update({ opponent_round_id: mine.id })
        .eq("id", data.id)
        .is("opponent_round_id", null)
        .select("id"),
    );
    if (linked.length) return viewRound(mine);
    check(await from("arcade_rounds").delete().eq("id", mine.id));
    const now = await challengeForMe(from, me, data.id);
    return viewRound(await myRound(from, me, now.opponent_round_id!));
  });

export const declineDuel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    await challengeForMe(from, context.userId, data.id);
    check(
      await from("arcade_duels")
        .update({ declined: true })
        .eq("id", data.id)
        .eq("opponent_id", context.userId),
    );
    return { ok: true };
  });

export type RoundPage = { round: Round; duels: DuelView[] };
export const roundPage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }): Promise<RoundPage> => {
    const from = await openDb();
    const round = viewRound(await myRound(from, context.userId, data.id));
    const duels = round.finished ? await duelsOf(from, context.userId) : [];
    return { round, duels: duels.filter((d) => d.round === round.id) };
  });
