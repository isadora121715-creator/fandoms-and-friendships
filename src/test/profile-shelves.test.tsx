import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { LibEntry } from "@/lib/db";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, title }: { children: ReactNode; title?: string }) => (
    <a href="/" title={title}>
      {children}
    </a>
  ),
  useNavigate: () => () => {},
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/components/app/bits", () => ({
  Avatar: () => null,
  CoverArt: () => null,
  CoverImage: () => null,
}));

import { entryNote, FavoriteShelves, LibraryShelf } from "@/components/app/ProfileShelves";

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
    updated_at: "",
    titles: { id: name, name, kind, year: 2000, genres: [], hue: 0, synopsis: "", info: "" },
    ...more,
  }) as unknown as LibEntry;
const lib = [
  entry("Arrow", "serie", { favorite: true, status: "Assistindo", season: 2, episode: 3 }),
  entry("Wicked", "filme", { favorite: true, status: "Assistido", rating: 4.5 }),
  entry("Shrek", "filme"),
  entry("Hades", "jogo", { platform: "PC", status: "Jogando" }),
];

describe("Perfil como locadora", () => {
  it("separa os favoritos por tema e esconde o tema sem favoritos", () => {
    render(<FavoriteShelves lib={lib} />);
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "Filmes favoritos",
      "Séries favoritas",
    ]);
    expect(screen.queryByTitle("Shrek")).toBeNull();
  });
  it("mostra só o tema da aba, com nota e andamento", () => {
    render(<LibraryShelf lib={lib} kind="filme" />);
    expect(screen.getAllByRole("link").map((a) => a.title)).toEqual(["Wicked", "Shrek"]);
    expect(screen.getByText("★ 4,5")).toBeTruthy();
    expect(screen.getByText("Assistido")).toBeTruthy();
    expect(screen.getByText("Filme · 2000")).toBeTruthy();
    expect(entryNote(lib[0]!).caption).toBe("T2 · E3 · Assistindo");
    expect(entryNote(lib[3]!).caption).toBe("PC · Jogando");
  });
});
