import { describe, expect, it } from "vitest";
import { CATEGORY_ICON } from "@/components/app/Medals";
import { SHELF_GENRES } from "@/lib/genres";
import {
  boardsOf,
  CATEGORIES,
  championMedal,
  COLLECTIVE,
  collectiveOf,
  collectiveTarget,
  endOf,
  eventMedal,
  EVENTS,
  fandomBoard,
  measure,
  medalKey,
  monthsOf,
  nextEvent,
  occurrences,
  openEvents,
  periodName,
  podium,
  seasonOf,
  shiftPeriod,
  type Facts,
} from "@/lib/rankings";

const none: Facts = { log: [], before: [], posts: [], tiers: [], lists: [], votes: [], arcade: [] };
const by = (...ids: string[]) => ids.map((user_id) => ({ user_id }));
const saw = (user_id: string, title_id: string, genres: string[], day = "2026-12-05") => ({
  user_id,
  title_id,
  month: "2026-12-01",
  day,
  titles: { kind: "filme" as const, genres },
});
const post = (user_id: string, likes: string[], comments: string[] = [], spoiler = false) => ({
  user_id,
  id: `${user_id}${likes.length}`,
  body: "x".repeat(300),
  is_review: true,
  spoiler,
  title_id: "t",
  titles: { name: "Título" },
  post_likes: by(...likes),
  comments: by(...comments),
});

describe("períodos", () => {
  it("temporadas têm três meses e viram o ano", () => {
    expect(seasonOf("2026-12-01")).toBe("2026-T4");
    expect(monthsOf("2026-T4")).toEqual(["2026-10-01", "2026-11-01", "2026-12-01"]);
    expect([endOf("2026-T4"), endOf("2026-12-01")]).toEqual(["2027-01-01", "2027-01-01"]);
    expect([shiftPeriod("2026-T4", 1), shiftPeriod("2027-T1", -1)]).toEqual(["2027-T1", "2026-T4"]);
    expect(periodName("2027-T1")).toBe("1ª temporada de 2027");
  });
});

describe("categorias", () => {
  it("curtida própria não conta e o spoiler não aparece", () => {
    const { resenha } = boardsOf({
      ...none,
      posts: [post("a", ["a", "b"]), post("b", ["a", "c"], [], true), post("c", ["c"])],
    });
    expect(resenha.map((e) => [e.id, e.n])).toEqual([
      ["b", 2],
      ["a", 1],
    ]);
    expect(resenha[0]!.ref).toMatchObject({ excerpt: null });
    expect((resenha[1]!.ref as { excerpt: string }).excerpt.length).toBeLessThan(165);
  });
  it("a mesma pessoa só ajuda até cinco vezes", () => {
    const posts = Array.from({ length: 9 }, () => post("a", ["b"]));
    expect(boardsOf({ ...none, posts }).comunidade).toMatchObject([{ id: "a", n: 5 }]);
  });
  it("gênero novo é o que não apareceu nos meses anteriores", () => {
    const { generos } = boardsOf({
      ...none,
      before: [saw("a", "x", ["Drama"])],
      log: [
        saw("a", "y", ["Drama", "Terror"]),
        saw("a", "z", ["Terror"]),
        saw("b", "y", ["Drama"]),
      ],
    });
    expect(generos.map((e) => [e.id, e.n])).toEqual([
      ["a", 1],
      ["b", 1],
    ]);
  });
  it("voto só vale em lista pública de outra pessoa e com títulos suficientes", () => {
    const vote = (user_id: string, count = 3, is_public = true) => ({
      user_id,
      lists: { id: "l", user_id: "a", name: "L", is_public, list_items: [{ count }] },
    });
    const n = (votes: Facts["votes"]) => boardsOf({ ...none, votes }).lista[0]?.n;
    expect(n([vote("a"), vote("b"), vote("c")])).toBe(2);
    expect([n([vote("b", 2)]), n([vote("b", 3, false)])]).toEqual([undefined, undefined]);
  });
  it("nos quizzes vale a melhor rodada da semana em cada jogo", () => {
    const round = (score: number, day: string, game: "quiz" | "emoji" = "quiz") => ({
      user_id: "a",
      game: game as Facts["arcade"][number]["game"],
      score,
      finished_at: `${day}T15:00:00Z`,
    });
    const arcade = [round(50, "2026-12-07"), round(80, "2026-12-08"), round(30, "2026-12-15")];
    expect(boardsOf({ ...none, arcade }).quiz[0]!.n).toBe(110);
  });
  it("participar de tudo vale mais que só ver muitos filmes", () => {
    const { total, filme } = boardsOf({
      ...none,
      log: [
        ...Array.from({ length: 8 }, (_, i) => saw("maratona", `m${i}`, [])),
        saw("variado", "v", ["Drama"]),
      ],
      posts: [post("variado", ["maratona"])],
    });
    expect([filme[0]!.id, total[0]!.id]).toEqual(["maratona", "variado"]);
  });
  it("pódio: sozinho só ganha quem foi escolhido pelos outros", () => {
    const won = podium(boardsOf({ ...none, posts: [post("a", ["b"])], log: [saw("a", "y", [])] }));
    expect(won.map((w) => w.category).sort()).toEqual(["comunidade", "resenha"]);
  });
});

describe("fandoms, desafios e eventos", () => {
  it("cada fã soma até 20 pontos", () => {
    const posts = Array.from({ length: 10 }, () => ({ ...post("a", []), title_id: "t" }));
    const fans = [
      { user_id: "a", fandoms: ["t", "t"] },
      { user_id: "b", fandoms: ["u"] },
    ];
    expect(fandomBoard(fans, { log: [], posts })[0]).toEqual({
      id: "t",
      fans: 1,
      points: 20,
      place: 1,
    });
  });
  it("em três meses todos os desafios coletivos aparecem uma vez", () => {
    const ids = ["2026-12-01", "2027-01-01", "2027-02-01"].flatMap((m) =>
      collectiveOf(m).map((c) => c.id),
    );
    expect(new Set(ids).size).toBe(COLLECTIVE.length);
    expect(collectiveTarget(COLLECTIVE[0]!, 0)).toBe(5);
    expect(collectiveTarget(COLLECTIVE[0]!, 21)).toBe(45);
  });
  it("mede só os gêneros pedidos", () => {
    const f = { ...none, log: [saw("a", "x", ["Terror"]), saw("a", "y", ["Drama"])] };
    expect(measure("titulos", f, ["Terror"]).get("a")).toBe(1);
    expect(measure("generos", f).get("a")).toBe(2);
  });
  it("eventos usam gêneros que existem, têm símbolo e datas certas", () => {
    const genres = [...EVENTS.flatMap((e) => e.tasks), ...COLLECTIVE].flatMap((t) => [
      ...(t.genres ?? []),
    ]);
    expect(genres.filter((g) => !SHELF_GENRES.includes(g))).toEqual([]);
    for (const event of EVENTS)
      expect(
        CATEGORY_ICON[eventMedal({ event: event.id, year: 2027 })!.special!.icon],
      ).toBeTruthy();
    for (const c of CATEGORIES) expect(CATEGORY_ICON[c.id]).toBeTruthy();
    const open = (d: string) => openEvents(d).map((o) => `${o.event.id} ${o.year}`);
    expect(open("2026-12-31")).toEqual(["critica 2026", "retrospectiva 2026"]);
    expect(open("2027-01-01")).toEqual(["critica 2026", "retrospectiva 2026", "verao 2027"]);
    expect(nextEvent("2026-12-31").start).toBe("2027-01-01");
    expect(occurrences(2026).at(-1)!.end).toBe("2027-01-01");
  });
  it("medalhas especiais têm nome, prazo e chave próprios", () => {
    const base = { period: "2026-12-01", place: 1, n: 3, what: "3 votos" };
    const vote = championMedal({ ...base, category: "lista" });
    const film = championMedal({ ...base, category: "filme" });
    const joint = championMedal({ ...base, category: "desafio:sessao" });
    expect(vote.special!.name).toBe("Lista mais votada · Lorebox");
    expect(joint.special!.name).toBe("Desafio coletivo · Sessão lotada");
    const plain = { kind: "filme", genre: null, place: 1, n: 3 } as const;
    expect(medalKey("2026-12-01", plain)).toBe("2026-12-01|filme|");
    const keys = [vote, film, joint, plain].map((m) => medalKey("2026-12-01", m));
    expect(new Set(keys).size).toBe(4);
  });
});
