import { describe, expect, it } from "vitest";
import type { Title } from "@/lib/db";
import { MUSICAL_IDS, NEW_SEASONS, RELEASE_DATES, seasonBadge } from "@/lib/releases";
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
  it("põe lançamentos primeiro e os gêneros do mais cheio ao mais vazio", () => {
    const s = buildShelves([...terror, ...drama, title("novo", 2026, ["Drama"])]);
    expect(s.map((x) => x.name)).toEqual(["Lançamentos", "Drama", "Terror"]);
    expect(s[0]?.titles.map((t) => t.id)).toEqual(["novo"]);
    expect(s[1]?.titles).toHaveLength(20);
    expect(s[1]?.total).toBe(26);
  });
  it("lançamentos: só de 2026, com nova temporada de série antiga, do mais novo ao mais velho", () => {
    const serie = (id: string, year: number) => ({ ...title(id, year, ["Drama"]), kind: "serie" });
    const all = [
      ...drama,
      serie("bridgerton", 2020),
      serie("arrow", 2012),
      serie("nova", 2026),
      serie("adicionada", 2015),
      title("toy-story-5", 2026, ["Animação"]),
    ];
    const seasons = { ...NEW_SEASONS, adicionada: { season: 9, date: "2026-12-20" } };
    const ids = matchTitles(all, "", "Lançamentos", seasons).map((t) => t.id);
    expect(ids).toEqual(["adicionada", "toy-story-5", "bridgerton", "nova"]);
    expect(buildShelves(all, seasons)[0]?.titles.map((t) => t.id)).toEqual(ids);
    expect(seasonBadge(serie("bridgerton", 2020))).toBe("Nova temporada · T4");
    expect(seasonBadge(serie("nova", 2026))).toBe("Série nova");
    expect(seasonBadge(title("toy-story-5", 2026, []))).toBeNull();
    expect(buildShelves(drama).some((s) => s.name === "Lançamentos")).toBe(false);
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
