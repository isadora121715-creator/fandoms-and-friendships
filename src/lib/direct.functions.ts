import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ageOf,
  blockedWith,
  check,
  follows,
  isDatingMatch,
  missing,
  openDb,
  PERSON,
  privacyOf,
  type From,
  type Person,
} from "./people-db";
import type { GroupMessage } from "./groups.functions";

/**
 * One-to-one messages. The tables (conversations, direct_messages) are closed to clients; every
 * call checks here that you belong to the conversation and that the other person accepts
 * messages from you. Until Lovable creates them everything answers { supported: false }.
 */

type Conversation = {
  id: string;
  user_a: string;
  user_b: string;
  a_read_at: string;
  b_read_at: string;
  last_message_at: string;
};
const uuid = z.string().uuid();
const pair = (x: string, y: string) => (x < y ? [x, y] : [y, x]) as [string, string];
const readColumn = (c: Pick<Conversation, "user_a">, me: string) =>
  c.user_a === me ? ("a_read_at" as const) : ("b_read_at" as const);

const findConversation = async (from: From, me: string, other: string) => {
  const [a, b] = pair(me, other);
  return from("conversations").select("*").eq("user_a", a).eq("user_b", b).maybeSingle();
};

/** Why you can't write to someone, or null when you can. Never says that you were blocked. */
async function refusal(from: From, me: string, other: string, conversationId: string | null) {
  const no = "Esta pessoa não está recebendo mensagens suas.";
  if (me === other) return "Você não pode mandar mensagem para si mesmo.";
  const [blocked, mine, theirs, iFollow, followsMe, myAge, theirAge] = await Promise.all([
    blockedWith(from, me),
    privacyOf(from, me),
    privacyOf(from, other),
    follows(from, me, other),
    follows(from, other, me),
    ageOf(from, me),
    ageOf(from, other),
  ]);
  if (blocked.has(other)) return no;
  if (mine.dm_from === "ninguem")
    return "Você desligou as mensagens diretas. Ligue de novo em Privacidade.";
  if (theirs.dm_from === "ninguem") return no;
  // When either person is known to be under 18, both must follow each other.
  if ((myAge !== null && myAge < 18) || (theirAge !== null && theirAge < 18))
    return iFollow && followsMe ? null : "Vocês precisam se seguir para trocar mensagens.";
  if (theirs.dm_from === "todos" || followsMe) return null;
  if (await isDatingMatch(from, me, other)) return null;
  if (conversationId) {
    // They wrote to you first, so you can always answer.
    const wrote = check<unknown[]>(
      await from("direct_messages")
        .select("id")
        .eq("conversation_id", conversationId)
        .eq("user_id", other)
        .limit(1),
    );
    if (wrote.length) return null;
  }
  return "Esta pessoa só recebe mensagens de quem ela segue.";
}

export type ConversationSummary = {
  person: Person;
  last: { body: string; created_at: string; mine: boolean } | null;
  unread: boolean;
};

export const myConversations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({ context }): Promise<{ supported: boolean; conversations: ConversationSummary[] }> => {
      const me = context.userId;
      const from = await openDb();
      const [a, b] = await Promise.all(
        ["user_a", "user_b"].map((col) =>
          from("conversations")
            .select("*")
            .eq(col, me)
            .order("last_message_at", { ascending: false })
            .limit(50),
        ),
      );
      if (missing(a!.error)) return { supported: false, conversations: [] };
      const blocked = await blockedWith(from, me);
      const other = (c: Conversation) => (c.user_a === me ? c.user_b : c.user_a);
      const list = [...check<Conversation[]>(a!), ...check<Conversation[]>(b!)]
        .filter((c) => !blocked.has(other(c)))
        .sort((x, y) => y.last_message_at.localeCompare(x.last_message_at))
        .slice(0, 50);
      if (!list.length) return { supported: true, conversations: [] };
      const [persons, lasts] = await Promise.all([
        from("profiles").select(PERSON).in("id", list.map(other)),
        Promise.all(
          list.map((c) =>
            from("direct_messages")
              .select("body, created_at, user_id")
              .eq("conversation_id", c.id)
              .order("created_at", { ascending: false })
              .limit(1),
          ),
        ),
      ]);
      const who = new Map(check<Person[]>(persons).map((p) => [p.id, p]));
      return {
        supported: true,
        conversations: list.flatMap((c, i) => {
          const person = who.get(other(c));
          const m = check<{ body: string; created_at: string; user_id: string }[]>(lasts[i]!)[0];
          if (!person || !m) return [];
          return [
            {
              person,
              last: { body: m.body, created_at: m.created_at, mine: m.user_id === me },
              unread: m.user_id !== me && m.created_at > c[readColumn(c, me)],
            },
          ];
        }),
      };
    },
  );

/** Messages with one person (found by profile id); opening it marks them as read. */
export const directChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ userId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const from = await openDb();
    const conv = await findConversation(from, me, data.userId);
    if (missing(conv.error)) return { supported: false as const };
    const c = check<Conversation | null>(conv);
    // Blocked either way: same answer as a person that doesn't exist.
    if ((await blockedWith(from, me)).has(data.userId))
      return { supported: true as const, person: null, refusal: null, messages: [] };
    const [person, why, messages] = await Promise.all([
      from("profiles").select(PERSON).eq("id", data.userId).maybeSingle(),
      refusal(from, me, data.userId, c?.id ?? null),
      c
        ? from("direct_messages")
            .select(
              `id, user_id, body, title_id, created_at, profiles(${PERSON}), titles(id, name, kind, year, hue)`,
            )
            .eq("conversation_id", c.id)
            .order("created_at", { ascending: false })
            .limit(200)
        : null,
    ]);
    const list = messages ? check<GroupMessage[]>(messages).reverse() : [];
    const last = list[list.length - 1];
    if (c && last && last.created_at > c[readColumn(c, me)])
      check(
        await from("conversations")
          .update({ [readColumn(c, me)]: last.created_at })
          .eq("id", c.id),
      );
    return {
      supported: true as const,
      person: check<Person | null>(person),
      refusal: why,
      messages: list,
    };
  });

export const sendDirect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        userId: uuid,
        body: z.string().trim().min(1).max(2000),
        titleId: z.string().min(1).max(200).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const from = await openDb();
    let c = check<Conversation | null>(await findConversation(from, me, data.userId));
    const why = await refusal(from, me, data.userId, c?.id ?? null);
    if (why) throw new Error(why);
    if (!c) {
      const [user_a, user_b] = pair(me, data.userId);
      const r = await from("conversations").insert({ user_a, user_b });
      if (r.error && r.error.code !== "23505") throw new Error(r.error.message); // both wrote at once
      c = check<Conversation | null>(await findConversation(from, me, data.userId));
      if (!c) throw new Error("Não deu para abrir a conversa. Tente de novo.");
    }
    const sent = check<{ created_at: string }>(
      await from("direct_messages")
        .insert({ conversation_id: c.id, user_id: me, body: data.body, title_id: data.titleId })
        .select("created_at")
        .single(),
    );
    check(
      await from("conversations")
        .update({ last_message_at: sent.created_at, [readColumn(c, me)]: sent.created_at })
        .eq("id", c.id),
    );
    return { ok: true };
  });

/** Deletes one of your own messages, for both people. */
export const deleteDirect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    check(await from("direct_messages").delete().eq("id", data.id).eq("user_id", context.userId));
    return { ok: true };
  });
