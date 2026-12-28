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

import { SEED_TITLES } from "@/lib/catalog-data";
import { genresForKind, genresFrom, SHELF_GENRES } from "@/lib/genres";
import { fillGenres, moveTitleGenre, setTitleGenre } from "@/lib/shelf.functions";

const [ana, mod] = ["ana", "mod"];
const genresOf = (id: string) => store.tables["titles"]!.find((t) => t["id"] === id)!["genres"];

beforeEach(() => {
  store.tables = {
    profiles: [],
    moderators: [{ user_id: mod }],
    titles: [
      { id: "arrow", kind: "serie", genres: [] },
      { id: "dark", kind: "serie", genres: ["Drama"] },
      { id: "gossip-girl", kind: "serie", genres: ["Drama", "Comédia"] },
    ],
  };
  session.userId = ana;
});

describe("gênero pelo texto", () => {
  it("põe Arrow em Super-heróis", () => {
    const text = "série de ficção científica. telessérie de ação. série de super-heróis. drama";
    expect(genresFrom(text, "serie")).toEqual([
      "Super-heróis",
      "Ficção científica",
      "Ação",
      "Drama",
    ]);
  });
  it("não se engana com palavras parecidas", () => {
    expect(
      genresFrom("série de animação, adaptação de um romance de Kass Morgan", "serie"),
    ).toEqual(["Animação"]);
    expect(genresFrom("série de comédia da plataforma de streaming", "serie")).toEqual(["Comédia"]);
    expect(genresFrom("jogo eletrônico de plataforma", "jogo")).toEqual(["Plataforma"]);
  });
  it("conhece todos os gêneros do catálogo original", () => {
    const unknown = SEED_TITLES.flatMap((t) => t.genres).filter((g) => !SHELF_GENRES.includes(g));
    expect([...new Set(unknown)]).toEqual([]);
  });
});

describe("prateleiras", () => {
  it("qualquer pessoa adiciona a um gênero, sem repetir nem perder os outros", async () => {
    const add = { titleId: "dark", genre: "Mistério", on: true };
    await setTitleGenre({ data: add });
    await setTitleGenre({ data: add });
    expect(genresOf("dark")).toEqual(["Drama", "Mistério"]);
    await expect(setTitleGenre({ data: { ...add, genre: "Inventado" } })).rejects.toThrow();
  });
  it("só a moderação tira", async () => {
    const drop = { titleId: "gossip-girl", genre: "Comédia", on: false };
    await expect(setTitleGenre({ data: drop })).rejects.toThrow("moderação");
    session.userId = mod;
    await setTitleGenre({ data: drop });
    expect(genresOf("gossip-girl")).toEqual(["Drama"]);
    await expect(setTitleGenre({ data: { ...drop, genre: "Drama" } })).rejects.toThrow("único");
  });
  it("só a moderação troca de gênero, sem repetir", async () => {
    const move = { titleId: "gossip-girl", from: "Comédia", to: "Juvenil" };
    await expect(moveTitleGenre({ data: move })).rejects.toThrow("moderação");
    session.userId = mod;
    await moveTitleGenre({ data: move });
    expect(genresOf("gossip-girl")).toEqual(["Drama", "Juvenil"]);
    await moveTitleGenre({ data: { ...move, from: "Juvenil", to: "Drama" } });
    expect(genresOf("gossip-girl")).toEqual(["Drama"]);
    expect(genresForKind("serie")).not.toContain("Corrida");
    expect(genresForKind("jogo")).toContain("Co-op");
  });
  it("o conserto automático só mexe em título sem gênero", async () => {
    await fillGenres({ data: { titleId: "arrow", genres: ["Super-heróis", "Ação"] } });
    await fillGenres({ data: { titleId: "dark", genres: ["Comédia"] } });
    expect(genresOf("arrow")).toEqual(["Super-heróis", "Ação"]);
    expect(genresOf("dark")).toEqual(["Drama"]);
  });
});
