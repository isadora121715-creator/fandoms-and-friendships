import { describe, expect, it } from "vitest";
import type { LibEntry } from "@/lib/db";
import { loreOf } from "@/lib/lore";

const entry = (id: string, rating: number | null = null, kind = "filme", genres = ["Drama"]) =>
  ({
    title_id: id,
    rating,
    titles: { id, name: id, kind, genres, year: 2000, hue: 0 },
  }) as unknown as LibEntry;
const who = (lib: LibEntry[], genres: string[] = []) => ({ lib, genres });

describe("Nosso Lore", () => {
  const mine = [entry("a", 5), entry("b", 4), entry("c", 2), entry("g", 3, "jogo", ["RPG"])];
  it("bibliotecas iguais dão 100% e nada em comum dá 0%", () => {
    expect(loreOf(who(mine), who(mine)).score).toBe(100);
    const far = ["x", "y", "z"].map((id) => entry(id, 5, "jogo", ["Corrida"]));
    expect(loreOf(who(mine), who(far)).score).toBe(0);
  });
  it("vale o mesmo dos dois lados", () => {
    const theirs = [entry("a", 1), entry("b", 4), entry("z", 5), entry("w", 5, "serie", ["RPG"])];
    const [x, y] = [loreOf(who(mine), who(theirs)), loreOf(who(theirs), who(mine))];
    expect(x.score).toBe(y.score);
    expect(x.score).toBeGreaterThan(0);
    expect(x.score).toBeLessThan(100);
  });
  it("discordar nas notas baixa a compatibilidade", () => {
    const twist = mine.map((e) => ({ ...e, rating: 6 - Number(e.rating) }));
    expect(loreOf(who(mine), who(twist)).score!).toBeLessThan(100);
  });
  it("não inventa porcentagem com poucos títulos", () => {
    const l = loreOf(who(mine), who([entry("a", 1)]));
    expect(l.score).toBeNull();
    expect(l.common.filme.map((t) => t.id)).toEqual(["a"]);
    expect(loreOf(who([]), who([])).score).toBeNull();
  });
  it("separa por tipo e lista só opiniões bem diferentes, da maior para a menor", () => {
    const l = loreOf(
      who(mine),
      who([entry("a", 3), entry("b", 3), entry("c", 5), entry("g", 0, "jogo", ["RPG"])]),
    );
    expect([l.common.filme.length, l.common.jogo.length, l.common.serie.length]).toEqual([3, 1, 0]);
    expect(l.rated).toBe(3); // 0 means it was never rated
    expect(l.different.map((o) => [o.title.id, o.mine, o.theirs])).toEqual([
      ["c", 2, 5],
      ["a", 5, 3],
    ]);
  });
  it("gênero conta quando foi escolhido no perfil ou tem dois títulos", () => {
    const l = loreOf(who(mine, ["Terror"]), who([entry("x"), entry("y")], ["Terror", "RPG"]));
    expect(l.genres).toEqual(["Drama", "Terror"]);
  });
});
