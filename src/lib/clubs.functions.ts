import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  CLUB_TYPE_IDS,
  isOpen,
  MAX_OPTIONS,
  MIN_OPTIONS,
  type ClubEvent,
  type ClubList,
  type ClubPoll,
  type ClubTitle,
  type ClubType,
  type Compared,
  type Rating,
} from "./clubs";
import { blockedWith, check, hiddenFrom, missing, openDb, type From } from "./people-db";
import { BUCKET, clearFolder, decodeDataUrl, ensureBucket, TEN_YEARS } from "./profile.functions";

/**
 * Club side of the groups (docs/banco/9-clubes.sql). Every function checks that the signed-in
 * user is a member first, and that what is being changed belongs to that group.
 */
const uuid = z.string().uuid();
const titleId = z.string().min(1).max(200);
const TITLE = "titles(id, name, kind, year, hue)";
const LIMITS = { events: 30, polls: 5, lists: 30, items: 200, library: 500 };
const DAY = 86_400_000;

type Group = { id: string; owner_id: string; members: string[] };
async function openGroup(groupId: string, me: string): Promise<{ from: From; group: Group }> {
  const from = await openDb();
  const [group, members] = await Promise.all([
    from("groups").select("id, owner_id").eq("id", groupId).maybeSingle(),
    from("group_members").select("user_id").eq("group_id", groupId),
  ]);
  const ids = check<{ user_id: string }[]>(members).map((m) => m.user_id);
  const g = check<{ id: string; owner_id: string } | null>(group);
  if (!g || !ids.includes(me)) throw new Error("Você não está neste clube.");
  return { from, group: { ...g, members: ids } };
}

/** The row, when it belongs to the group. */
async function ownRow<T>(from: From, table: string, cols: string, id: string, group: Group) {
  const row = check<T | null>(
    await from(table).select(cols).eq("id", id).eq("group_id", group.id).maybeSingle(),
  );
  if (!row) throw new Error("Isto não existe mais neste clube.");
  return row;
}
function requireAuthor(createdBy: string | null, group: Group, me: string) {
  if (createdBy !== me && group.owner_id !== me)
    throw new Error("Só quem criou, ou quem criou o clube, pode fazer isso.");
}
async function requireRoom(from: From, table: string, col: string, id: string, max: number) {
  const { count, error } = await from(table)
    .select(col, { count: "exact", head: true })
    .eq(col, id);
  if (error) throw new Error(error.message);
  if ((count ?? 0) >= max) throw new Error(`O limite aqui é ${max}.`);
}
/** Adds a title once; adding it again changes nothing. */
async function putTitle(from: From, table: string, row: Record<string, unknown>) {
  const r = await from(table).insert(row);
  if (r.error?.code === "23503") throw new Error("Este título não está no catálogo.");
  if (r.error && r.error.code !== "23505") throw new Error(r.error.message);
}

export type Club = {
  type: ClubType;
  about: string;
  cover_url: string | null;
  events: ClubEvent[];
  polls: ClubPoll[];
  lists: ClubList[];
  /** First titles of the library, for the cover. */
  shelf: ClubTitle[];
};

const groupInput = z.object({ groupId: uuid });
/** Everything of the club page, or null while the club tables don't exist. */
export const clubDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.parse(d))
  .handler(async ({ data, context }): Promise<Club | null> => {
    const me = context.userId;
    const { from, group } = await openGroup(data.groupId, me);
    const of = (table: string, cols: string) => from(table).select(cols).eq("group_id", group.id);
    const [profile, events, polls, lists, shelf, blocked] = await Promise.all([
      of("club_profiles", "type, about, cover_url").maybeSingle(),
      of(
        "club_events",
        `id, created_by, name, place, starts_at, ${TITLE}, club_event_people(user_id, going)`,
      )
        .order("starts_at", { ascending: false })
        .limit(60),
      of(
        "club_polls",
        `id, created_by, question, closes_at, club_poll_options(added_at, ${TITLE}), club_votes(user_id, title_id)`,
      )
        .order("created_at", { ascending: false })
        .limit(20),
      of("club_lists", `id, created_by, name, club_list_items(added_by, added_at, ${TITLE})`)
        .order("created_at", { ascending: false })
        .limit(LIMITS.lists),
      of("club_library", TITLE).order("added_at", { ascending: false }).limit(8),
      blockedWith(from, me),
    ]);
    if (missing(profile.error)) return null;
    const p = check<Pick<Club, "type" | "about" | "cover_url"> | null>(profile);
    // Votes and answers of whoever left the club stop counting; blocked people don't show up.
    const inside = new Set(group.members);
    const seen = (r: { created_by: string | null }) => !r.created_by || !blocked.has(r.created_by);
    type EventRow = Omit<ClubEvent, "title" | "going" | "notGoing"> & {
      titles: ClubTitle | null;
      club_event_people: { user_id: string; going: boolean }[];
    };
    type PollRow = Omit<ClubPoll, "options"> & {
      club_poll_options: { added_at: string; titles: ClubTitle | null }[];
      club_votes: { user_id: string; title_id: string }[];
    };
    type ListRow = Omit<ClubList, "items"> & {
      club_list_items: { added_by: string | null; added_at: string; titles: ClubTitle | null }[];
    };
    const byDate = <T extends { added_at: string }>(rows: T[]) =>
      [...rows].sort((a, b) => a.added_at.localeCompare(b.added_at));
    return {
      type: p?.type ?? "amigos",
      about: p?.about ?? "",
      cover_url: p?.cover_url ?? null,
      events: check<EventRow[]>(events)
        .filter(seen)
        .map(({ titles, club_event_people, ...e }) => {
          const people = club_event_people.filter((x) => inside.has(x.user_id));
          return {
            ...e,
            title: titles,
            going: people.filter((x) => x.going).map((x) => x.user_id),
            notGoing: people.filter((x) => !x.going).map((x) => x.user_id),
          };
        }),
      polls: check<PollRow[]>(polls)
        .filter(seen)
        .map(({ club_poll_options, club_votes, ...poll }) => ({
          ...poll,
          options: byDate(club_poll_options).flatMap(({ titles: title }) =>
            title
              ? [
                  {
                    title,
                    voters: club_votes
                      .filter((v) => v.title_id === title.id && inside.has(v.user_id))
                      .map((v) => v.user_id),
                  },
                ]
              : [],
          ),
        })),
      lists: check<ListRow[]>(lists)
        .filter(seen)
        .map(({ club_list_items, ...l }) => ({
          ...l,
          items: byDate(club_list_items).flatMap(({ titles: title, added_by }) =>
            title ? [{ title, added_by }] : [],
          ),
        })),
      shelf: check<{ titles: ClubTitle | null }[]>(shelf).flatMap((s) =>
        s.titles ? [s.titles] : [],
      ),
    };
  });

export const updateClub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    groupInput
      .extend({
        type: z.enum(CLUB_TYPE_IDS),
        about: z.string().trim().max(300),
        /** A new picture, null to go back to the default cover, or nothing to keep it. */
        cover: z.string().max(3_000_000).nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    requireAuthor(null, group, context.userId);
    const row: Record<string, unknown> = {
      group_id: group.id,
      type: data.type,
      about: data.about,
      updated_at: new Date().toISOString(),
    };
    const folder = `club-${group.id}`;
    let path: string | undefined;
    if (data.cover) {
      const { type, bytes } = decodeDataUrl(data.cover);
      const files = (await ensureBucket()).storage.from(BUCKET);
      path = `${folder}/capa-${Date.now()}.${type.split("/")[1]}`;
      const up = await files.upload(path, bytes, { contentType: type, upsert: true });
      if (up.error) throw new Error(up.error.message);
      const signed = await files.createSignedUrl(path, TEN_YEARS);
      if (!signed.data) throw new Error("Não deu para salvar a capa.");
      row["cover_url"] = signed.data.signedUrl;
    } else if (data.cover === null) row["cover_url"] = null;
    check(await from("club_profiles").upsert(row, { onConflict: "group_id" }));
    if (data.cover !== undefined)
      try {
        await clearFolder(await ensureBucket(), folder, path);
      } catch {
        /* the club no longer points at the old file; leftovers are harmless */
      }
    return { ok: true };
  });

/* ---------- Sessions ---------- */
export const addEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    groupInput
      .extend({
        titleId: titleId.nullable(),
        name: z.string().trim().max(80),
        place: z.string().trim().max(120),
        startsAt: z.string().datetime(),
      })
      .refine((v) => v.titleId || v.name, "Escolha um título ou dê um nome ao encontro.")
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const { from, group } = await openGroup(data.groupId, me);
    const at = Date.parse(data.startsAt);
    if (at < Date.now()) throw new Error("Escolha um horário que ainda não passou.");
    if (at > Date.now() + 366 * DAY) throw new Error("Dá para marcar até um ano à frente.");
    const { count, error } = await from("club_events")
      .select("id", { count: "exact", head: true })
      .eq("group_id", group.id)
      .gt("starts_at", new Date().toISOString());
    if (error) throw new Error(error.message);
    if ((count ?? 0) >= LIMITS.events)
      throw new Error(`O clube pode ter até ${LIMITS.events} sessões marcadas.`);
    const event = check<{ id: string }>(
      await from("club_events")
        .insert({
          group_id: group.id,
          created_by: me,
          title_id: data.titleId,
          name: data.name,
          place: data.place,
          starts_at: data.startsAt,
        })
        .select("id")
        .single(),
    );
    check(await from("club_event_people").insert({ event_id: event.id, user_id: me, going: true }));
    return { id: event.id };
  });

export const answerEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.extend({ id: uuid, going: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    await ownRow(from, "club_events", "id", data.id, group);
    check(
      await from("club_event_people").upsert(
        { event_id: data.id, user_id: context.userId, going: data.going },
        { onConflict: "event_id,user_id" },
      ),
    );
    return { ok: true };
  });

/* ---------- Polls ---------- */
export const addPoll = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    groupInput
      .extend({
        question: z.string().trim().min(1).max(120),
        titleIds: z.array(titleId).min(MIN_OPTIONS).max(MAX_OPTIONS),
        days: z.number().int().min(1).max(14),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    const titles = [...new Set(data.titleIds)];
    if (titles.length < MIN_OPTIONS) throw new Error("Escolha pelo menos dois títulos.");
    const { count, error } = await from("club_polls")
      .select("id", { count: "exact", head: true })
      .eq("group_id", group.id)
      .gt("closes_at", new Date().toISOString());
    if (error) throw new Error(error.message);
    if ((count ?? 0) >= LIMITS.polls)
      throw new Error(`O clube pode ter até ${LIMITS.polls} votações abertas.`);
    const poll = check<{ id: string }>(
      await from("club_polls")
        .insert({
          group_id: group.id,
          created_by: context.userId,
          question: data.question,
          closes_at: new Date(Date.now() + data.days * DAY).toISOString(),
        })
        .select("id")
        .single(),
    );
    const r = await from("club_poll_options").insert(
      titles.map((title_id) => ({ poll_id: poll.id, title_id })),
    );
    if (r.error) {
      await from("club_polls").delete().eq("id", poll.id);
      throw new Error("Não deu para criar a votação com esses títulos.");
    }
    return { id: poll.id };
  });

async function openPoll(from: From, id: string, group: Group) {
  const poll = await ownRow<{ closes_at: string; created_by: string | null }>(
    from,
    "club_polls",
    "closes_at, created_by",
    id,
    group,
  );
  if (!isOpen(poll, Date.now())) throw new Error("Esta votação já terminou.");
  return poll;
}

export const votePoll = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.extend({ id: uuid, titleId: titleId.nullable() }).parse(d))
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const { from, group } = await openGroup(data.groupId, me);
    await openPoll(from, data.id, group);
    if (data.titleId === null) {
      check(await from("club_votes").delete().eq("poll_id", data.id).eq("user_id", me));
      return { ok: true };
    }
    const r = await from("club_votes").upsert(
      { poll_id: data.id, user_id: me, title_id: data.titleId },
      { onConflict: "poll_id,user_id" },
    );
    if (r.error?.code === "23503") throw new Error("Este título não está na votação.");
    check(r);
    return { ok: true };
  });

/** Any member can suggest another title while the poll is open. */
export const suggestOption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.extend({ id: uuid, titleId }).parse(d))
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    await openPoll(from, data.id, group);
    await requireRoom(from, "club_poll_options", "poll_id", data.id, MAX_OPTIONS);
    await putTitle(from, "club_poll_options", { poll_id: data.id, title_id: data.titleId });
    return { ok: true };
  });

export const closePoll = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.extend({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    const poll = await openPoll(from, data.id, group);
    requireAuthor(poll.created_by, group, context.userId);
    check(
      await from("club_polls").update({ closes_at: new Date().toISOString() }).eq("id", data.id),
    );
    return { ok: true };
  });

/* ---------- Lists made together ---------- */
export const addClubList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.extend({ name: z.string().trim().min(1).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    await requireRoom(from, "club_lists", "group_id", group.id, LIMITS.lists);
    return check<{ id: string }>(
      await from("club_lists")
        .insert({ group_id: group.id, created_by: context.userId, name: data.name })
        .select("id")
        .single(),
    );
  });

export const setClubListItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.extend({ id: uuid, titleId, on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    await ownRow(from, "club_lists", "id", data.id, group);
    if (data.on) {
      await requireRoom(from, "club_list_items", "list_id", data.id, LIMITS.items);
      await putTitle(from, "club_list_items", {
        list_id: data.id,
        title_id: data.titleId,
        added_by: context.userId,
      });
    } else
      check(
        await from("club_list_items").delete().eq("list_id", data.id).eq("title_id", data.titleId),
      );
    return { ok: true };
  });

/** Deletes a session, a poll or a list: whoever created it, or whoever created the club. */
const TABLES = { sessao: "club_events", votacao: "club_polls", lista: "club_lists" } as const;
export const removeFromClub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    groupInput.extend({ what: z.enum(["sessao", "votacao", "lista"]), id: uuid }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    const table = TABLES[data.what];
    const row = await ownRow<{ created_by: string | null }>(
      from,
      table,
      "created_by",
      data.id,
      group,
    );
    requireAuthor(row.created_by, group, context.userId);
    check(await from(table).delete().eq("id", data.id));
    return { ok: true };
  });

/* ---------- Library and ratings side by side ---------- */
const PAGE = 1000;
export const clubLibrary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.parse(d))
  .handler(async ({ data, context }): Promise<Compared[] | null> => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    const [library, hidden] = await Promise.all([
      from("club_library")
        .select(`title_id, added_by, ${TITLE}`)
        .eq("group_id", group.id)
        .order("added_at", { ascending: false })
        .limit(LIMITS.library),
      hiddenFrom(from, context.userId),
    ]);
    if (missing(library.error)) return null;
    const all = new Map<string, Compared>();
    for (const r of check<
      { title_id: string; added_by: string | null; titles: ClubTitle | null }[]
    >(library))
      if (r.titles)
        all.set(r.title_id, {
          title: r.titles,
          inLibrary: true,
          added_by: r.added_by,
          entries: [],
        });
    // Members who keep their profile to themselves don't enter the comparison.
    const visible = group.members.filter((id) => !hidden.has(id));
    for (let i = 0; ; i += PAGE) {
      const rows = check<(Rating & { title_id: string; titles: ClubTitle | null })[]>(
        await from("library_entries")
          .select(`user_id, title_id, rating, status, ${TITLE}`)
          .in("user_id", visible)
          .order("id", { ascending: true })
          .range(i, i + PAGE - 1),
      );
      for (const { title_id, titles, ...entry } of rows) {
        if (!titles || (!entry.rating && !entry.status)) continue;
        const c = all.get(title_id) ?? {
          title: titles,
          inLibrary: false,
          added_by: null,
          entries: [],
        };
        c.entries.push(entry);
        all.set(title_id, c);
      }
      if (rows.length < PAGE) break;
    }
    // Besides the library itself, only what at least two people rated is of the club.
    return [...all.values()].filter(
      (c) => c.inLibrary || c.entries.filter((e) => e.rating).length > 1,
    );
  });

export const setClubTitle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => groupInput.extend({ titleId, on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { from, group } = await openGroup(data.groupId, context.userId);
    if (data.on) {
      await requireRoom(from, "club_library", "group_id", group.id, LIMITS.library);
      await putTitle(from, "club_library", {
        group_id: group.id,
        title_id: data.titleId,
        added_by: context.userId,
      });
    } else
      check(
        await from("club_library").delete().eq("group_id", group.id).eq("title_id", data.titleId),
      );
    return { ok: true };
  });
