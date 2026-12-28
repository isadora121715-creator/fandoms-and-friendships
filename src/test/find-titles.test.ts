import { afterEach, describe, expect, it, vi } from "vitest";
import { rankPages, searchTitlesOnWeb } from "@/lib/lookup";

const p = (title: string, description?: string, alias?: string) => ({ title, description, alias });
const names = (r: { name: string }[]) => r.map((x) => x.name);

describe("busca de títulos pelo nome", () => {
  it("acha The 100 e ignora livros, temporadas e outras séries", () => {
    const r = rankPages("the 100", [
      p("As 100 Maiores Personalidades da História", "livro de Michael H. Hart"),
      p("The 100 (livros)"),
      p("The 100 (3.ª temporada)"),
      p("The 100 (série de televisão)", "série de televisão dramática norte-americana"),
      p("The Walking Dead", "série de televisão norte-americana"),
    ]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ name: "The 100", kind: "serie" });
  });
  it("aceita apelido em português e título com outro nome", () => {
    const squid = p("Squid Game", "série de televisão sul-coreana de 2021", "Round 6");
    expect(names(rankPages("round 6", [p("Round Round", "canção"), squid]))).toEqual([
      "Squid Game",
    ]);
    expect(names(rankPages("wandinha", [p("Wednesday", "série de televisão")]))).toEqual([
      "Wednesday",
    ]);
  });
  it("acha The Flash ao digitar só Flash, e separa os que têm o mesmo nome", () => {
    const box = (title: string, t: string, description?: string) => ({
      title,
      description,
      templates: [t],
    });
    const r = rankPages("Flash", [
      box("The Flash (série de TV de 2014)", "Info/Televisão", "Flash (no Brasil)"),
      box("Flash Gordon (telessérie)", "Info/Televisão"),
      box("The Flash (filme)", "Info/Filme", "filme de 2023"),
      p("Flash (DC Comics)", "nome compartilhado por diversos super-heróis"),
      p("Memória flash"),
    ]);
    expect(r.map((x) => [x.name, x.kind])).toEqual([
      ["The Flash", "serie"],
      ["The Flash", "filme"],
      ["Flash Gordon", "serie"],
    ]);
    expect(r[0]!.description).toContain("2014");
  });
  it("não confunde empresas nem filmes baseados em jogos", () => {
    const pages = [
      p("Dark Souls", "série de videojogos"),
      p("Riot Forge", "editora de jogos digitais"),
      p("Resident Evil (filme)", "filme baseado no jogo de mesmo nome"),
    ];
    expect(rankPages("resident", pages)[0]!.kind).toBe("filme");
    expect(rankPages("riot", pages.slice(0, 2))).toEqual([]);
    expect(rankPages("dark souls", pages.slice(0, 1))).toEqual([]);
    expect(rankPages("resident", pages, "jogo")).toEqual([]);
  });
});

describe("falhas da fonte", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("avisa quando nenhuma busca responde, para tentar pelo servidor", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 429 }));
    await expect(searchTitlesOnWeb("the 100")).rejects.toThrow();
  });
});
