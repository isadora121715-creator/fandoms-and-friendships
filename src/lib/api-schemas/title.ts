import { z } from "zod/v4";

/** A catalog title as the phone lists it. `coverUrl` is null when no cover is known. */
export const TitleCard = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.string(),
  year: z.number().nullable(),
  genres: z.array(z.string()),
  hue: z.number(),
  coverUrl: z.string().nullable(),
});

export const TitleDetail = TitleCard.extend({
  synopsis: z.string(),
  info: z.string(),
});

type TitleRow = {
  id: string;
  name: string;
  kind: string;
  year: number | null;
  genres: string[] | null;
  hue: number | null;
};

export function toTitleCard(row: TitleRow, coverUrl: string | null) {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    // The catalog stores an unknown year as 0.
    year: row.year && row.year > 0 ? row.year : null,
    genres: row.genres ?? [],
    hue: row.hue ?? 270,
    coverUrl,
  };
}
