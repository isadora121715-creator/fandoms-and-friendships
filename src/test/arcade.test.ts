import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import {
  duelState,
  FANDOMS,
  GAME_IDS,
  openTiles,
  pointsOf,
  QUESTIONS,
  rank,
  themesOf,
  validPick,
  viewRound,
  weekStart,
  type Question,
  type RoundRow,
} from "@/lib/arcade";
import { buildRound, type CatalogTitle } from "@/lib/arcade-build";
import { CHARACTERS, QUIZ, SYNOPSES, YEARS } from "@/lib/arcade-data";
import { SEED_TITLES } from "@/lib/catalog-data";
import { TITLE_IMAGES } from "@/lib/catalog-images";
import { MUSICALS } from "@/lib/musicals-data";
import { RELEASES } from "@/lib/releases-data";

const seeds = [...SEED_TITLES, ...MUSICALS, ...RELEASES] as unknown as CatalogTitle[];
const catalog = [...new Map(seeds.map((t) => [t.id, t])).values()];
const byId = new Map(catalog.map((t) => [t.id, t]));
/** Titles created by the first migration or by members: in the live catalog, not in the seeds. */
const LIVE_ONLY = new Set([
  "elden-ring",
  "hades",
  "baldurs-gate-3",
  "hollow-knight",
  "stardew",
  "arcane",
  "dark",
  "severance",
  "the-last-of-us",
  "the-bear",
  "detroit-become-human",
  "until-dawn",
  "marvel-s-spider-man",
  "glee",
  "the-flash",
  "gossip-girl",
  "teen-wolf",
  "arrow",
  "spirited",
  "wicked",
  "batman-arkham-knight",
  "pretty-little-liars",
  "interestelar",
  "matrix",
  "the-vampire-diaries",
]);
const words = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

describe("Conteúdo do Arcade", () => {
  it("só fala de títulos do catálogo", () => {
    const ids = [
      ...Object.keys(SYNOPSES),
      ...Object.keys(YEARS),
      ...CHARACTERS.map((c) => c.title),
    ];
    expect(ids.filter((id) => !byId.has(id) && !LIVE_ONLY.has(id))).toEqual([]);
  });
  it("as sinopses não entregam o nome", () => {
    const given = Object.entries(SYNOPSES).filter(([id, s]) => {
      const name = byId.get(id)?.name;
      return name && words(s).includes(words(name.split(/[:(]/)[0]!.trim()));
    });
    expect(given.map(([id]) => id)).toEqual([]);
  });
  it("as pistas não dizem o nome do personagem", () => {
    const given = CHARACTERS.filter((c) => {
      const names = words(c.name)
        .split(/[^a-z]+/)
        .filter((w) => w.length > 3);
      return names.some((n) => new RegExp(`\\b${n}\\b`).test(words(c.clues.slice(0, 2).join(" "))));
    });
    expect(given.map((c) => c.name)).toEqual([]);
    expect(new Set(CHARACTERS.map((c) => c.name)).size).toBe(CHARACTERS.length);
  });
  it("cada pergunta tem quatro respostas diferentes e não se repete", () => {
    const all = Object.values(QUIZ).flat();
    expect(all.filter((q) => new Set(q.slice(1)).size !== 4)).toEqual([]);
    expect(new Set(all.map((q) => q[0])).size).toBe(all.length);
    expect(FANDOMS.map((f) => f.id).sort()).toEqual(Object.keys(QUIZ).sort());
  });
});

const row = (
  game: RoundRow["game"],
  questions: Question[],
  more: Partial<RoundRow> = {},
): RoundRow => ({
  id: "r",
  user_id: "eu",
  game,
  theme: "tudo",
  questions,
  results: [],
  step: 0,
  hints: 0,
  score: 0,
  finished_at: null,
  ...more,
});

describe("Montagem das rodadas", () => {
  it("todo jogo e categoria tem uma rodada completa e válida", () => {
    for (const game of GAME_IDS)
      for (const { id: theme } of themesOf(game))
        for (let i = 0; i < 20; i++) {
          const qs = buildRound(game, theme, catalog);
          expect(qs, `${game} ${theme}`).toHaveLength(QUESTIONS);
          expect(new Set(qs.map((q) => q.key)).size).toBe(QUESTIONS);
          for (const q of qs) {
            expect(new Set(q.options).size, `${game} ${q.key}`).toBe(game === "tempo" ? 5 : 4);
            expect(validPick(q, q.answer)).toBe(true);
            expect(pointsOf(q, q.answer, 0)).toBe(200);
            if (game === "poster") {
              expect(TITLE_IMAGES[q.cover!]).toBeTruthy();
              expect(q.options[q.answer[0]!]).toBe(byId.get(q.key)!.name);
            }
            if (q.years) {
              const inOrder = q.answer.map((a) => q.years![a]!);
              expect(inOrder).toEqual([...new Set(inOrder)].sort((a, b) => a - b));
            }
          }
        }
  });
  it("evita o que a pessoa acabou de ver", () => {
    const first = buildRound("duelo", "marvel", []).map((q) => q.key);
    const second = buildRound("duelo", "marvel", [], first).map((q) => q.key);
    expect(second.filter((k) => first.includes(k))).toEqual([]);
  });
});

describe("Rodada", () => {
  it("não manda a resposta nem as pistas fechadas para o navegador", () => {
    const qs = buildRound("personagem", "filme", catalog);
    const v = viewRound(row("personagem", qs));
    expect(v.question!.clues).toEqual([qs[0]!.clues[0]]);
    expect(v.question!.hintsLeft).toBe(2);
    expect(v.answered).toEqual([]);
    const sent = JSON.stringify(v);
    expect(sent).not.toContain('"answer"');
    expect(sent).not.toContain('"title"');
    expect(sent).not.toContain(qs[0]!.clues[2]!);
    expect(sent).not.toContain(qs[1]!.clues[0]!);
    const later = viewRound(
      row("personagem", qs, { step: 1, results: [{ pick: qs[0]!.answer, points: 200 }], hints: 1 }),
    );
    expect(later.answered).toHaveLength(1);
    expect(later.question!.clues).toHaveLength(2);
    expect(later.question!.worth).toBe(150);
  });
  it("desconta as pistas e reparte a linha do tempo", () => {
    const [q] = buildRound("poster", "tudo", catalog) as [Question];
    expect(pointsOf(q, q.answer, 3)).toBe(50);
    expect(pointsOf(q, [(q.answer[0]! + 1) % 4], 0)).toBe(0);
    const [t] = buildRound("tempo", "filme", catalog) as [Question];
    const [a, b, ...rest] = t.answer as [number, number, ...number[]];
    expect(pointsOf(t, [b, a, ...rest], 0)).toBe(120);
    expect(validPick(t, [0, 0, 1, 2, 3])).toBe(false);
    expect(validPick(t, [0])).toBe(false);
  });
  it("cada pista abre mais quadros do mesmo pôster", () => {
    const few = openTiles("shrek", 0);
    const more = openTiles("shrek", 3);
    expect([few.size, more.size]).toEqual([4, 16]);
    expect([...few].every((t) => more.has(t))).toBe(true);
    expect([...openTiles("matrix", 0)]).not.toEqual([...few]);
  });
});

describe("Ranking e desafios", () => {
  const p = (id: string) => ({
    id,
    username: id,
    display_name: id,
    avatar_hue: 0,
    avatar_url: null,
  });
  it("soma a melhor rodada de cada jogo", () => {
    const list = rank(
      [
        { user_id: "a", game: "quiz", score: 400 },
        { user_id: "a", game: "quiz", score: 600 },
        { user_id: "b", game: "quiz", score: 500 },
        { user_id: "b", game: "tempo", score: 200 },
        { user_id: "sumiu", game: "quiz", score: 900 },
      ],
      new Map([p("a"), p("b")].map((x) => [x.id, x])),
    );
    expect(list.map((r) => [r.person.id, r.points, r.games])).toEqual([
      ["b", 700, 2],
      ["a", 600, 1],
    ]);
  });
  it("a semana começa na segunda-feira de Brasília", () => {
    expect(weekStart(new Date("2026-12-31T15:00:00Z"))).toBe("2026-12-28T03:00:00.000Z");
    expect(weekStart(new Date("2026-12-28T02:00:00Z"))).toBe("2026-12-21T03:00:00.000Z");
    expect(weekStart(new Date("2026-12-28T03:00:00Z"))).toBe("2026-12-28T03:00:00.000Z");
  });
  it("mostra de quem é a vez", () => {
    const d = { declined: false, opponentDone: false };
    expect(duelState({ ...d, mine: true })).toBe("esperando");
    expect(duelState({ ...d, mine: false })).toBe("sua-vez");
    expect(duelState({ ...d, mine: true, declined: true })).toBe("recusado");
    expect(duelState({ ...d, mine: true, opponentDone: true })).toBe("fim");
  });
});
