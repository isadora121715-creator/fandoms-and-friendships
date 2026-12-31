import { beforeEach, describe, expect, it, vi } from "vitest";

// The real server handlers run here, as `session.userId`, against a small in-memory database.
const session = vi.hoisted(() => ({ userId: "" }));
const files = vi.hoisted(() => ({ removed: [] as string[] }));
type Row = Record<string, unknown>;
const db = vi.hoisted(() => ({ t: {} as Record<string, Record<string, unknown>[]>, n: 0 }));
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
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    storage: {
      getBucket: async () => ({ data: {} }),
      from: () => ({
        createSignedUrls: async (paths: string[]) => ({
          data: paths.map((path) => ({ path, signedUrl: `https://x/${path}` })),
          error: null,
        }),
        list: async () => ({ data: [{ name: "a.jpg" }] }),
        remove: async (p: string[]) => void files.removed.push(...p),
      }),
    },
    from: (table: string) => {
      const filters: ((r: Row) => boolean)[] = [];
      let op = "select";
      let payload: Row = {};
      let one = false;
      const run = () => {
        const rows = db.t[table];
        if (!rows) return { data: null, error: { code: "PGRST205", message: "missing" } };
        if (op === "insert" || op === "upsert") {
          payload["id"] ??= `00000000-0000-4000-9000-${String(++db.n).padStart(12, "0")}`;
          rows.push(payload);
          return { data: payload, error: null };
        }
        const hit = rows.filter((r) => filters.every((f) => f(r)));
        const before = hit.map((r) => ({ ...r }));
        if (op === "update") hit.forEach((r) => Object.assign(r, payload));
        if (op === "delete") db.t[table] = rows.filter((r) => !hit.includes(r));
        return { data: one ? (before[0] ?? null) : before, error: null, count: hit.length };
      };
      const write = (name: string) => (p: Row) => ((op = name), (payload = { ...p }), q);
      const same = () => q;
      const q: Record<string, unknown> = {
        select: same,
        order: same,
        limit: same,
        insert: write("insert"),
        upsert: write("upsert"),
        update: write("update"),
        delete: () => ((op = "delete"), q),
        eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), q),
        neq: (c: string, v: unknown) => (filters.push((r) => r[c] !== v), q),
        in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), q),
        single: () => ((one = true), q),
        maybeSingle: () => ((one = true), q),
        then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) =>
          Promise.resolve().then(run).then(ok, no),
      };
      return q;
    },
  },
}));

import { visibleActivity, type ActivityRow, type Viewer } from "@/lib/activity";
import {
  chapterName,
  dayLabel,
  EMPTY_DIARY,
  factsOf,
  filledFacts,
  isShotOf,
  type DiaryValues,
} from "@/lib/diaries";
import {
  createDiary,
  deleteChapter,
  deleteDiary,
  diaryDetail,
  diaryHome,
  followDiary,
  listDiaries,
  saveChapter,
  updateDiary,
} from "@/lib/diaries.functions";

const uid = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const ana = uid(1);
const bia = uid(2);
const open = uid(3);
const secret = uid(4);
const chapter = uid(5);
const person = (id: string) => ({ id, username: id, display_name: id });
const diary = (id: string, is_public: boolean) => ({
  ...EMPTY_DIARY,
  id,
  user_id: ana,
  title_id: "fc",
  name: "Alavés",
  is_public,
  notes: "só minha",
  updated_at: "2026-12-01T00:00:00Z",
  titles: { id: "fc", name: "FC", kind: "jogo", year: 2026, hue: 1 },
  profiles: person(ana),
  diary_followers: [],
  diary_chapters: [
    { id: uid(6), name: "Dois", body: "", happened_on: null, images: [], created_at: "2026-02-01" },
    {
      id: chapter,
      name: "Um",
      body: "",
      happened_on: null,
      images: [`diary-${id}/a.jpg`],
      created_at: "2026-01-01",
    },
  ],
});
const values: DiaryValues = { ...EMPTY_DIARY, name: "Minha carreira" };

describe("regras do diário", () => {
  it("numera os capítulos sem repetir o que a pessoa escreveu", () => {
    expect(chapterName(2, "Primeira rodada")).toBe("Capítulo 2 — Primeira rodada");
    expect(chapterName(3, "Capítulo 1 — O início")).toBe("Capítulo 3 — O início");
    expect(chapterName(1, "Capítulo 1")).toBe("Capítulo 1");
  });
  it("mostra só o que foi preenchido, com zero contando", () => {
    const d = { ...values, hours: 42.5, percent: 0, started_on: "2027-01-01" };
    expect(filledFacts(d, "jogo").map((f) => f.value)).toEqual([
      dayLabel("2027-01-01"),
      "42,5 h",
      "0%",
    ]);
    expect(dayLabel("2027-01-01")).toContain("1 de jan");
    expect(factsOf("filme").map(([k]) => k)).not.toContain("difficulty");
  });
  it("só aceita capturas da pasta do próprio diário", () => {
    expect(isShotOf(open, `diary-${open}/a-1.jpg`)).toBe(true);
    for (const p of [`diary-${secret}/a.jpg`, `diary-${open}/../x.jpg`, `${ana}/avatar-1.jpg`])
      expect(isShotOf(open, p)).toBe(false);
  });
});

describe("servidor dos diários", () => {
  beforeEach(() => {
    session.userId = bia;
    files.removed = [];
    db.t = {
      diaries: [diary(open, true), diary(secret, false)],
      diary_chapters: [
        { id: chapter, diary_id: open, images: [`diary-${open}/a.jpg`, `diary-${open}/b.jpg`] },
      ],
      diary_followers: [],
      activities: [],
      user_blocks: [],
      privacy_settings: [],
      follows: [],
    };
  });
  const write = (over: object = {}) =>
    saveChapter({
      data: {
        diaryId: open,
        id: null,
        name: "x",
        body: "",
        happened_on: null,
        images: [],
        ...over,
      },
    });

  it("privado só abre para quem escreveu; anotações nunca saem", async () => {
    expect(await diaryDetail({ data: { id: secret } })).toBeNull();
    const seen = await diaryDetail({ data: { id: open } });
    expect(seen).toMatchObject({ name: "Alavés", notes: "" });
    expect(JSON.stringify(seen)).not.toContain("só minha");
    expect(seen!.chapters.map((c) => c.name)).toEqual(["Um", "Dois"]);
    expect(seen!.chapters[0]!.images[0]!.url).toBe(`https://x/diary-${open}/a.jpg`);
    session.userId = ana;
    expect(await diaryDetail({ data: { id: secret } })).toMatchObject({ notes: "só minha" });
  });
  it("bloqueados e perfis restritos não aparecem em lugar nenhum", async () => {
    expect((await listDiaries({ data: { userId: ana } })).diaries.map((d) => d.id)).toEqual([open]);
    expect((await diaryHome()).discover).toHaveLength(1);
    db.t["user_blocks"] = [{ blocker_id: ana, blocked_id: bia }];
    expect(await diaryDetail({ data: { id: open } })).toBeNull();
    expect((await listDiaries({ data: { titleId: "fc" } })).diaries).toEqual([]);
    expect((await diaryHome()).discover).toEqual([]);
    await expect(followDiary({ data: { id: open, on: true } })).rejects.toThrow("disponível");
  });
  it("conta os capítulos novos de quem acompanha", async () => {
    db.t["diary_followers"] = [
      { diary_id: open, user_id: bia, seen_at: "2026-01-15T00:00:00Z" },
      { diary_id: secret, user_id: bia, seen_at: "2026-01-15T00:00:00Z" },
    ];
    const home = await diaryHome();
    expect(home.following).toMatchObject([{ id: open, fresh: 1 }]);
    expect(home.discover).toEqual([]);
    await expect(followDiary({ data: { id: secret, on: true } })).rejects.toThrow("disponível");
  });
  it("só quem escreveu muda ou apaga", async () => {
    const tries = [
      () => write(),
      () => updateDiary({ data: { id: open, values } }),
      () => deleteDiary({ data: { id: open } }),
      () => deleteChapter({ data: { diaryId: open, id: chapter } }),
    ];
    for (const t of tries) await expect(t()).rejects.toThrow("não é seu");
  });
  it("tira do armazenamento as capturas que saíram do capítulo", async () => {
    session.userId = ana;
    await expect(write({ images: [`diary-${secret}/a.jpg`] })).rejects.toThrow("não é deste");
    await write({ id: chapter, images: [`diary-${open}/b.jpg`] });
    expect(files.removed).toEqual([`diary-${open}/a.jpg`]);
    await expect(write({ id: uid(9) })).rejects.toThrow("não existe mais");
    await write({ name: "Novo" });
    expect(db.t["diary_chapters"]!.at(-1)).toMatchObject({ name: "Novo", diary_id: open });
  });
  it("cria privado e recusa valores impossíveis", async () => {
    const make = (v: object) =>
      createDiary({ data: { titleId: "fc", values: { ...values, ...v } } });
    await make({});
    expect(db.t["diaries"]!.at(-1)).toMatchObject({ user_id: bia, is_public: false });
    await expect(make({ percent: 101 })).rejects.toThrow();
    await expect(make({ started_on: "2026-02-31" })).rejects.toThrow();
    await expect(make({ started_on: "2026-02-02", finished_on: "2026-02-01" })).rejects.toThrow(
      "antes do início",
    );
  });
  it("avisa quando o script ainda não rodou", async () => {
    delete db.t["diaries"];
    expect((await diaryHome()).supported).toBe(false);
    expect((await listDiaries({ data: { userId: ana } })).supported).toBe(false);
  });
});

describe("capítulos no feed", () => {
  const row = (is_public: boolean) =>
    ({
      id: "a",
      user_id: ana,
      kind: "capitulo",
      ref: chapter,
      created_at: "2026-12-01",
      data: {},
      person: person(ana),
      titles: { id: "fc", kind: "jogo", genres: [] },
      chapter: {
        id: chapter,
        name: "Um",
        body: "x".repeat(500),
        images: ["p.jpg"],
        diaries: { id: open, user_id: ana, name: "Alavés", is_public },
      },
      activity_likes: [],
      activity_comments: [],
    }) as unknown as ActivityRow;
  const viewer = (hidden: string[] = []) =>
    ({
      id: bia,
      hidden: new Set(),
      off: new Set(),
      settings: new Map([[ana, { hidden, episode_rating: false }]]),
    }) as unknown as Viewer;
  it("somem quando o diário fica privado, é apagado ou a pessoa desliga", () => {
    const a = visibleActivity(row(true), viewer())!;
    expect(a.chapter).toMatchObject({ name: "Um", image: "p.jpg", diary: { name: "Alavés" } });
    expect(a.chapter!.body.length).toBeLessThan(300);
    expect(visibleActivity(row(false), viewer())).toBeNull();
    expect(visibleActivity({ ...row(true), chapter: null }, viewer())).toBeNull();
    expect(visibleActivity(row(true), viewer(["diarios"]))).toBeNull();
  });
});
