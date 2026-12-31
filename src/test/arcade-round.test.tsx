import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { pointsOf, viewRound, type Question, type RoundRow } from "@/lib/arcade";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
  useNavigate: () => vi.fn(),
}));

const server = vi.hoisted(() => ({ row: null as unknown }));
const r = () => server.row as RoundRow;
vi.mock("@/lib/arcade.functions", () => ({
  arcadeHome: vi.fn(),
  acceptDuel: vi.fn(),
  declineDuel: vi.fn(),
  startRound: vi.fn(),
  challenge: vi.fn(),
  rivals: async () => [],
  roundPage: async () => ({ round: viewRound(r()), duels: [] }),
  takeHint: async () => {
    server.row = { ...r(), hints: r().hints + 1 };
    return viewRound(r());
  },
  answerRound: async ({ data }: { data: { pick: number[] } }) => {
    const points = pointsOf(r().questions[r().step]!, data.pick, r().hints);
    const step = r().step + 1;
    server.row = {
      ...r(),
      step,
      hints: 0,
      score: r().score + points,
      results: [...r().results, { pick: data.pick, points }],
      finished_at: step === r().questions.length ? "agora" : null,
    };
    return viewRound(r());
  },
}));

import { ArcadeRound } from "@/components/app/ArcadeRound";

const base = { kind: null, text: null, cover: null, clues: [], open: 0, title: null, years: null };
function open(game: RoundRow["game"], questions: Question[]) {
  server.row = {
    id: "r",
    user_id: "eu",
    game,
    theme: "filme",
    questions,
    results: [],
    step: 0,
    hints: 0,
    score: 0,
    finished_at: null,
  } satisfies RoundRow;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ArcadeRound id="r" />
    </QueryClientProvider>,
  );
}

describe("Rodada do Arcade na tela", () => {
  beforeEach(() => {
    server.row = null;
  });
  it("pista, acerto, erro e resultado", async () => {
    const q = (key: string): Question => ({
      ...base,
      key,
      clues: [`${key} difícil`, `${key} fácil`],
      open: 1,
      options: ["Shrek", "Dory", "Elsa", "Neo"],
      answer: [0],
    });
    open("personagem", [q("um"), q("dois")]);
    await screen.findByText("um difícil");
    expect(screen.queryByText("um fácil")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Mais uma pista/ }));
    await screen.findByText("um fácil");
    expect(screen.queryByRole("button", { name: /Mais uma pista/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Shrek" }));
    await screen.findByText("Acertou!");
    expect(screen.getByText("+150 pontos")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));
    await screen.findByText("dois difícil");
    fireEvent.click(screen.getByRole("button", { name: "Neo" }));
    await screen.findByText("Não foi desta vez");
    fireEvent.click(screen.getByRole("button", { name: "Ver resultado" }));
    await screen.findByText("Você acertou 1 de 2.");
    expect(screen.getByRole("button", { name: "Desafiar um amigo" })).toBeTruthy();
  });
  it("linha do tempo: muda a ordem e confere", async () => {
    open("tempo", [
      { ...base, key: "t", options: ["B", "A", "C"], answer: [1, 0, 2], years: [2000, 1990, 2010] },
    ]);
    fireEvent.click(await screen.findByRole("button", { name: "Subir A" }));
    expect(screen.queryByText("1990")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar ordem" }));
    await waitFor(() => screen.getByText("Ordem perfeita!"));
    expect(screen.getByText("1990")).toBeTruthy();
  });
});
