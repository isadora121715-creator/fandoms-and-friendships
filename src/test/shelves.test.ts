import { describe, expect, it } from "vitest";
import type { Title } from "@/lib/db";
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
    const s = buildShelves([...terror, ...drama]);
    expect(s.map((x) => x.name)).toEqual(["Lançamentos", "Drama", "Terror"]);
    expect(s[0]?.titles[0]?.year).toBe(2014);
    expect(s[0]?.titles.every((t) => t.year > 0)).toBe(true);
    expect(s[1]?.titles).toHaveLength(20);
    expect(s[1]?.total).toBe(25);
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
