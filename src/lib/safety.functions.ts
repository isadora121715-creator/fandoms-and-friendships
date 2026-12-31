import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dropShots } from "./diary-db";
import {
  check,
  hiddenFrom,
  missing,
  missingColumn,
  openDb,
  PERSON,
  privacyOf,
  rowsOrNone,
  type From,
  type Person,
  type Privacy,
} from "./people-db";

/**
 * Block, report, moderation and privacy. user_blocks and content_reports already exist (shared
 * with the phone app); privacy_settings and moderators are closed to clients and only reached
 * here. While those two are missing, blocking and reporting work and the rest stays hidden.
 */

const uuid = z.string().uuid();
const audience = z.enum(["todos", "sigo", "ninguem"]);

async function isModerator(from: From, userId: string) {
  const r = await from("moderators").select("user_id").eq("user_id", userId).maybeSingle();
  return missing(r.error) ? false : !!check(r);
}

async function people(from: From, ids: string[]) {
  if (!ids.length) return new Map<string, Person>();
  const rows = check<Person[]>(
    await from("profiles")
      .select(PERSON)
      .in("id", [...new Set(ids)]),
  );
  return new Map(rows.map((p) => [p.id, p]));
}

export const safetyState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<{
      supported: boolean;
      privacy: Privacy;
      blocked: Person[];
      moderator: boolean;
    }> => {
      const from = await openDb();
      const [probe, privacy, blocks, moderator] = await Promise.all([
        from("privacy_settings").select("user_id").limit(1),
        privacyOf(from, context.userId),
        from("user_blocks").select("blocked_id").eq("blocker_id", context.userId),
        isModerator(from, context.userId),
      ]);
      const ids = rowsOrNone<{ blocked_id: string }>(blocks).map((r) => r.blocked_id);
      const who = await people(from, ids);
      return {
        supported: !missing(probe.error),
        privacy,
        blocked: ids.map((id) => who.get(id)).filter((p): p is Person => !!p),
        moderator,
      };
    },
  );

export const updatePrivacy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        profile_visibility: audience,
        dm_from: audience,
        group_add: audience,
        discoverable: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await openDb();
    check(
      await from("privacy_settings").upsert(
        { user_id: context.userId, ...data, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      ),
    );
    return { ok: true };
  });

/** Blocks or unblocks someone. Blocking also undoes "seguir" in both directions. */
export const setBlocked = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ userId: uuid, on: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const me = context.userId;
    if (data.userId === me) throw new Error("Você não pode bloquear a si mesmo.");
    const from = await openDb();
    if (!data.on) {
      check(await from("user_blocks").delete().eq("blocker_id", me).eq("blocked_id", data.userId));
      return { blocked: false };
    }
    const r = await from("user_blocks").insert({ blocker_id: me, blocked_id: data.userId });
    if (r.error && r.error.code !== "23505") throw new Error(r.error.message); // 23505: already
    for (const [a, b] of [
      [me, data.userId],
      [data.userId, me],
    ])
      check(await from("follows").delete().eq("follower_id", a).eq("following_id", b));
    return { blocked: true };
  });

/** What to say on someone's profile: blocked by you, or limited by their privacy settings. */
export const profileAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ userId: uuid }).parse(d))
  .handler(async ({ data, context }): Promise<{ blockedByMe: boolean; hidden: boolean }> => {
    const from = await openDb();
    const [mine, hidden] = await Promise.all([
      from("user_blocks")
        .select("blocked_id")
        .eq("blocker_id", context.userId)
        .eq("blocked_id", data.userId)
        .maybeSingle(),
      hiddenFrom(from, context.userId),
    ]);
    return {
      blockedByMe: missing(mine.error) ? false : !!check(mine),
      hidden: hidden.has(data.userId),
    };
  });

/** People to leave out of discovery and suggestions: blocked, hidden or opted out. */
export const notDiscoverable = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<string[]> => {
    const from = await openDb();
    const [hidden, out] = await Promise.all([
      hiddenFrom(from, context.userId),
      from("privacy_settings").select("user_id").eq("discoverable", false),
    ]);
    rowsOrNone<{ user_id: string }>(out).forEach((r) => hidden.add(r.user_id));
    hidden.delete(context.userId);
    return [...hidden];
  });

export const REPORT_REASONS = [
  "Assédio ou ameaça",
  "Discurso de ódio",
  "Conteúdo sexual ou impróprio",
  "Envolve alguém menor de idade",
  "Perfil falso",
  "Spam ou golpe",
  "Outro motivo",
] as const;
const kinds = [
  "perfil",
  "post",
  "comentario",
  "episodio",
  "mensagem",
  "grupo",
  "lista",
  "tierlist",
  "tiercoment",
  "ativcoment",
  "diario",
  "capitulo",
] as const;
export type ReportKind = (typeof kinds)[number];

const TABLE: Partial<Record<ReportKind, string>> = {
  post: "posts",
  comentario: "comments",
  episodio: "episode_comments",
  mensagem: "direct_messages",
  grupo: "group_messages",
  tierlist: "tier_lists",
  tiercoment: "tier_list_comments",
  ativcoment: "activity_comments",
  capitulo: "diary_chapters",
};

/** Finds the reported item, checking that the reporter can really see private messages. */
async function findTarget(from: From, kind: ReportKind, id: string, me: string) {
  const gone = new Error("Este conteúdo não existe mais.");
  if (kind === "perfil") {
    const p = (await people(from, [id])).get(id);
    if (!p) throw gone;
    return { owner: id, text: `@${p.username} (${p.display_name})` };
  }
  if (kind === "lista") {
    const l = check<{
      user_id: string;
      name: string;
      description: string;
      is_public: boolean;
    } | null>(
      await from("lists")
        .select("user_id, name, description, is_public")
        .eq("id", id)
        .maybeSingle(),
    );
    if (!l?.is_public) throw gone;
    return { owner: l.user_id, text: `${l.name}\n${l.description}` };
  }
  if (kind === "tierlist") {
    const l = check<{
      user_id: string;
      name: string;
      rows: { items: { name: string }[] }[];
    } | null>(await from("tier_lists").select("user_id, name, rows").eq("id", id).maybeSingle());
    if (!l) throw gone;
    const names = l.rows.flatMap((r) => r.items.map((i) => i.name));
    return { owner: l.user_id, text: `${l.name}\n${names.join(", ")}` };
  }
  if (kind === "diario" || kind === "capitulo") {
    type D = { user_id: string; name: string; subtitle: string; is_public: boolean };
    const cols = "user_id, name, subtitle, is_public";
    const chapter =
      kind === "capitulo"
        ? check<{ name: string; body: string; images: string[]; diaries: D | null } | null>(
            await from("diary_chapters")
              .select(`name, body, images, diaries(${cols})`)
              .eq("id", id)
              .maybeSingle(),
          )
        : null;
    const d =
      kind === "capitulo"
        ? chapter?.diaries
        : check<D | null>(await from("diaries").select(cols).eq("id", id).maybeSingle());
    if (!d?.is_public) throw gone;
    if (!chapter) return { owner: d.user_id, text: `${d.name}\n${d.subtitle}` };
    const shots = chapter.images.length ? `[${chapter.images.length} capturas]\n` : "";
    return { owner: d.user_id, text: `${d.name}: ${chapter.name}\n${shots}${chapter.body}` };
  }
  const row = check<{
    user_id: string;
    body: string;
    group_id?: string;
    conversation_id?: string;
  } | null>(await from(TABLE[kind]!).select("*").eq("id", id).maybeSingle());
  if (!row) throw gone;
  if (kind === "grupo") {
    const member = check(
      await from("group_members")
        .select("user_id")
        .eq("group_id", row.group_id)
        .eq("user_id", me)
        .maybeSingle(),
    );
    if (!member) throw gone;
  }
  if (kind === "mensagem") {
    const c = check<{ user_a: string; user_b: string } | null>(
      await from("conversations")
        .select("user_a, user_b")
        .eq("id", row.conversation_id)
        .maybeSingle(),
    );
    if (!c || (c.user_a !== me && c.user_b !== me)) throw gone;
  }
  return { owner: row.user_id, text: row.body };
}

export const reportContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        kind: z.enum(kinds),
        id: uuid,
        reason: z.enum(REPORT_REASONS),
        details: z.string().trim().max(300),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const target = await findTarget(from, data.kind, data.id, context.userId);
    if (target.owner === context.userId) throw new Error("Este conteúdo é seu.");
    const recent = await from("content_reports")
      .select("id", { count: "exact", head: true })
      .eq("reporter_id", context.userId)
      .gt("created_at", new Date(Date.now() - 86_400_000).toISOString());
    if (recent.error) throw new Error(recent.error.message);
    if ((recent.count ?? 0) >= 30)
      throw new Error("Você já enviou muitas denúncias hoje. Tente amanhã.");
    const reason = data.details ? `${data.reason}: ${data.details}` : data.reason;
    const base = {
      reporter_id: context.userId,
      reported_user_id: target.owner,
      post_id: data.kind === "post" ? data.id : null,
    };
    const r = await from("content_reports").insert({
      ...base,
      reason,
      kind: data.kind,
      target_id: data.id,
      context: target.text.slice(0, 2000),
    });
    if (missingColumn(r.error))
      // Before the new columns exist, the evidence travels inside the reason.
      check(
        await from("content_reports").insert({
          ...base,
          reason: `${reason} | ${data.kind} ${data.id}: ${target.text}`.slice(0, 500),
        }),
      );
    else check(r);
    return { ok: true };
  });

export type Report = {
  id: string;
  kind: ReportKind;
  target_id: string | null;
  reason: string;
  context: string;
  created_at: string;
  reporter: Person | null;
  reported: Person | null;
};

async function requireModerator(from: From, userId: string) {
  if (!(await isModerator(from, userId))) throw new Error("Só a moderação pode ver isto.");
}

export const listReports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Report[]> => {
    const from = await openDb();
    await requireModerator(from, context.userId);
    const rows = check<
      (Omit<Report, "reporter" | "reported"> & {
        reporter_id: string;
        reported_user_id: string | null;
        post_id: string | null;
      })[]
    >(
      await from("content_reports")
        .select("*")
        .eq("status", "aberta")
        .order("created_at", { ascending: false })
        .limit(100),
    );
    const who = await people(
      from,
      rows.flatMap((r) => [r.reporter_id, r.reported_user_id]).filter((x): x is string => !!x),
    );
    // Reports sent by the phone app carry only the post id: show the post's current text.
    const bare = rows.filter((r) => !r.context && r.post_id).map((r) => r.post_id);
    const posts = bare.length
      ? check<{ id: string; body: string }[]>(await from("posts").select("id, body").in("id", bare))
      : [];
    return rows.map(({ reporter_id, reported_user_id, post_id, ...r }) => ({
      id: r.id,
      kind: r.kind,
      target_id: r.target_id ?? post_id,
      reason: r.reason,
      context: r.context || (posts.find((p) => p.id === post_id)?.body ?? ""),
      created_at: r.created_at,
      reporter: who.get(reporter_id) ?? null,
      reported: who.get(reported_user_id ?? "") ?? null,
    }));
  });

/** Closes a report, optionally deleting what was reported (never a whole profile or list). */
export const resolveReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid, remove: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    await requireModerator(from, context.userId);
    const r = check<{ kind: ReportKind; target_id: string | null; post_id: string | null }>(
      await from("content_reports").select("kind, target_id, post_id").eq("id", data.id).single(),
    );
    if (data.remove) {
      const table = TABLE[r.kind];
      const target = r.target_id ?? r.post_id;
      if (!table || !target) throw new Error("Este item não pode ser apagado por aqui.");
      const shots =
        r.kind === "capitulo"
          ? check<{ images: string[] } | null>(
              await from(table).select("images").eq("id", target).maybeSingle(),
            )?.images
          : undefined;
      check(await from(table).delete().eq("id", target));
      await dropShots(shots ?? []);
    }
    check(
      await from("content_reports")
        .update({
          status: "resolvida",
          resolved_by: context.userId,
          resolved_at: new Date().toISOString(),
        })
        .eq("id", data.id),
    );
    return { ok: true };
  });
