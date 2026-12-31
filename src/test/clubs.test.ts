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
const db = vi.hoisted(() => ({ t: {} as Record<string, Record<string, unknown>[]>, n: 0 }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const filters: ((r: Row) => boolean)[] = [];
      let op = "select";
      let payload: Row[] = [];
      let keys: string[] = [];
      let one = false;
      const run = () => {
        const rows = db.t[table];
        if (!rows) return { data: null, error: { code: "PGRST205", message: "missing" } };
        if (op === "insert" || op === "upsert")
          for (const p of payload) {
            const old = keys.length && rows.find((r) => keys.every((k) => r[k] === p[k]));
            if (old) Object.assign(old, p);
            else {
              p["id"] ??= `00000000-0000-4000-9000-${String(++db.n).padStart(12, "0")}`;
              rows.push(p);
            }
          }
        const hit =
          op === "insert" || op === "upsert"
            ? payload
            : rows.filter((r) => filters.every((f) => f(r)));
        if (op === "update") hit.forEach((r) => Object.assign(r, payload[0]));
        if (op === "delete") db.t[table] = rows.filter((r) => !hit.includes(r));
        return { data: one ? (hit[0] ?? null) : hit, error: null, count: hit.length };
      };
      const write = (name: string) => (p: Row | Row[], o?: { onConflict: string }) => (
        (op = name),
        (payload = [p].flat()),
        (keys = o?.onConflict.split(",") ?? []),
        q
      );
      const q: Record<string, unknown> = {
        select: () => q,
        order: () => q,
        limit: () => q,
        range: () => q,
        insert: write("insert"),
        upsert: write("upsert"),
        update: write("update"),
        delete: () => ((op = "delete"), q),
        eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), q),
        gt: (c: string, v: string) => (filters.push((r) => String(r[c]) > v), q),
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

import {
  average,
  compared,
  headline,
  highlightOf,
  leaders,
  whenOf,
  type ClubEvent,
  type ClubPoll,
  type Compared,
} from "@/lib/clubs";
import {
  addClubList,
  addEvent,
  addPoll,
  answerEvent,
  clubDetail,
  clubLibrary,
  closePoll,
  removeFromClub,
  setClubListItem,
  setClubTitle,
  updateClub,
  votePoll,
} from "@/lib/clubs.functions";

const uid = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const [ana, bia, caio, fora, club, other] = [1, 2, 3, 4, 8, 9].map(uid) as [
  string,
  string,
  string,
  string,
  string,
  string,
];
const film = (id: string, kind = "filme") => ({ id, name: id, kind, year: 2014, hue: 1 }) as never;
const NOW = Date.parse("2026-12-31T15:00:00Z");
const at = (days: number) => new Date(NOW + days * 86_400_000).toISOString();
const event = (days: number, title: unknown = film("a")) =>
  ({ id: `e${days}`, name: "", title, starts_at: at(days), going: [], notGoing: [] }) as never;
const poll = (days: number, ...votes: [string, number][]) =>
  ({
    id: "p",
    question: "?",
    closes_at: at(days),
    options: votes.map(([id, n]) => ({ title: film(id), voters: Array(n).fill("x") })),
  }) as unknown as ClubPoll;

describe("destaque do clube", () => {
  it("mostra a próxima sessão com o nome certo para o tipo", () => {
    const h = highlightOf([event(20), event(2), event(-3)], [], NOW)!;
    expect(h).toMatchObject({ type: "sessao", event: { id: "e2" } });
    expect(headline(h, NOW)).toBe("Filme escolhido da semana");
    expect(headline({ type: "sessao", event: event(2, film("g", "jogo")) }, NOW)).toBe(
      "Jogo escolhido da semana",
    );
    expect(headline({ type: "sessao", event: event(20) }, NOW)).toBe("Próxima sessão");
  });
  it("sem sessão marcada, mostra quem venceu a votação, menos em empate", () => {
    expect(highlightOf([], [poll(-1, ["a", 2], ["b", 1])], NOW)).toMatchObject({
      type: "vencedor",
      title: { id: "a" },
    });
    expect(highlightOf([], [poll(-1, ["a", 1], ["b", 1])], NOW)).toBeNull();
    expect(highlightOf([], [poll(1, ["a", 2])], NOW)).toBeNull();
    const seen: ClubEvent[] = [event(-0.5)];
    expect(highlightOf(seen, [poll(-1, ["a", 2])], NOW)).toBeNull();
    expect(leaders(poll(-1, ["a", 0]))).toEqual([]);
  });
  it("escreve o dia como se fala", () => {
    const tz = "America/Sao_Paulo";
    expect(whenOf("2027-01-02T23:00:00Z", NOW, tz)).toBe("Sábado · 20h");
    expect(whenOf("2027-01-20T23:30:00Z", NOW, tz)).toMatch(/^Qua.*20 de jan.* · 20h30$/);
  });
});

describe("comparar avaliações", () => {
  const c = (name: string, ...r: (number | null)[]): Compared => ({
    title: film(name),
    inLibrary: false,
    added_by: null,
    entries: r.map((rating, i) => ({ user_id: String(i), rating, status: null })),
  });
  it("ordena por média, quantidade e discordância", () => {
    const list = [c("a", 5, 1), c("b", 4, 4, 4), c("só uma", 5, null)];
    expect(compared(list, "media").map((x) => x.title.id)).toEqual(["b", "a"]);
    expect(compared(list, "divide").map((x) => x.title.id)).toEqual(["a"]);
    expect(average(c("x", null))).toBeNull();
  });
});

describe("servidor dos clubes", () => {
  const future = () => new Date(Date.now() + 86_400_000).toISOString();
  beforeEach(() => {
    session.userId = bia;
    db.t = {
      groups: [
        { id: club, owner_id: ana },
        { id: other, owner_id: fora },
      ],
      group_members: [
        ...[ana, bia, caio].map((user_id) => ({ group_id: club, user_id })),
        { group_id: other, user_id: fora },
      ],
      user_blocks: [],
      privacy_settings: [],
      library_entries: [],
      follows: [],
    };
    for (const t of ["profiles", "events", "event_people", "polls", "poll_options", "votes"])
      db.t[`club_${t}`] = [];
    for (const t of ["library", "lists", "list_items"]) db.t[`club_${t}`] = [];
  });

  it("quem não é membro não vê nem muda nada", async () => {
    session.userId = fora;
    const g = { groupId: club };
    const tries = [
      () => clubDetail({ data: g }),
      () => clubLibrary({ data: g }),
      () => setClubTitle({ data: { ...g, titleId: "a", on: true } }),
      () => addClubList({ data: { ...g, name: "x" } }),
      () => addPoll({ data: { ...g, question: "?", titleIds: ["a", "b"], days: 1 } }),
      () => addEvent({ data: { ...g, titleId: "a", name: "", place: "", startsAt: future() } }),
    ];
    for (const t of tries) await expect(t()).rejects.toThrow("Você não está neste clube");
  });
  it("não mexe em coisas de outro clube", async () => {
    const { id } = await addClubList({ data: { groupId: club, name: "Nossa" } });
    session.userId = fora;
    await expect(
      setClubListItem({ data: { groupId: other, id, titleId: "a", on: true } }),
    ).rejects.toThrow("não existe mais");
    await expect(removeFromClub({ data: { groupId: other, what: "lista", id } })).rejects.toThrow(
      "não existe mais",
    );
  });
  it("cada pessoa tem um voto, que pode trocar até encerrar", async () => {
    const { id } = await addPoll({
      data: { groupId: club, question: "Qual?", titleIds: ["a", "b"], days: 1 },
    });
    const vote = (titleId: string) => votePoll({ data: { groupId: club, id, titleId } });
    await vote("a");
    await vote("b");
    expect(db.t["club_votes"]).toMatchObject([{ user_id: bia, title_id: "b" }]);
    session.userId = caio;
    await expect(closePoll({ data: { groupId: club, id } })).rejects.toThrow("Só quem criou");
    session.userId = ana;
    await closePoll({ data: { groupId: club, id } });
    await expect(vote("a")).rejects.toThrow("já terminou");
  });
  it("sessão: quem marca já vai, e só autor ou dono cancela", async () => {
    const data = { groupId: club, titleId: "a", name: "", place: "", startsAt: future() };
    await expect(addEvent({ data: { ...data, startsAt: "2020-01-01T00:00:00Z" } })).rejects.toThrow(
      "não passou",
    );
    await expect(addEvent({ data: { ...data, titleId: null } })).rejects.toThrow();
    const { id } = await addEvent({ data });
    session.userId = caio;
    await answerEvent({ data: { groupId: club, id, going: false } });
    expect(db.t["club_event_people"]!.map((p) => [p["user_id"], p["going"]])).toEqual([
      [bia, true],
      [caio, false],
    ]);
    await expect(removeFromClub({ data: { groupId: club, what: "sessao", id } })).rejects.toThrow(
      "Só quem criou",
    );
    session.userId = ana;
    await removeFromClub({ data: { groupId: club, what: "sessao", id } });
    expect(db.t["club_events"]).toEqual([]);
  });
  it("quem saiu não conta e quem foi bloqueado não aparece", async () => {
    const e = (created_by: string) => ({
      group_id: club,
      created_by,
      titles: null,
      club_event_people: [bia, fora].map((user_id) => ({ user_id, going: true })),
    });
    db.t["club_events"] = [e(ana), e(caio)];
    db.t["user_blocks"] = [{ blocker_id: caio, blocked_id: bia }];
    const c = (await clubDetail({ data: { groupId: club } }))!;
    expect(c.events.map((x) => [x.created_by, x.going])).toEqual([[ana, [bia]]]);
    expect(c.type).toBe("amigos");
  });
  it("comparação respeita perfis restritos e só traz o que é do clube", async () => {
    const entry = (user_id: string, title_id: string, rating: number) => ({
      user_id,
      title_id,
      rating,
      status: null,
      titles: film(title_id),
    });
    db.t["library_entries"] = [
      entry(ana, "x", 5),
      entry(bia, "x", 2),
      entry(bia, "sozinha", 4),
      entry(caio, "x", 1),
      entry(fora, "x", 1),
    ];
    db.t["privacy_settings"] = [{ user_id: caio, profile_visibility: "ninguem" }];
    const list = (await clubLibrary({ data: { groupId: club } }))!;
    expect(list.map((c) => [c.title.id, c.entries.map((e) => e.user_id)])).toEqual([
      ["x", [ana, bia]],
    ]);
  });
  it("só quem criou o clube edita a página, e sem as tabelas ela some", async () => {
    const data = { groupId: club, type: "cinema", about: "Oi" };
    await expect(updateClub({ data })).rejects.toThrow("Só quem criou");
    session.userId = ana;
    await updateClub({ data });
    expect(db.t["club_profiles"]).toMatchObject([{ type: "cinema", about: "Oi" }]);
    delete db.t["club_profiles"];
    expect(await clubDetail({ data: { groupId: club } })).toBeNull();
  });
});
