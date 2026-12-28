import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useClerk } from "@/components/app/Locadora";
import type { Title } from "@/lib/db";

const title = (id: string, genres: string[]): Title => ({
  id,
  name: id,
  kind: "filme",
  year: 2000,
  genres,
  synopsis: "",
  info: "",
  hue: 0,
});
const pool = [
  title("a1", ["Ação"]),
  title("a2", ["Ação", "Drama"]),
  title("a3", ["Ação"]),
  title("d1", ["Drama"]),
  title("r1", ["Romance"]),
];

describe("Dica do balconista", () => {
  it("só indica títulos do gênero escolhido, sem repetir a dica anterior", () => {
    const { result } = renderHook(() => useClerk(pool));
    expect(result.current.genres).toEqual(["Ação", "Drama", "Romance"]);
    expect(result.current.chosen).toBeUndefined();
    let before = "";
    for (let i = 0; i < 30; i++) {
      act(() => result.current.ask("Ação"));
      expect(result.current.tip!.genres).toContain("Ação");
      expect(result.current.tip!.id).not.toBe(before);
      before = result.current.tip!.id;
    }
    expect(result.current.chosen).toBe("Ação");
  });
  it("com Todos a dica é geral", () => {
    const { result } = renderHook(() => useClerk(pool));
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      act(() => result.current.ask(null));
      seen.add(result.current.tip!.id);
    }
    expect(seen.size).toBe(pool.length);
    expect(result.current.chosen).toBeNull();
  });
  it("gênero com um título só não oferece outra dica, e fechar limpa", () => {
    const { result } = renderHook(() => useClerk(pool));
    act(() => result.current.ask("Romance"));
    expect([result.current.tip!.id, result.current.hasMore]).toEqual(["r1", false]);
    act(() => result.current.dismiss());
    expect([result.current.tip, result.current.open]).toEqual([null, false]);
  });
});
