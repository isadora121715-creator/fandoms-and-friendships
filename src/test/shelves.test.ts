import { describe, expect, it } from "vitest";
import type { Title } from "@/lib/db";
import {
  MUSICAL_IDS,
  NEW_SEASONS,
  notOutYet,
  OUT_SHELF,
  RELEASE_DATES,
  releaseBadge,
  releasesOf,
  SOON_SHELF,
  todayIso,
  UNDATED,
  UNDATED_SHELF,
} from "@/lib/releases";
import { UPCOMING } from "@/lib/upcoming-data";
import { MUSICALS } from "@/lib/musicals-data";
import { RELEASES } from "@/lib/releases-data";
import { SHELF_GENRES } from "@/lib/genres";
import { TITLE_IMAGES } from "@/lib/catalog-images";
import { buildShelves, matchTitles } from "@/lib/shelves";

const title = (id: string, year: number, genres: string[]): Title => ({
  id,
  name: id,
  kind: "filme",
  year,
  genres,
  synopsis: "",
  info: "",
  hue: 0,
});
const drama = Array.from({ length: 25 }, (_, i) => title(`d${i}`, 1990 + i, ["Drama"]));
const terror = Array.from({ length: 5 }, (_, i) => title(`t${i}`, 0, ["Terror"]));

describe("Prateleiras da locadora", () => {
  const on = (t: Title) => ({ ...t, released_on: "2026-02-01" }) as Title;
  const serie = (id: string, year: number) => ({ ...title(id, year, ["Drama"]), kind: "serie" });
  it("põe lançamentos primeiro e os gêneros do mais cheio ao mais vazio", () => {
    const s = buildShelves([...terror, ...drama, on(title("novo", 2026, ["Drama"]))]);
    expect(s.map((x) => x.name)).toEqual([OUT_SHELF, "Drama", "Terror"]);
    expect(s[0]?.titles.map((t) => t.id)).toEqual(["novo"]);
    expect(s[1]?.titles).toHaveLength(20);
    expect(s[1]?.total).toBe(26);
  });
  it("separa o que já saiu, o que vem e o que não tem data, no dia em que a pessoa abre", () => {
    const all = [
      ...drama,
      serie("bridgerton", 2020),
      serie("arrow", 2012),
      serie("adicionada", 2015),
      title("toy-story-5", 2026, ["Animação"]),
      title("shrek-5", 2027, ["Animação"]),
      title("the-witcher-iv", 2028, ["RPG"]),
      title("so-o-ano", 2026, ["Drama"]),
    ];
    const seasons = { ...NEW_SEASONS, adicionada: { season: 9, date: "2026-12-20" } };
    const ids = (shelf: Parameters<typeof releasesOf>[1], day: string) =>
      releasesOf(all, shelf, seasons, day).map((t) => t.id);
    expect(ids(OUT_SHELF, "2026-12-31")).toEqual(["adicionada", "toy-story-5", "bridgerton"]);
    expect(ids(SOON_SHELF, "2026-12-31")).toEqual(["bridgerton", "shrek-5"]);
    expect(ids(UNDATED_SHELF, "2026-12-31")).toEqual(["so-o-ano", "the-witcher-iv"]);
    // Um dia depois da estreia, o título muda sozinho de prateleira.
    expect(ids(SOON_SHELF, "2027-07-01")).toEqual([]);
    expect(ids(OUT_SHELF, "2027-07-01").slice(0, 2)).toEqual(["shrek-5", "bridgerton"]);
    expect(ids(OUT_SHELF, "2027-07-01")).toContain("so-o-ano");
    expect(ids(UNDATED_SHELF, "2027-07-01")).toEqual(["the-witcher-iv"]);
    const badge = (t: Title, shelf: Parameters<typeof releasesOf>[1]) =>
      releaseBadge(t, shelf, seasons, "2026-12-31");
    expect(badge(serie("bridgerton", 2020), OUT_SHELF)).toBe("Nova temporada · T4");
    expect(badge(serie("bridgerton", 2020), SOON_SHELF)).toBe("T5 · 13 mai 2027");
    expect(badge(title("shrek-5", 2027, []), SOON_SHELF)).toBe("30 jun 2027");
    expect(badge(title("the-witcher-iv", 2028, []), UNDATED_SHELF)).toBe("Previsto para 2028");
    expect(badge(title("toy-story-5", 2026, []), OUT_SHELF)).toBeNull();
    expect(notOutYet(title("shrek-5", 2027, []), "2026-12-31")).toBe(true);
    expect(notOutYet(serie("bridgerton", 2020), "2026-12-31")).toBe(false);
    expect(buildShelves(drama).some((s) => s.name === OUT_SHELF)).toBe(false);
  });
  it("os próximos têm data ou estão na lista dos sem data, com sinopse e gênero conhecido", () => {
    for (const t of UPCOMING) {
      const date = RELEASE_DATES[t.id];
      expect(!!date !== UNDATED.has(t.id), t.id).toBe(true);
      if (date) {
        expect(date, t.id).toMatch(/^20(2[7-9])-\d\d-\d\d$/);
        expect(t.year, t.id).toBe(Number(date.slice(0, 4)));
      }
      expect(t.synopsis.length, t.id).toBeGreaterThan(40);
      expect(t.genres.length, t.id).toBeGreaterThan(0);
      expect(
        t.genres.filter((g) => !SHELF_GENRES.includes(g)),
        t.id,
      ).toEqual([]);
    }
    const ids = [...UPCOMING, ...RELEASES, ...MUSICALS].map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(todayIso()).toMatch(/^\d{4}-\d\d-\d\d$/);
  });
  it("os lançamentos têm capa, data, gênero conhecido e nome único", () => {
    for (const t of RELEASES) {
      expect(TITLE_IMAGES[t.id], t.id).toMatch(/^https:/);
      expect(RELEASE_DATES[t.id], t.id).toMatch(/^2026-/);
      expect(t.genres.length, t.id).toBeGreaterThan(0);
      expect(
        t.genres.filter((g) => !SHELF_GENRES.includes(g)),
        t.id,
      ).toEqual([]);
    }
    expect(new Set(RELEASES.map((t) => t.id)).size).toBe(RELEASES.length);
  });
  it("Musical tem prateleira em Filmes e em Séries, com capa e gênero conhecido", () => {
    for (const kind of ["filme", "serie"]) {
      const all = MUSICALS.filter((t) => t.kind === kind).map((t) => ({ ...t, hue: 0 }));
      expect(buildShelves(all).some((s) => s.genre === "Musical")).toBe(true);
    }
    for (const t of MUSICALS) {
      expect(TITLE_IMAGES[t.id], t.id).toMatch(/^https:/);
      expect(
        t.genres.filter((g) => !SHELF_GENRES.includes(g)),
        t.id,
      ).toEqual([]);
      expect(t.genres[0]).toBe("Musical");
      expect(t.synopsis.length, t.id).toBeGreaterThan(40);
    }
    expect(MUSICALS.map((t) => t.id)).toEqual(MUSICAL_IDS);
    const ids = [...MUSICALS, ...RELEASES].map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("mostra tudo numa prateleira só quando há poucos títulos", () => {
    const s = buildShelves([title("a", 2000, ["Drama"]), title("b", 0, [])]);
    expect(s).toHaveLength(1);
    expect(s[0]?.titles).toHaveLength(2);
    expect(buildShelves([])).toEqual([]);
  });
  it("guarda em Outros o que ficou sem prateleira de gênero", () => {
    const s = buildShelves([...drama, title("raro", 0, ["Faroeste"]), title("sem", 0, [])]);
    expect(s.at(-1)?.name).toBe("Outros");
    expect(s.at(-1)?.titles.map((t) => t.id)).toEqual(["raro", "sem"]);
  });
  it("pesquisa por nome ou gênero dentro da prateleira aberta", () => {
    const all = [...drama, ...terror];
    expect(matchTitles(all, "TERROR", null)).toHaveLength(5);
    expect(matchTitles(all, "t1", null).map((t) => t.id)).toEqual(["t1"]);
    expect(matchTitles(all, "t1", "Drama")).toEqual([]);
    expect(matchTitles(all, "", "Drama")).toHaveLength(25);
  });
});
