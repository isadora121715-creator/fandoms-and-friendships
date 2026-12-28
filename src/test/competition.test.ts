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
    let skip = 0;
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
      hit = hit.slice(skip, skip + max).map((r) => ({
        ...r,
        profiles: store.tables["profiles"]?.find((p) => p["id"] === r["user_id"]) ?? null,
        titles: store.tables["titles"]?.find((x) => x["id"] === r["title_id"]) ?? null,
      }));
      return { data: one ? (hit[0] ?? null) : hit, error: null, count: hit.length };
    };
    const q: Record<string, unknown> = {
      select: () => q,
      order: (c: string, o: { ascending: boolean }) => ((sort = [c, o.ascending]), q),
      limit: (n: number) => ((max = n), q),
      range: (a: number, b: number) => ((skip = a), (max = b - a + 1), q),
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

import { GENRE_ICON } from "@/components/app/Medals";
import { addMonths, currentMonth, scoreboards, type LogRow } from "@/lib/competition";
import { competition, profileMedals } from "@/lib/competition.functions";
import { SHELF_GENRES } from "@/lib/genres";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const [ana, bia, caio, davi] = [id(1), id(2), id(3), id(4)];
const now = currentMonth();
const last = addMonths(now, -1);
const mark = (user_id: string, title_id: string, month = now, n = 1, day = "05") =>
  Array.from({ length: n }, (_, i) => ({
    user_id,
    title_id,
    month,
    season: 1,
    episode: i,
    day: month.slice(0, 8) + day,
  }));
const both = (a: string, b: string) => [
  { follower_id: a, following_id: b },
  { follower_id: b, following_id: a },
];

beforeEach(() => {
  session.userId = ana;
  store.tables = {
    profiles: [ana, bia, caio, davi].map((x) => ({ id: x, username: x, display_name: x })),
    // Davi is followed by Ana but doesn't follow back.
    follows: [...both(ana, bia), ...both(ana, caio), { follower_id: ana, following_id: davi }],
    titles: [
      { id: "f1", kind: "filme", genres: ["Ação", "Drama"] },
      { id: "f2", kind: "filme", genres: ["Ação"] },
      { id: "f3", kind: "filme", genres: ["Comédia"] },
      { id: "s1", kind: "serie", genres: ["Terror"] },
      { id: "g1", kind: "jogo", genres: ["RPG"] },
    ],
    competition_results: [],
    watch_log: [
      ...mark(ana, "f1"),
      ...mark(ana, "f2"),
      ...mark(bia, "f3"),
      ...mark(bia, "s1", now, 6),
      ...mark(caio, "s1", now, 3),
      ...mark(ana, "s1", now, 3),
      ...mark(davi, "s1", now, 20),
    ],
  };
});

describe("competição do mês", () => {
  it("compara só quem se segue e dá as medalhas certas", async () => {
    const c = (await competition({ data: { month: null } }))!;
    expect(c.friends).toBe(2);
    expect(c.boards.filme).toEqual([
      { id: ana, n: 2 },
      { id: bia, n: 1 },
    ]);
    expect(c.boards.serie.map((s) => s.n)).toEqual([6, 3, 3]);
    expect(c.boards.jogo).toEqual([]);
    expect(c.genres.map((g) => [g.kind, g.genre, g.top[0]!.id])).toEqual([
      ["serie", "Terror", bia],
      ["filme", "Ação", ana],
    ]);
    // Empate em episódios: as duas pessoas ficam em 2º.
    expect(c.medals).toEqual([
      { kind: "filme", genre: null, place: 1, n: 2 },
      { kind: "serie", genre: null, place: 2, n: 3 },
      { kind: "filme", genre: "Ação", place: 1, n: 2 },
    ]);
  });
  it("não conta quem marca coisas antigas de uma vez, nem quem está sem amigos", async () => {
    const rows = mark(ana, "s1", now, 200).map((r) => ({
      ...r,
      titles: { kind: "serie", genres: [] },
    })) as unknown as LogRow[];
    expect(scoreboards(rows).boards.serie[0]!.n).toBe(30);
    session.userId = davi;
    const c = (await competition({ data: { month: null } }))!;
    expect([c.friends, c.medals, c.boards.serie]).toEqual([0, [], []]);
  });
  it("lê mais de mil marcações", async () => {
    store.tables["watch_log"] = Array.from({ length: 40 }, (_, d) =>
      mark(bia, "s1", now, 30, `d${String(d).padStart(2, "0")}`),
    ).flat();
    expect((await competition({ data: { month: null } }))!.boards.serie[0]!.n).toBe(1200);
  });
  it("medalhas de mês encerrado não mudam depois", async () => {
    store.tables["watch_log"]!.push(...mark(ana, "g1", last), ...mark(bia, "f1", last, 2));
    const won = [{ month: last, medals: [{ kind: "jogo", genre: null, place: 1, n: 1 }] }];
    expect(await profileMedals({ data: { userId: ana } })).toEqual(won);
    store.tables["follows"] = [];
    store.tables["watch_log"]!.push(...mark(bia, "g1", last, 5));
    expect(await profileMedals({ data: { userId: ana } })).toEqual(won);
    const c = (await competition({ data: { month: last } }))!;
    expect([c.month, c.friends, c.medals]).toEqual([last, 2, won[0]!.medals]);
  });
  it("fica escondida sem as tabelas e respeita bloqueio", async () => {
    store.tables["user_blocks"] = [{ blocker_id: bia, blocked_id: ana }];
    expect((await competition({ data: { month: null } }))!.friends).toBe(1);
    expect(await profileMedals({ data: { userId: bia } })).toEqual([]);
    delete store.tables["watch_log"];
    expect(await competition({ data: { month: null } })).toBeNull();
    expect(await profileMedals({ data: { userId: ana } })).toEqual([]);
  });
  it("todo gênero tem um símbolo próprio", () => {
    expect(SHELF_GENRES.filter((g) => !GENRE_ICON[g])).toEqual([]);
    expect(new Set(Object.values(GENRE_ICON)).size).toBe(Object.keys(GENRE_ICON).length);
  });
});
