import { z } from "zod/v4";

import { TitleCard } from "./title";

/** The statuses a title can have in a library, by kind. The same lists as the website. */
const STATUSES: Record<string, string[]> = {
  jogo: ["Quero jogar", "Jogando", "Concluído", "Abandonado"],
  serie: ["Quero assistir", "Assistindo", "Assistido", "Abandonado"],
  filme: ["Quero assistir", "Assistido", "Abandonado"],
  livro: ["Quero ler", "Lendo", "Lido", "Pausado", "Abandonado", "Relendo"],
};

export function statusesFor(kind: string): string[] {
  return STATUSES[kind] ?? [];
}

export function isStatusAllowed(kind: string, status: string | null): boolean {
  return status === null || statusesFor(kind).includes(status);
}

/** Ratings go from half a star to five, in half steps. */
export const Rating = z
  .number()
  .min(0.5)
  .max(5)
  .refine((n) => Number.isInteger(n * 2), "Rating moves in half steps");

export const LibraryEntry = z.object({
  status: z.string().nullable(),
  rating: z.number().nullable(),
  favorite: z.boolean(),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const LibraryItem = LibraryEntry.extend({ title: TitleCard });

/** What the title page needs: the caller's entry, if any, and the statuses this kind of title takes. */
export const LibraryState = z.object({
  entry: LibraryEntry.nullable(),
  statusOptions: z.array(z.string()),
});
