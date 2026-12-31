import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { chapterActivities } from "./activity.functions";
import {
  datesProblem,
  DIARY_STATUS_IDS,
  isShotOf,
  MAX_CHAPTERS,
  MAX_IMAGES,
  type Diary,
  type DiaryCard,
  type DiaryTitle,
  type DiaryValues,
  type Shot,
} from "./diaries";
import { dropDiaryFolder, dropShots, saveShot, signShots } from "./diary-db";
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

/**
 * Diaries of playing and watching (docs/banco/10-diarios.sql). The tables are closed to clients:
 * private diaries only ever go to their owner, public ones respect blocks and restricted
 * profiles, and personal notes never leave for anyone else.
 */
const uuid = z.string().uuid();
const one = (d: unknown) => z.object({ id: uuid }).parse(d);
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => new Date(`${d}T00:00:00Z`).toJSON()?.startsWith(d), "Data inválida.");
const MAX_DIARIES = 100;
const CARD =
  "id, user_id, name, subtitle, status, is_public, updated_at, " +
  `titles(id, name, kind, year, hue), profiles(${PERSON}), diary_chapters(created_at)`;

type CardRow = Omit<DiaryCard, "title" | "owner" | "chapters" | "fresh"> & {
  titles: DiaryTitle | null;
  profiles: Person | null;
  diary_chapters: { created_at: string }[];
};
/** Cards this person may see. `seen` says until when each followed diary was read. */
function cards(rows: CardRow[], me: string, hidden: Set<string>, seen?: Map<string, string>) {
  return rows.flatMap(({ titles, profiles, diary_chapters, ...d }): DiaryCard[] => {
    if (!titles || !profiles) return [];
    if (d.user_id !== me && (!d.is_public || hidden.has(d.user_id))) return [];
    const last = seen?.get(d.id);
    return [
      {
        ...d,
        title: titles,
        owner: profiles,
        chapters: diary_chapters.length,
        fresh: last
          ? diary_chapters.filter((c) => Date.parse(c.created_at) > Date.parse(last)).length
          : 0,
      },
    ];
  });
}

async function ownDiary(from: From, id: string, me: string) {
  const d = check<{ id: string } | null>(
    await from("diaries").select("id").eq("id", id).eq("user_id", me).maybeSingle(),
  );
  if (!d) throw new Error("Este diário não existe ou não é seu.");
}

export type DiaryHome = {
  supported: boolean;
  mine: DiaryCard[];
  following: DiaryCard[];
  discover: DiaryCard[];
};
export const diaryHome = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DiaryHome> => {
    const me = context.userId;
    const from = await openDb();
    const [mine, followed, recent, hidden, shy] = await Promise.all([
      from("diaries")
        .select(CARD)
        .eq("user_id", me)
        .order("updated_at", { ascending: false })
        .limit(MAX_DIARIES),
      from("diary_followers").select("diary_id, seen_at").eq("user_id", me).limit(200),
      from("diaries")
        .select(CARD)
        .eq("is_public", true)
        .neq("user_id", me)
        .order("updated_at", { ascending: false })
        .limit(60),
      hiddenFrom(from, me),
      from("privacy_settings").select("user_id").eq("discoverable", false),
    ]);
    if (missing(mine.error)) return { supported: false, mine: [], following: [], discover: [] };
    const seen = new Map(
      check<{ diary_id: string; seen_at: string }[]>(followed).map((f) => [f.diary_id, f.seen_at]),
    );
    const following = seen.size
      ? check<CardRow[]>(
          await from("diaries")
            .select(CARD)
            .in("id", [...seen.keys()])
            .order("updated_at", { ascending: false }),
        )
      : [];
    const quiet = new Set(rowsOrNone<{ user_id: string }>(shy).map((p) => p.user_id));
    return {
      supported: true,
      mine: cards(check<CardRow[]>(mine), me, hidden),
      following: cards(following, me, hidden, seen),
      discover: cards(check<CardRow[]>(recent), me, hidden)
        .filter((d) => d.chapters > 0 && !seen.has(d.id) && !quiet.has(d.user_id))
        .slice(0, 24),
    };
  });

/** Diaries of a person or about a title: yours, and the public ones. */
export const listDiaries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .union([
        z.object({ userId: uuid }).strict(),
        z.object({ titleId: z.string().min(1).max(200) }).strict(),
      ])
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ supported: boolean; diaries: DiaryCard[] }> => {
    const me = context.userId;
    const from = await openDb();
    const base = () => {
      const q = from("diaries").select(CARD);
      return "userId" in data ? q.eq("user_id", data.userId) : q.eq("title_id", data.titleId);
    };
    const newest = (q: ReturnType<From>) =>
      q.order("updated_at", { ascending: false }).limit(MAX_DIARIES);
    const [mine, open, hidden] = await Promise.all([
      newest(base().eq("user_id", me)),
      newest(base().eq("is_public", true).neq("user_id", me)),
      hiddenFrom(from, me),
    ]);
    if (missing(mine.error)) return { supported: false, diaries: [] };
    const rows = [...check<CardRow[]>(mine), ...check<CardRow[]>(open)];
    return { supported: true, diaries: cards(rows, me, hidden) };
  });

type DiaryRow = DiaryValues & {
  id: string;
  user_id: string;
  titles: DiaryTitle | null;
  profiles: Person | null;
  diary_chapters: {
    id: string;
    name: string;
    body: string;
    happened_on: string | null;
    images: string[];
    created_at: string;
  }[];
  diary_followers: { user_id: string }[];
};
/** One diary with its chapters, or null when it doesn't exist or this person can't see it. */
export const diaryDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(one)
  .handler(async ({ data, context }): Promise<Diary | null> => {
    const me = context.userId;
    const from = await openDb();
    const r = await from("diaries")
      .select(
        "id, user_id, name, subtitle, status, is_public, started_on, finished_on, hours, percent, " +
          "runs, difficulty, favorite_character, notes, titles(id, name, kind, year, hue), " +
          `profiles(${PERSON}), diary_followers(user_id), ` +
          "diary_chapters(id, name, body, happened_on, images, created_at)",
      )
      .eq("id", data.id)
      .maybeSingle();
    if (missing(r.error)) return null;
    const row = check<DiaryRow | null>(r);
    if (!row?.titles || !row.profiles) return null;
    const mine = row.user_id === me;
    if (!mine && (!row.is_public || (await hiddenFrom(from, me)).has(row.user_id))) return null;
    const { titles, profiles, diary_chapters, diary_followers, ...d } = row;
    const chapters = [...diary_chapters].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const following = diary_followers.some((f) => f.user_id === me);
    const [links, cardOf] = await Promise.all([
      signShots(chapters.flatMap((c) => c.images)),
      row.is_public
        ? chapterActivities(
            from,
            me,
            row.user_id,
            chapters.map((c) => c.id),
          )
        : new Map<string, never>(),
    ]);
    if (following)
      check(
        await from("diary_followers")
          .update({ seen_at: new Date().toISOString() })
          .eq("diary_id", row.id)
          .eq("user_id", me),
      );
    return {
      ...d,
      hours: d.hours == null ? null : Number(d.hours),
      notes: mine ? d.notes : "",
      title: titles,
      owner: profiles,
      followers: diary_followers.length,
      following,
      chapters: chapters.map((c) => {
        const a = cardOf.get(c.id);
        return {
          ...c,
          images: c.images.flatMap((path) => {
            const url = links.get(path);
            return url ? [{ path, url }] : [];
          }),
          activity: a ? { id: a.id, likes: a.likes, comments: a.comments } : null,
        };
      }),
    };
  });

const values = z
  .object({
    name: z.string().trim().min(1, "Dê um nome ao diário.").max(100),
    subtitle: z.string().trim().max(100),
    status: z.enum(DIARY_STATUS_IDS),
    is_public: z.boolean(),
    started_on: day.nullable(),
    finished_on: day.nullable(),
    hours: z.number().min(0).max(99999).nullable(),
    percent: z.number().int().min(0).max(100).nullable(),
    runs: z.number().int().min(0).max(999).nullable(),
    difficulty: z.string().trim().max(60),
    favorite_character: z.string().trim().max(80),
    notes: z.string().trim().max(5000),
  })
  .refine((v) => !datesProblem(v), "A conclusão não pode ser antes do início.");

export const createDiary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ titleId: z.string().min(1).max(200), values }).parse(d))
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    const from = await openDb();
    const { count, error } = await from("diaries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId);
    if (missing(error)) throw new Error("Os diários ainda não estão ativos neste site.");
    if (error) throw new Error(error.message);
    if ((count ?? 0) >= MAX_DIARIES) throw new Error(`O limite é de ${MAX_DIARIES} diários.`);
    const r = await from("diaries")
      .insert({ ...data.values, user_id: context.userId, title_id: data.titleId })
      .select("id")
      .single();
    if (r.error?.code === "23503") throw new Error("Este título não está no catálogo.");
    return { id: check<{ id: string }>(r).id };
  });

export const updateDiary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid, values }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    await ownDiary(from, data.id, context.userId);
    check(await from("diaries").update(data.values).eq("id", data.id));
    return { ok: true };
  });

export const deleteDiary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(one)
  .handler(async ({ data, context }) => {
    const from = await openDb();
    await ownDiary(from, data.id, context.userId);
    check(await from("diaries").delete().eq("id", data.id));
    await dropDiaryFolder(data.id);
    return { ok: true };
  });

/** Stores one capture, already made smaller in the browser. A chapter then points at it. */
export const uploadShot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ diaryId: uuid, dataUrl: z.string().max(3_000_000) }).parse(d),
  )
  .handler(async ({ data, context }): Promise<Shot> => {
    await ownDiary(await openDb(), data.diaryId, context.userId);
    const path = await saveShot(data.diaryId, data.dataUrl);
    return { path, url: (await signShots([path])).get(path) ?? "" };
  });

/** Writes a new chapter, or changes one. Captures taken out of it are deleted. */
export const saveChapter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        diaryId: uuid,
        id: uuid.nullable(),
        name: z.string().trim().min(1, "Dê um título ao capítulo.").max(120),
        body: z.string().trim().max(10000),
        happened_on: day.nullable(),
        images: z.array(z.string().max(200)).max(MAX_IMAGES),
      })
      .parse(d),
  )
  .handler(async ({ data: { diaryId, id, ...chapter }, context }) => {
    const from = await openDb();
    await ownDiary(from, diaryId, context.userId);
    if (!chapter.images.every((p) => isShotOf(diaryId, p)))
      throw new Error("Esta captura não é deste diário.");
    if (id) {
      const old = check<{ images: string[] } | null>(
        await from("diary_chapters")
          .select("images")
          .eq("id", id)
          .eq("diary_id", diaryId)
          .maybeSingle(),
      );
      if (!old) throw new Error("Este capítulo não existe mais.");
      check(await from("diary_chapters").update(chapter).eq("id", id));
      await dropShots(old.images.filter((p) => !chapter.images.includes(p)));
      return { ok: true };
    }
    const { count, error } = await from("diary_chapters")
      .select("id", { count: "exact", head: true })
      .eq("diary_id", diaryId);
    if (error) throw new Error(error.message);
    if ((count ?? 0) >= MAX_CHAPTERS)
      throw new Error(`O limite é de ${MAX_CHAPTERS} capítulos por diário.`);
    check(await from("diary_chapters").insert({ ...chapter, diary_id: diaryId }));
    // Diaries with news come first in the lists.
    check(await from("diaries").update({ updated_at: new Date().toISOString() }).eq("id", diaryId));
    return { ok: true };
  });

export const deleteChapter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ diaryId: uuid, id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    await ownDiary(from, data.diaryId, context.userId);
    const old = check<{ images: string[] } | null>(
      await from("diary_chapters")
        .select("images")
        .eq("id", data.id)
        .eq("diary_id", data.diaryId)
        .maybeSingle(),
    );
    if (!old) return { ok: true };
    check(await from("diary_chapters").delete().eq("id", data.id));
    await dropShots(old.images);
    return { ok: true };
  });

export const followDiary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid, on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const from = await openDb();
    if (!data.on) {
      check(await from("diary_followers").delete().eq("diary_id", data.id).eq("user_id", me));
      return { ok: true };
    }
    const d = check<{ user_id: string; is_public: boolean } | null>(
      await from("diaries").select("user_id, is_public").eq("id", data.id).maybeSingle(),
    );
    if (!d?.is_public || (await hiddenFrom(from, me)).has(d.user_id))
      throw new Error("Este diário não está mais disponível.");
    if (d.user_id === me) throw new Error("Este diário é seu.");
    check(
      await from("diary_followers").upsert(
        { diary_id: data.id, user_id: me, seen_at: new Date().toISOString() },
        { onConflict: "diary_id,user_id" },
      ),
    );
    return { ok: true };
  });
