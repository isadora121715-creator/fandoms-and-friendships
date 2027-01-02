import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

const fake = vi.hoisted(() => ({ titles: [] as Record<string, unknown>[], imported: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => {
        const q = { order: () => q, range: async () => ({ data: [...fake.titles], error: null }) };
        return q;
      },
    }),
  },
}));
vi.mock("@/lib/catalog.functions", () => ({
  titleCover: vi.fn(async () => ({ url: null })),
  searchWeb: vi.fn(async () => [
    { pageTitle: "The 100 (série)", name: "The 100", description: "série", kind: "serie" },
  ]),
  importTitle: fake.imported,
}));
// The browser search fails here, so the server one has to step in.
vi.mock("@/lib/lookup", () => ({
  searchTitlesOnWeb: vi.fn(async () => {
    throw new Error("429");
  }),
  findCoverInBrowser: vi.fn(async () => null),
}));

import { TitleAdder } from "@/components/app/TitleAdder";

it("título fora do catálogo aparece na busca e um toque o coloca na lista", async () => {
  fake.titles = [{ id: "dark", name: "Dark", kind: "serie", year: 2017 }];
  fake.imported.mockImplementation(async () => {
    fake.titles.push({ id: "the-100", name: "The 100", kind: "serie", year: 2014 });
    return { id: "the-100", cover: null };
  });
  const onAdd = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TitleAdder inList={[]} busy={false} onAdd={onAdd} />
    </QueryClientProvider>,
  );
  const box = screen.getByLabelText("Adicionar título à lista");
  fireEvent.change(box, { target: { value: "the 100" } });
  fireEvent.click(await screen.findByText("The 100", {}, { timeout: 3000 }));
  await waitFor(() => expect(onAdd).toHaveBeenCalledWith("the-100"));
  expect(fake.imported).toHaveBeenCalledWith({
    data: { pageTitle: "The 100 (série)", kind: "serie" },
  });
  expect(box).toHaveValue("");
});
