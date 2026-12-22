import { z } from "zod/v4";

import { TitleCard } from "./title";

/** A person as the phone shows them next to their content. */
export const Person = z.object({
  id: z.uuid(),
  username: z.string(),
  displayName: z.string(),
  avatarHue: z.number(),
});

export const FeedPost = z.object({
  id: z.uuid(),
  body: z.string(),
  rating: z.number().nullable(),
  spoiler: z.boolean(),
  isReview: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
  author: Person,
  title: TitleCard.nullable(),
  likes: z.number(),
  liked: z.boolean(),
  comments: z.number(),
  mine: z.boolean(),
});

export const Me = Person.extend({
  bio: z.string(),
  genres: z.array(z.string()),
  counts: z.object({
    library: z.number(),
    posts: z.number(),
    followers: z.number(),
    following: z.number(),
  }),
});

type PersonRow = { id: string; username: string; display_name: string; avatar_hue: number | null };

export function toPerson(row: PersonRow) {
  return { id: row.id, username: row.username, displayName: row.display_name, avatarHue: row.avatar_hue ?? 270 };
}

/** Postgres timestamps carry microseconds; the phone gets plain ISO. */
export function toIso(value: string): string {
  return new Date(value).toISOString();
}
