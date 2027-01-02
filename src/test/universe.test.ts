import { describe, expect, it, vi } from "vitest";
import type { LibEntry } from "@/lib/db";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import {
  activities,
  chosenMedals,
  dayOf,
  DEFAULT_STYLE,
  highlights,
  overview,
  readStyle,
  stats,
  styleSchema,
  type LogEntry,
} from "@/lib/universe";

const entry = (name: string, kind: string, more: Partial<LibEntry> = {}) =>
  ({
    id: name,
    user_id: "u",
    title_id: name,
    status: null,
    platform: null,
    season: null,
    episode: null,
    rating: null,
    favorite: false,
    updated_at: "2026-12-10T12:00:00Z",
    titles: { id: name, name, kind, year: 2000, genres: ["Ação"], hue: 0, synopsis: "", info: "" },
    ...more,
  }) as unknown as LibEntry;
const lib = [
  entry("Batman", "jogo", { status: "Concluído", rating: 5, updated_at: "2026-12-01T12:00:00Z" }),
  entry("Hades", "jogo", { status: "Concluído", updated_at: "2026-12-05T12:00:00Z" }),
  entry("Detroit", "jogo", { status: "Jogando", favorite: true }),
  entry("Percy", "serie", { status: "Quero assistir" }),
  entry("Pitch", "filme", { status: "Assistido", favorite: true, rating: 4 }),
];

describe("Meu universo", () => {
  it("volta ao padrão só no campo que não vale mais", () => {
    expect(readStyle(undefined)).toEqual(DEFAULT_STYLE);
    const s = readStyle({
      theme: "cinema",
      shelfTheme: "nao-existe",
      platforms: ["PC"],
      photo: "x",
    });
    expect([s.theme, s.shelfTheme, s.platforms]).toEqual(["cinema", null, ["PC"]]);
    expect(s).not.toHaveProperty("photo");
  });
  it("só aceita foto de personagem dos serviços usados na busca", () => {
    const save = (image: string) =>
      styleSchema.safeParse({
        ...DEFAULT_STYLE,
        characters: [{ id: "a", name: "A", image, from: "B" }],
      }).success;
    expect(save("https://static.tvmaze.com/a.jpg")).toBe(true);
    expect(save("https://exemplo.com/a.jpg")).toBe(false);
    expect(save("javascript:alert(1)")).toBe(false);
  });
  it("mostra o mais recente de cada coisa", () => {
    expect(overview(lib).map((o) => `${o.label}: ${o.entry.titles.name}`)).toEqual([
      "Jogando atualmente: Detroit",
      "Último jogo concluído: Hades",
      "Último filme assistido: Pitch",
    ]);
    expect(highlights(lib).map((l) => l.titles.name)).toEqual(["Pitch", "Detroit", "Batman"]);
  });
  it("junta episódios do mesmo dia e não repete o que o diário já conta", () => {
    const ep = (episode: number, day: string): LogEntry => ({
      title_id: "Percy",
      season: 2,
      episode,
      day,
      titles: { name: "Percy", kind: "serie" },
    });
    const list = activities([ep(1, "2026-12-20"), ep(2, "2026-12-20"), ep(3, "2026-12-21")], lib, [
      { id: "p", created_at: "2026-12-22T12:00:00Z", is_review: true, titles: lib[0]!.titles },
    ]);
    expect(list.slice(0, 3).map((a) => `${a.day} ${a.text} ${a.title!.name}`)).toEqual([
      "2026-12-22 Escreveu uma resenha de Batman",
      "2026-12-21 Assistiu T2 · E3 de Percy",
      "2026-12-20 Assistiu 2 episódios de Percy",
    ]);
    expect(list.filter((a) => a.title?.id === "Percy")).toHaveLength(2);
    expect(dayOf("2026-12-21T01:00:00Z")).toBe("2026-12-20");
  });
  it("conta a coleção sem somar a lista de desejos nos gêneros", () => {
    const s = stats(lib);
    expect(s.kinds.map((k) => [k.total, k.done])).toEqual([
      [1, 1],
      [1, 0],
      [3, 2],
      [0, 0],
    ]);
    expect([s.average, s.progress, s.wishes]).toEqual([4.5, 1, 1]);
    expect(s.genres).toEqual([{ name: "Ação", n: 4 }]);
  });
  it("respeita as medalhas escolhidas, inclusive nenhuma", () => {
    const months = [
      {
        month: "2026-11-01",
        medals: [
          { kind: "filme", genre: "Ação", place: 1, n: 3 },
          { kind: "serie", genre: null, place: 2, n: 9 },
        ],
      },
    ] as Parameters<typeof chosenMedals>[0];
    expect(chosenMedals(months, null).shown).toHaveLength(2);
    expect(chosenMedals(months, ["2026-11-01|serie|"]).shown.map((m) => m.medal.kind)).toEqual([
      "serie",
    ]);
    expect(chosenMedals(months, []).shown).toEqual([]);
  });
});
