import { beforeEach, describe, expect, it, vi } from "vitest";

// The real server handlers run here, as `session.userId`, against a small in-memory database.
const session = vi.hoisted(() => ({ userId: "" }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (d: unknown) => d;
    const b = {
      middleware: () => b,
      validator: (v: typeof validate) => ((validate = v), b),
      handler: (h: (a: unknown) => unknown) => async (a?: { data: unknown }) =>
        h({ data: validate(a?.data), context: { userId: session.userId } }),
    };
    return b;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));

type Row = Record<string, unknown>;
const store = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  n: 0,
}));
const UNIQUE: Record<string, string[]> = vi.hoisted(() => ({
  user_blocks: ["blocker_id", "blocked_id"],
  birth_dates: ["user_id"],
  conversations: ["user_a", "user_b"],
}));
vi.mock("@/integrations/supabase/client.server", () => {
  const from = (table: string) => {
    const filters: ((r: Row) => boolean)[] = [];
    let op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
    let payload: Row = {};
    let keys: string[] = [];
    let one = false;
    let sort: [string, boolean] | null = null;
    let max = Infinity;
    const run = () => {
      const rows = store.tables[table];
      if (!rows) return { data: null, error: { code: "PGRST205", message: "missing" } };
      const same = (k: string[]) => rows.find((r) => k.every((c) => r[c] === payload[c]));
      if (op === "upsert") {
        const old = same(keys);
        if (old) Object.assign(old, payload);
        else rows.push({ ...payload });
        return { data: null, error: null };
      }
      if (op === "insert") {
        if (UNIQUE[table] && same(UNIQUE[table]))
          return { data: null, error: { code: "23505", message: "duplicate" } };
        const at = new Date(Date.now() + ++store.n * 1000).toISOString();
        const id = `00000000-0000-4000-8000-${String(store.n).padStart(12, "0")}`;
        const extra =
          table === "conversations" ? { a_read_at: "", b_read_at: "", last_message_at: at } : {};
        const row = { id, created_at: at, status: "aberta", ...extra, ...payload };
        rows.push(row);
        return { data: one ? row : [row], error: null };
      }
      let hit = rows.filter((r) => filters.every((f) => f(r)));
      if (op === "update") hit.forEach((r) => Object.assign(r, payload));
      if (op === "delete") store.tables[table] = rows.filter((r) => !hit.includes(r));
      if (sort) {
        const [c, asc] = sort;
        hit = [...hit].sort((a, b) => String(a[c]).localeCompare(String(b[c])) * (asc ? 1 : -1));
      }
      hit = hit.slice(0, max).map((r) => ({
        ...r,
        profiles: store.tables["profiles"]?.find((p) => p["id"] === r["user_id"]) ?? null,
        titles: { name: r["title_id"] },
      }));
      return { data: one ? (hit[0] ?? null) : hit, error: null, count: hit.length };
    };
    const q: Record<string, unknown> = {
      select: () => q,
      order: (c: string, o: { ascending: boolean }) => ((sort = [c, o.ascending]), q),
      limit: (n: number) => ((max = n), q),
      insert: (p: Row) => ((op = "insert"), (payload = p), q),
      upsert: (p: Row, o: { onConflict: string }) => (
        (op = "upsert"),
        (payload = p),
        (keys = o.onConflict.split(",")),
        q
      ),
      update: (p: Row) => ((op = "update"), (payload = p), q),
      delete: () => ((op = "delete"), q),
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), q),
      neq: (c: string, v: unknown) => (filters.push((r) => r[c] !== v), q),
      gt: (c: string, v: string) => (filters.push((r) => String(r[c]) > v), q),
      in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), q),
      single: () => ((one = true), q),
      maybeSingle: () => ((one = true), q),
      then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) =>
        Promise.resolve().then(run).then(ok, no),
    };
    return q;
  };
  return { supabaseAdmin: { from } };
});

import {
  chooseDating,
  datingMatches,
  datingQueue,
  datingState,
  saveDatingProfile,
  setBirthDate,
  type Gender,
} from "@/lib/dating.functions";
import { deleteDirect, directChat, myConversations, sendDirect } from "@/lib/direct.functions";
import { ageOn } from "@/lib/people-db";
import {
  listReports,
  notDiscoverable,
  profileAccess,
  reportContent,
  resolveReport,
  safetyState,
  setBlocked,
  updatePrivacy,
} from "@/lib/safety.functions";

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BIA = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const CAIO = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const as = (userId: string) => (session.userId = userId);
const T = () => store.tables;
const follow = (a: string, b: string) => T()["follows"]!.push({ follower_id: a, following_id: b });
const say = (to: string, body = "oi") => sendDirect({ data: { userId: to, body, titleId: null } });
const open = {
  profile_visibility: "todos",
  dm_from: "todos",
  group_add: "todos",
  discoverable: true,
} as const;

beforeEach(() => {
  store.tables = Object.fromEntries(
    [
      "follows",
      "user_blocks",
      "content_reports",
      "privacy_settings",
      "moderators",
      "conversations",
      "direct_messages",
      "birth_dates",
      "dating_profiles",
      "dating_choices",
      "library_entries",
      "posts",
    ].map((t) => [t, []]),
  );
  T()["profiles"] = [ANA, BIA, CAIO].map((id, i) => ({
    id,
    username: ["ana", "bia", "caio"][i],
    display_name: ["Ana", "Bia", "Caio"][i],
    genres: [],
    bio: "",
  }));
  as(ANA);
});

describe("Bloqueio e privacidade", () => {
  it("bloquear desfaz o seguir e esconde um do outro", async () => {
    follow(ANA, BIA);
    follow(BIA, ANA);
    await setBlocked({ data: { userId: BIA, on: true } });
    expect(T()["follows"]).toEqual([]);
    expect(await profileAccess({ data: { userId: BIA } })).toEqual({
      blockedByMe: true,
      hidden: true,
    });
    as(BIA);
    expect(await notDiscoverable()).toEqual([ANA]);
    // Bia is never told she was blocked
    expect((await profileAccess({ data: { userId: ANA } })).blockedByMe).toBe(false);
    as(ANA);
    await setBlocked({ data: { userId: BIA, on: false } });
    expect(await notDiscoverable()).toEqual([]);
  });
  it("perfil restrito só abre para quem a dona segue", async () => {
    await updatePrivacy({ data: { ...open, profile_visibility: "sigo" } });
    as(BIA);
    expect((await profileAccess({ data: { userId: ANA } })).hidden).toBe(true);
    follow(ANA, BIA);
    expect((await profileAccess({ data: { userId: ANA } })).hidden).toBe(false);
  });
  it("sem as tabelas novas, bloqueio continua e privacidade fica escondida", async () => {
    delete T()["privacy_settings"];
    delete T()["moderators"];
    await setBlocked({ data: { userId: BIA, on: true } });
    const s = await safetyState();
    expect(s.supported).toBe(false);
    expect(s.blocked.map((p) => p.username)).toEqual(["bia"]);
  });
});

describe("Mensagens diretas", () => {
  it("por padrão só chega de quem a pessoa segue, e quem recebe pode responder", async () => {
    await expect(say(BIA)).rejects.toThrow("quem ela segue");
    follow(BIA, ANA);
    await say(BIA, "olá");
    as(BIA);
    const inbox = await myConversations();
    expect(inbox.conversations[0]).toMatchObject({ unread: true, last: { body: "olá" } });
    await directChat({ data: { userId: ANA } });
    expect((await myConversations()).conversations[0]?.unread).toBe(false);
    await say(ANA, "oi, Ana"); // Ana doesn't follow Bia, but wrote first
    expect(T()["conversations"]).toHaveLength(1);
  });
  it("quem está fora da conversa não lê nem apaga", async () => {
    follow(BIA, ANA);
    await say(BIA, "segredo");
    const id = String(T()["direct_messages"]![0]!["id"]);
    as(CAIO);
    expect((await myConversations()).conversations).toEqual([]);
    const chat = await directChat({ data: { userId: ANA } });
    expect(chat.supported && chat.messages).toEqual([]);
    await deleteDirect({ data: { id } });
    expect(T()["direct_messages"]).toHaveLength(1);
    await expect(
      reportContent({ data: { kind: "mensagem", id, reason: "Spam ou golpe", details: "" } }),
    ).rejects.toThrow("não existe");
  });
  it("bloqueio e “ninguém” fecham a conversa", async () => {
    follow(BIA, ANA);
    await say(BIA);
    as(BIA);
    await setBlocked({ data: { userId: ANA, on: true } });
    as(ANA);
    await expect(say(BIA)).rejects.toThrow("não está recebendo");
    const chat = await directChat({ data: { userId: BIA } });
    expect(chat.supported && chat.person).toBe(null);
    expect((await myConversations()).conversations).toEqual([]);
    as(CAIO);
    await updatePrivacy({ data: { ...open, dm_from: "ninguem" } });
    await expect(say(ANA)).rejects.toThrow("desligou");
  });
  it("com menor de idade, só se os dois se seguem", async () => {
    T()["birth_dates"]!.push({ user_id: BIA, birth_date: "2012-01-01" });
    T()["privacy_settings"]!.push({ user_id: BIA, ...open });
    await expect(say(BIA)).rejects.toThrow("se seguir");
    follow(BIA, ANA);
    await expect(say(BIA)).rejects.toThrow("se seguir");
    follow(ANA, BIA);
    await say(BIA);
  });
});

describe("Denúncias", () => {
  it("guarda a prova, e só a moderação lê e apaga", async () => {
    const id = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    T()["posts"]!.push({ id, user_id: BIA, body: "texto ruim" });
    await reportContent({
      data: { kind: "post", id, reason: "Assédio ou ameaça", details: "" },
    });
    await expect(listReports()).rejects.toThrow("moderação");
    const report = String(T()["content_reports"]![0]!["id"]);
    await expect(resolveReport({ data: { id: report, remove: true } })).rejects.toThrow();
    T()["moderators"]!.push({ user_id: CAIO });
    as(CAIO);
    expect((await listReports())[0]).toMatchObject({
      context: "texto ruim",
      reported: { username: "bia" },
      reporter: { username: "ana" },
    });
    await resolveReport({ data: { id: report, remove: true } });
    expect(T()["posts"]).toEqual([]);
    expect(await listReports()).toEqual([]);
  });
});

describe("Relacionamento 18+", () => {
  const join = async (id: string, birth: string, gender: Gender, wants: Gender[]) => {
    as(id);
    await setBirthDate({ data: { date: birth } });
    await saveDatingProfile({
      data: { active: true, about: "", gender, interested_in: wants, min_age: 18, max_age: 99 },
    });
  };
  it("conta a idade pelo dia do aniversário", () => {
    expect(ageOn("2008-12-28", "2026-12-27")).toBe(17);
    expect(ageOn("2008-12-27", "2026-12-27")).toBe(18);
  });
  it("menor não entra e não consegue trocar a data", async () => {
    await expect(datingQueue()).rejects.toThrow("data de nascimento");
    await setBirthDate({ data: { date: "2012-05-05" } });
    expect((await datingState()).access).toBe("menor");
    await expect(setBirthDate({ data: { date: "1990-05-05" } })).rejects.toThrow("já foi");
    await expect(datingQueue()).rejects.toThrow("maiores de 18");
    await expect(datingMatches()).rejects.toThrow("maiores de 18");
    await expect(chooseDating({ data: { userId: BIA, liked: true } })).rejects.toThrow();
    await expect(
      saveDatingProfile({
        data: {
          active: true,
          about: "",
          gender: "mulher",
          interested_in: ["homem"],
          min_age: 18,
          max_age: 99,
        },
      }),
    ).rejects.toThrow("maiores de 18");
  });
  it("só mostra quem combina dos dois lados, sem a data nem a preferência", async () => {
    await join(BIA, "1995-01-01", "mulher", ["homem"]);
    await join(CAIO, "1994-01-01", "homem", ["mulher"]);
    await join(ANA, "1996-01-01", "mulher", ["homem", "mulher"]);
    const cards = await datingQueue();
    expect(cards.map((c) => c.person.username)).toEqual(["caio"]); // Bia only wants men
    const text = JSON.stringify(cards);
    expect(text).not.toContain("1994");
    expect(text).not.toContain("interested");
    await setBlocked({ data: { userId: CAIO, on: true } });
    expect(await datingQueue()).toEqual([]);
  });
  it("o interesse só aparece quando é dos dois, e aí libera a conversa", async () => {
    await join(CAIO, "1994-01-01", "homem", ["mulher"]);
    await join(ANA, "1996-01-01", "mulher", ["homem"]);
    expect(await chooseDating({ data: { userId: CAIO, liked: true } })).toEqual({ match: false });
    as(CAIO);
    expect(await datingMatches()).toEqual([]);
    await expect(say(ANA)).rejects.toThrow("quem ela segue");
    expect(await chooseDating({ data: { userId: ANA, liked: true } })).toEqual({ match: true });
    expect((await datingMatches()).map((p) => p.username)).toEqual(["ana"]);
    await say(ANA);
  });
});
