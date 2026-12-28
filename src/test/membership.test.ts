import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { capped, levelOf, MAX_LEVEL, membershipOf, xpFor, type Facts } from "@/lib/membership";

const nothing: Facts = {
  library: [],
  episodes: 0,
  lists: [],
  tierLists: [],
  posts: [],
  reviews: [],
  comments: [],
  medals: [],
};

describe("Carteirinha Lorebox", () => {
  it("2.450 XP é Colecionador nível 12, categoria Gold", () => {
    const l = levelOf(2450);
    expect([l.level, l.rank.title, l.rank.category]).toEqual([12, "Colecionador", "Gold"]);
    expect(l.missing).toBe(70);
  });
  it("cada título começa e termina no nível certo", () => {
    const at = (level: number) => levelOf(xpFor(level)).rank.title;
    const limits: [number, number, string][] = [
      [1, 5, "Visitante"],
      [6, 10, "Frequentador"],
      [11, 20, "Colecionador"],
      [21, 35, "Especialista"],
      [36, 50, "Mestre da locadora"],
      [51, 75, "Guardião do lore"],
      [76, 100, "Lenda da locadora"],
    ];
    for (const [first, last, title] of limits)
      expect([at(first), at(last)]).toEqual([title, title]);
  });
  it("sobe no XP exato e para no nível 100", () => {
    for (let n = 2; n <= MAX_LEVEL; n++) {
      expect(levelOf(xpFor(n)).level).toBe(n);
      expect(levelOf(xpFor(n) - 1).level).toBe(n - 1);
    }
    expect(levelOf(9_999_999)).toMatchObject({ level: 100, missing: null, progress: 1 });
    expect(levelOf(0)).toMatchObject({ level: 1, progress: 0, missing: 100 });
  });
  it("limita quantas atividades contam por dia, no horário do Brasil", () => {
    expect(capped(Array(8).fill("2026-12-10T12:00:00Z"), 3)).toBe(3);
    expect(
      capped(["2026-12-10T12:00:00Z", "2026-12-11T02:00:00Z", "2026-12-11T12:00:00Z"], 1),
    ).toBe(2);
  });
  it("soma atividades e desafios, e ignora o que está só na lista de desejos", () => {
    expect(membershipOf(nothing).xp).toBe(0);
    const m = membershipOf({
      ...nothing,
      library: [
        { status: "Assistido", rating: 5, kind: "filme", genres: ["Ação", "Drama"] },
        { status: "Quero jogar", rating: null, kind: "jogo", genres: ["RPG"] },
      ],
      medals: [{ place: 1 }],
    });
    // film 30 + 2 genres 80 + rating 5 + medal 100 + challenges 50 (first title) and 200 (podium)
    expect(m.xp).toBe(465);
    expect(m.challenges.filter((c) => c.n >= c.target).map((c) => c.name)).toEqual([
      "Primeira locação",
      "No pódio",
    ]);
  });
});
