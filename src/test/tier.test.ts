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

import { convertRows, emptyRows, nudgeItem, placeItem } from "@/lib/tier-edit";
import {
  commentTierList,
  deleteTierComment,
  deleteTierList,
  profileTierLists,
  saveTierList,
  tierListDetail,
  titleTierLists,
} from "@/lib/tier.functions";
import { reportContent, setBlocked } from "@/lib/safety.functions";

const id = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, "0")}`;
const [ana, bia, caio] = [id(1), id(2), id(3)];
const as = (u: string) => (session.userId = u);
const person = (u: string, name: string) => ({ id: u, username: name, display_name: name });
const item = (x: string) => ({ id: x, name: x, image: null as string | null });
const people = {
  name: "Dark",
  kind: "personagem" as const,
  titleId: "dark",
  format: "tier" as const,
  rows: [{ label: "S", items: [item("jonas"), item("martha")] }],
};

beforeEach(() => {
  store.n = 0;
  store.tables = {
    profiles: [person(ana, "ana"), person(bia, "bia"), person(caio, "caio")],
    titles: [
      { id: "dark", name: "Dark", kind: "serie" },
      { id: "lost", name: "Lost", kind: "serie" },
      { id: "hades", name: "Hades", kind: "jogo" },
    ],
    follows: [],
    user_blocks: [],
    privacy_settings: [],
    content_reports: [],
    tier_lists: [],
    tier_list_comments: [],
  };
  as(ana);
});

describe("tier lists", () => {
  it("fica desligado enquanto as tabelas não existem", async () => {
    delete store.tables["tier_lists"];
    expect((await profileTierLists({ data: { userId: ana } })).supported).toBe(false);
    expect((await titleTierLists({ data: { titleId: "dark" } })).supported).toBe(false);
  });

  it("outra pessoa vê, comenta e monta a própria versão", async () => {
    const { id: list } = await saveTierList({ data: people });
    as(bia);
    expect((await titleTierLists({ data: { titleId: "dark" } })).lists).toHaveLength(1);
    await commentTierList({ data: { id: list, body: "Martha merece S" } });
    expect((await tierListDetail({ data: { id: list } })).comments).toHaveLength(1);
    await saveTierList({ data: people });
    expect((await titleTierLists({ data: { titleId: "dark" } })).lists).toHaveLength(2);
  });

  it("só a dona edita ou apaga", async () => {
    const { id: list } = await saveTierList({ data: people });
    as(bia);
    await expect(saveTierList({ data: { ...people, id: list, name: "x" } })).rejects.toThrow();
    await deleteTierList({ data: { id: list } });
    expect(store.tables["tier_lists"]).toHaveLength(1);
    as(ana);
    await saveTierList({ data: { ...people, id: list, name: "Novo" } });
    expect(store.tables["tier_lists"]![0]!["name"]).toBe("Novo");
    await deleteTierList({ data: { id: list } });
    expect(store.tables["tier_lists"]).toHaveLength(0);
  });

  it("comentário: apaga quem escreveu ou a dona da lista, mais ninguém", async () => {
    const { id: list } = await saveTierList({ data: people });
    as(bia);
    await commentTierList({ data: { id: list, body: "oi" } });
    const c = store.tables["tier_list_comments"]![0]!["id"] as string;
    as(caio);
    await expect(deleteTierComment({ data: { id: c } })).rejects.toThrow();
    as(ana);
    await deleteTierComment({ data: { id: c } });
    expect(store.tables["tier_list_comments"]).toHaveLength(0);
  });

  it("quem está bloqueado não vê nem comenta", async () => {
    const { id: list } = await saveTierList({ data: people });
    await setBlocked({ data: { userId: bia, on: true } });
    as(bia);
    expect((await tierListDetail({ data: { id: list } })).list).toBeNull();
    expect((await profileTierLists({ data: { userId: ana } })).lists).toHaveLength(0);
    await expect(commentTierList({ data: { id: list, body: "oi" } })).rejects.toThrow();
  });

  it("recusa conteúdo inválido e usa o nome do catálogo", async () => {
    const series = { ...people, kind: "serie" as const, titleId: null };
    const rows = (...x: string[]) => [{ label: "", items: x.map(item) }];
    await expect(saveTierList({ data: { ...series, rows: rows("hades") } })).rejects.toThrow();
    await expect(
      saveTierList({ data: { ...series, rows: rows("dark", "dark") } }),
    ).rejects.toThrow();
    await expect(saveTierList({ data: { ...people, titleId: null } })).rejects.toThrow();
    await expect(
      saveTierList({ data: { ...people, format: "top5", rows: rows(..."abcdef") } }),
    ).rejects.toThrow();
    const evil = { ...item("x"), image: "https://example.com/rastreio.png" };
    await expect(
      saveTierList({ data: { ...people, rows: [{ label: "S", items: [evil] }] } }),
    ).rejects.toThrow();
    await saveTierList({ data: { ...series, format: "top5", rows: rows("dark") } });
    const saved = store.tables["tier_lists"]![0]!["rows"] as typeof people.rows;
    expect(saved[0]!.items[0]!.name).toBe("Dark");
  });

  it("dá para denunciar a lista, com cópia do conteúdo", async () => {
    const { id: list } = await saveTierList({ data: people });
    as(bia);
    await reportContent({
      data: { kind: "tierlist", id: list, reason: "Spam ou golpe", details: "" },
    });
    expect(String(store.tables["content_reports"]![0]!["context"])).toContain("jonas, martha");
  });
});

describe("montador", () => {
  const [a, b, c] = [item("a"), item("b"), item("c")];
  const names = (r: { items: { id: string }[] }[]) =>
    r.map((x) => x.items.map((i) => i.id).join(""));
  it("move entre faixas sem duplicar e muda a ordem", () => {
    let r = placeItem(placeItem(emptyRows("tier"), a, 0), b, 0);
    r = placeItem(r, a, 1);
    expect(names(r)).toEqual(["b", "a", "", "", ""]);
    r = nudgeItem(placeItem(r, c, 0), "c", -1);
    expect(names(r)[0]).toBe("cb");
    expect(nudgeItem(r, "c", -1)).toBe(r);
  });
  it("respeita o limite do top e troca de formato mantendo a ordem", () => {
    let r = emptyRows("top5");
    for (const x of "123456") r = placeItem(r, item(x), 0, undefined, 5);
    expect(names(r)).toEqual(["12345"]);
    r = placeItem(r, item("5"), 0, 0, 5);
    expect(names(r)).toEqual(["51234"]);
    expect(names(convertRows(r, "tier"))[0]).toBe("51234");
    expect(names(convertRows(convertRows(r, "tier"), "top5"))).toEqual(["51234"]);
  });
});
