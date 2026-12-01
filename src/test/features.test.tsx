import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// ---- fakes for the network: Supabase, server functions, TVMaze --------------------------
const calls: { table: string; op: string; args: unknown[] }[] = [];
function chain(table: string, result: unknown = { data: [], error: null }) {
  const c: Record<string, unknown> = {};
  for (const op of ["select", "eq", "match", "order", "limit", "in", "not", "or", "neq"])
    c[op] = (...args: unknown[]) => (calls.push({ table, op, args }), c);
  for (const op of ["upsert", "update", "delete", "insert"])
    c[op] = (...args: unknown[]) => (calls.push({ table, op, args }), c);
  c["maybeSingle"] = () => Promise.resolve({ data: null, error: null });
  c["single"] = () => Promise.resolve({ data: null, error: null });
  c["then"] = (res: (v: unknown) => unknown) => Promise.resolve(result).then(res);
  return c;
}
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (t: string) => chain(t), auth: { getSession: async () => ({ data: {} }) } },
}));
vi.mock("@/lib/profile.functions", () => ({
  episodeStats: vi.fn(async () => []),
  uploadAvatar: vi.fn(async () => ({ url: "https://x/avatar.jpg" })),
  removeAvatar: vi.fn(async () => ({ ok: true })),
}));
vi.mock("@/lib/catalog.functions", () => ({
  filmCast: vi.fn(async () => [
    { actor: "Matthew McConaughey", character: "Joseph Cooper", image: null },
    { actor: "Anne Hathaway", character: "Amelia Brand", image: null },
  ]),
  titleShow: vi.fn(async () => ({ showId: 1 })),
  titleCover: vi.fn(async () => ({ url: null })),
}));
vi.mock("@/lib/lookup", () => ({
  findFilmCast: vi.fn(async () => [
    { actor: "Matthew McConaughey", character: "Joseph Cooper", image: null },
    { actor: "Anne Hathaway", character: "Amelia Brand", image: null },
  ]),
  findShow: vi.fn(async () => ({ id: 1 })),
}));
vi.mock("@/lib/tvmaze", () => ({
  useShowId: () => ({ data: 1, isLoading: false }),
  useEpisodes: () => ({
    data: [
      {
        id: 11,
        season: 1,
        number: 1,
        name: "Pilot",
        airdate: "2020-01-01",
        runtime: 50,
        image: null,
      },
      {
        id: 12,
        season: 1,
        number: 2,
        name: "Second",
        airdate: "2020-01-08",
        runtime: 50,
        image: null,
      },
    ],
    isLoading: false,
    isError: false,
  }),
  useCast: () => ({
    data: [
      {
        person: { id: 1, name: "Ator Um", image: null },
        character: { id: 2, name: "Heroína", image: { medium: "https://x/h.jpg" } },
      },
    ],
  }),
}));

import { SeriesEpisodes } from "@/components/app/Series";
import { FilmCast } from "@/components/app/FilmCast";

function wrap(ui: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  calls.length = 0;
  localStorage.clear();
});

describe("Episódios de série", () => {
  it("abre a avaliação do episódio com estrelas e melhor personagem, e salva", async () => {
    wrap(
      <SeriesEpisodes
        title={{ id: "dark", name: "Dark", year: 2017 }}
        userId="u1"
        progress={{ season: null, episode: null }}
        onProgress={() => {}}
        saving={false}
      />,
    );
    const open = await screen.findAllByText("Avaliar episódio");
    fireEvent.click(open[0]!);
    expect(await screen.findByText("Sua nota")).toBeInTheDocument();
    expect(screen.getByText("Melhor personagem do episódio")).toBeInTheDocument();
    fireEvent.click(screen.getAllByLabelText("4 estrelas")[0]!);
    await waitFor(() =>
      expect(calls.some((c) => c.table === "episode_ratings" && c.op === "upsert")).toBe(true),
    );
    fireEvent.click(screen.getByTitle("Heroína"));
    await waitFor(() =>
      expect(
        calls.filter((c) => c.table === "episode_ratings" && c.op === "upsert").length,
      ).toBeGreaterThan(1),
    );
  });
});

describe("Elenco do filme", () => {
  it("mostra o elenco e salva o destaque", async () => {
    wrap(
      <FilmCast
        title={{ id: "interestelar", name: "Interestelar", year: 2014 }}
        userId="u1"
        rating={0}
        onRate={() => {}}
      />,
    );
    const actor = await screen.findByText("Anne Hathaway");
    fireEvent.click(actor);
    await waitFor(() =>
      expect(calls.some((c) => c.table === "episode_ratings" && c.op === "upsert")).toBe(true),
    );
  });
});
