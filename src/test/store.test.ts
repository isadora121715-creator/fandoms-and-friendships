import { describe, expect, it } from "vitest";
import {
  because,
  DEFAULT_CLERK,
  pickTip,
  questionsFor,
  readClerk,
  recommend,
  type Answers,
} from "@/lib/clerk";
import type { LibEntry, Title } from "@/lib/db";
import { arrange, collectionOf, listProgress, NO_FILTERS, percent } from "@/lib/store-views";
import type { UserList } from "@/lib/lists.functions";

const title = (id: string, kind: string, genres: string[], info = "", year = 2000): Title => ({
  id,
  name: id,
  kind,
  year,
  genres,
  synopsis: "",
  info,
  hue: 0,
});
const PS5 = "Plataforma de referência: PS5";
const PC = "Plataforma de referência: PC";
const NET = "Onde assistir: Netflix";
const MAX = "Onde assistir: HBO Max / HBO";
const pool = [
  title("festa", "jogo", ["Festa", "Co-op"], PC, 1995),
  title("rpg", "jogo", ["RPG", "Aventura"], PS5, 2023),
  title("comedia", "filme", ["Comédia"], "", 1999),
  title("suspense", "filme", ["Suspense", "Drama"], "", 0),
  title("serie-net", "serie", ["Drama"], NET, 2016),
  title("serie-max", "serie", ["Comédia"], MAX, 2010),
];
const entry = (id: string, more: Partial<LibEntry>): LibEntry =>
  ({
    title_id: id,
    status: null,
    rating: null,
    favorite: false,
    platform: null,
    titles: pool.find((t) => t.id === id)!,
    ...more,
  }) as unknown as LibEntry;
const ids = (a: Answers, lib: LibEntry[] = []) => recommend(pool, a, lib).map((t) => t.title.id);

describe("perguntas do balconista", () => {
  const asked = (kind?: string) =>
    questionsFor(pool.filter((t) => !kind || t.kind === kind)).map((q) => q.id);
  it("faz as sete na locadora inteira", () => {
    expect(asked()).toEqual([
      "time",
      "mood",
      "company",
      "length",
      "platform",
      "services",
      "novelty",
    ]);
  });
  it("só pergunta o que muda a resposta em cada página", () => {
    expect(asked("filme")).toEqual(["mood", "company", "novelty"]);
    expect(asked("serie")).toEqual(["mood", "company", "services", "novelty"]);
    expect(asked("jogo")).toEqual(["time", "mood", "company", "length", "platform", "novelty"]);
  });
});

describe("escolha do balconista", () => {
  it("respeita tempo, clima, plataforma e streaming", () => {
    expect(ids({ time: "filme", mood: "divertido" })[0]).toBe("comedia");
    expect(ids({ time: "filme", mood: "emocionante" })[0]).toBe("suspense");
    expect(ids({ time: "noite", length: "longo", platform: "PS5" })[0]).toBe("rpg");
    expect(ids({ platform: "PS5" })).not.toContain("festa");
    expect(ids({ services: ["Netflix"] })).toContain("serie-net");
    expect(ids({ services: ["Netflix"] })).not.toContain("serie-max");
    expect(ids({ company: "junto", length: "curto" })[0]).toBe("festa");
  });
  it("a plataforma em que a pessoa joga também vale", () => {
    expect(ids({ platform: "PS5" }, [entry("festa", { platform: "PS5" })])).toContain("festa");
  });
  it("novo não repete o que já foi visto, favorito só traz o que a pessoa amou", () => {
    const lib = [
      entry("comedia", { status: "Assistido", rating: 5 }),
      entry("suspense", { status: "Assistido", rating: 2 }),
      entry("rpg", { status: "Quero jogar" }),
    ];
    const novo = ids({ novelty: "novo" }, lib);
    expect(novo).not.toContain("comedia");
    expect(novo).toContain("rpg");
    expect(ids({ novelty: "favorito" }, lib)).toEqual(["comedia"]);
    expect(recommend(pool, { novelty: "favorito" }, lib)[0]!.reasons[0]).toBe(
      "você deu 5 estrelas",
    );
    expect(ids({ novelty: "favorito" })).toEqual([]);
  });
  it("não repete dicas e avisa quando acabam", () => {
    const tips = recommend(pool, {}, []);
    const shown: string[] = [];
    for (let t = pickTip(tips, shown); t; t = pickTip(tips, shown)) shown.push(t.title.id);
    expect(new Set(shown).size).toBe(pool.length);
    expect(shown).toHaveLength(pool.length);
  });
  it("não chama de divertido o que só tem ação e aventura", () => {
    const film = title("kill-bill", "filme", ["Ação", "Aventura"]);
    const said = recommend([film], { mood: "divertido" }, [])[0]!.reasons.join();
    expect(said).not.toContain("divertido");
  });
  it("explica em uma frase", () => {
    expect(because([])).toBe("");
    expect(because(["a"])).toBe("Escolhi porque a.");
    expect(because(["a", "b", "c", "d"])).toBe("Escolhi porque a, b e c.");
  });
  it("um balconista guardado com defeito volta ao padrão", () => {
    expect(readClerk({ name: "Zé", skin: 99 })).toEqual(DEFAULT_CLERK);
    expect(readClerk({ ...DEFAULT_CLERK, name: "Zé" }).name).toBe("Zé");
  });
});

describe("modos da locadora", () => {
  const lib = [
    entry("rpg", { status: "Concluído", rating: 5, favorite: true }),
    entry("comedia", { status: "Quero assistir" }),
  ];
  const mine = new Map(lib.map((e) => [e.title_id, e]));
  const names = (f: Partial<typeof NO_FILTERS>) =>
    arrange(pool, mine, { ...NO_FILTERS, ...f }).map((t) => t.id);
  it("filtra e ordena", () => {
    expect(names({ status: "quero" })).toEqual(["comedia"]);
    expect(names({ status: "fora" })).toHaveLength(4);
    expect(names({ decade: 1990 })).toEqual(["comedia", "festa"]);
    expect(names({ sort: "nota" })[0]).toBe("rpg");
    expect(names({ sort: "novos" })[0]).toBe("rpg");
    expect(names({ sort: "antigos" })[0]).toBe("festa");
    for (const sort of ["novos", "antigos"] as const)
      expect(names({ sort }).at(-1)).toBe("suspense"); // no year
  });
  it("agrupa a coleção por status e mede as listas", () => {
    const all = new Set(pool.map((t) => t.id));
    const c = collectionOf(lib, all);
    expect(c.groups.map((g) => g.id)).toEqual(["quero", "concluido", "favorito"]);
    expect([c.done, c.total]).toEqual([1, 2]);
    const list = { id: "l", titles: [pool[0], pool[1]] } as unknown as UserList;
    expect(listProgress([list], lib, all)).toEqual([{ list, total: 2, done: 1 }]);
    expect(listProgress([list], lib, new Set(["comedia"]))).toEqual([]);
    expect([percent(1, 3), percent(0, 0)]).toEqual([33, 0]);
  });
});
