import type { Medal } from "./competition";
import type { Kind, Title } from "./db";
import type { Person } from "./people-db";
import { dayOf } from "./universe";

/** Rules of the activity feed, without database access. */
export type ActivityKind =
  "comecou" | "concluiu" | "episodio" | "tierlist" | "lista" | "medalha" | "comum" | "capitulo";
export const ACTIVITY_GROUPS = [
  {
    id: "biblioteca",
    name: "Biblioteca",
    help: "Quando você começa ou conclui um jogo, uma série ou um filme.",
  },
  { id: "episodios", name: "Episódios", help: "Quando você avalia um episódio." },
  {
    id: "listas",
    name: "Listas e tier lists",
    help: "Quando você publica uma. Lista particular nunca aparece.",
  },
  {
    id: "diarios",
    name: "Diários",
    help: "Quando você publica um capítulo. Diário privado nunca aparece.",
  },
  { id: "medalhas", name: "Medalhas", help: "Quando você ganha medalhas na competição do mês." },
  {
    id: "comum",
    name: "Títulos em comum",
    help: "Quando você e um amigo passam a ter o mesmo título.",
  },
] as const;
export type ActivityGroup = (typeof ACTIVITY_GROUPS)[number]["id"];
export const GROUP_OF: Record<ActivityKind, ActivityGroup> = {
  comecou: "biblioteca",
  concluiu: "biblioteca",
  episodio: "episodios",
  tierlist: "listas",
  lista: "listas",
  medalha: "medalhas",
  comum: "comum",
  capitulo: "diarios",
};
export type ActivitySettings = { hidden: ActivityGroup[]; episode_rating: boolean };
export const DEFAULT_ACTIVITY_SETTINGS: ActivitySettings = { hidden: [], episode_rating: false };

export type FeedActivity = {
  id: string;
  kind: ActivityKind;
  created_at: string;
  user: Person;
  title: Title | null;
  friend: Person | null;
  list: { id: string; name: string; count: number } | null;
  tier: { id: string; name: string; format: string } | null;
  season: number | null;
  episode: number | null;
  /** Of the episode, only when its owner lets it show. */
  episodeRating: number | null;
  medals: Medal[];
  /** Of a public diary. `image` is the first capture. */
  chapter: {
    id: string;
    name: string;
    body: string;
    image: string | null;
    diary: { id: string; name: string };
  } | null;
  month: string | null;
  /** How the title is in the person's library now. */
  entry: { status: string | null; platform: string | null; rating: number | null } | null;
  likes: number;
  liked: boolean;
  comments: number;
  /** Similar activities of the same day that this one stands for. */
  more: number;
};

/** One activity as stored, with what it points to. */
export type ActivityRow = {
  id: string;
  user_id: string;
  friend_id: string | null;
  kind: ActivityKind;
  /** What it is about; the chapter's id in "capitulo". */
  ref: string;
  created_at: string;
  data: { season?: number; episode?: number; rating?: number; month?: string; medals?: Medal[] };
  person: Person | null;
  friend: Person | null;
  titles: Title | null;
  lists: { id: string; name: string; is_public: boolean; list_items: { count: number }[] } | null;
  tier_lists: { id: string; name: string; format: string } | null;
  /** Filled by withChapters. */
  chapter?: {
    id: string;
    name: string;
    body: string;
    images: string[];
    diaries: { id: string; user_id: string; name: string; is_public: boolean } | null;
  } | null;
  activity_likes: { user_id: string }[];
  activity_comments: { count: number }[];
};
export type Viewer = {
  id: string;
  /** Blocked people and profiles this viewer can't see. */
  hidden: Set<string>;
  settings: Map<string, ActivitySettings>;
  /** People who turned the activity history off in their profile. */
  off: Set<string>;
};

const excerpt = (s: string, max = 280) => (s.length > max ? `${s.slice(0, max).trimEnd()}…` : s);

/** Turns a stored activity into what this viewer may see, or null when they may not see it. */
export function visibleActivity(r: ActivityRow, v: Viewer): FeedActivity | null {
  const group = GROUP_OF[r.kind];
  const closed = (id: string) =>
    v.hidden.has(id) || v.off.has(id) || !!v.settings.get(id)?.hidden.includes(group);
  if (!r.person || closed(r.user_id)) return null;
  if (r.kind === "comum" && (!r.friend || !r.titles || closed(r.friend.id))) return null;
  if (group === "biblioteca" && !r.titles) return null;
  if (r.kind === "episodio" && !r.titles) return null;
  if (r.kind === "tierlist" && !r.tier_lists) return null;
  const diary = r.chapter?.diaries;
  if (r.kind === "capitulo" && (!r.titles || !diary?.is_public || diary.user_id !== r.user_id))
    return null;
  const count = r.lists?.list_items[0]?.count ?? 0;
  if (r.kind === "lista" && (!r.lists?.is_public || count === 0)) return null;
  const medals = r.data.medals ?? [];
  if (r.kind === "medalha" && medals.length === 0) return null;
  const showRating = r.user_id === v.id || !!v.settings.get(r.user_id)?.episode_rating;
  return {
    id: r.id,
    kind: r.kind,
    created_at: r.created_at,
    user: r.person,
    title: r.titles,
    friend: r.kind === "comum" ? r.friend : null,
    list: r.lists ? { id: r.lists.id, name: r.lists.name, count } : null,
    tier: r.tier_lists,
    season: r.data.season ?? null,
    episode: r.data.episode ?? null,
    episodeRating: showRating && r.data.rating != null ? Number(r.data.rating) : null,
    medals,
    chapter:
      r.chapter && diary
        ? {
            id: r.chapter.id,
            name: r.chapter.name,
            body: excerpt(r.chapter.body),
            image: r.chapter.images[0] ?? null,
            diary: { id: diary.id, name: diary.name },
          }
        : null,
    month: r.data.month ?? null,
    entry: null,
    likes: r.activity_likes.length,
    liked: r.activity_likes.some((l) => l.user_id === v.id),
    comments: r.activity_comments[0]?.count ?? 0,
    more: 0,
  };
}

/** Same person, same kind, same day: this many cards at most; the last one counts the rest. */
export const PER_DAY = 3;

/** Keeps one busy person from filling the feed. Expects the newest first. */
export function thin(list: FeedActivity[]): FeedActivity[] {
  const about = (a: FeedActivity) => `${a.user.id} ${a.title?.id} ${dayOf(a.created_at)}`;
  const finished = new Set(list.filter((a) => a.kind === "concluiu").map(about));
  const library = new Set(list.filter((a) => GROUP_OF[a.kind] === "biblioteca").map(about));
  // "Título em comum" becomes a line of the card about the same title, when there is one.
  const friends = new Map(list.filter((a) => a.kind === "comum").map((a) => [about(a), a.friend]));
  const shown = new Map<string, FeedActivity[]>();
  const out: FeedActivity[] = [];
  for (const a of list) {
    if (a.kind === "comum" && library.has(about(a))) continue;
    if (a.kind === "comecou" && finished.has(about(a))) continue;
    const key = `${a.user.id} ${a.kind} ${dayOf(a.created_at)}`;
    const same = shown.get(key) ?? [];
    if (same.length === PER_DAY) {
      same[PER_DAY - 1]!.more++;
      continue;
    }
    const card = {
      ...a,
      friend:
        a.friend ?? (GROUP_OF[a.kind] === "biblioteca" ? (friends.get(about(a)) ?? null) : null),
    };
    shown.set(key, [...same, card]);
    out.push(card);
  }
  return out;
}

const A: Record<Kind, string> = {
  jogo: "um jogo",
  serie: "uma série",
  filme: "um filme",
  livro: "um livro",
};
/** The sentence at the top of the card. */
export function headline(a: FeedActivity, meId: string): string {
  const what = a.title ? A[a.title.kind as Kind] : "um título";
  switch (a.kind) {
    case "comecou":
      return a.title?.kind === "livro" ? "Começou a ler um livro!" : `Começou ${what}!`;
    case "concluiu":
      return a.title?.kind === "filme" ? "Assistiu a um filme!" : `Concluiu ${what}!`;
    case "episodio":
      return "Avaliou um episódio!";
    case "tierlist":
      return a.tier?.format === "tier" ? "Criou uma tier list!" : "Criou um top!";
    case "lista":
      return "Publicou uma lista!";
    case "medalha":
      return a.medals.length === 1
        ? "Conquistou uma medalha!"
        : `Conquistou ${a.medals.length} medalhas!`;
    case "capitulo":
      return "Publicou um capítulo do diário!";
    case "comum":
      return a.friend?.id === meId
        ? "Vocês têm um novo título em comum!"
        : `Tem um novo título em comum com ${a.friend?.display_name}!`;
  }
}

const HOUR = 3_600_000;
/**
 * "Para você": newest first, but what comes from people you follow counts as a day newer, and
 * what is about your titles or genres as half a day.
 */
export function byRelevance<T extends { at: string; userId: string; title: Title | null }>(
  items: T[],
  taste: { following: Set<string>; titles: Set<string>; genres: Set<string> },
): T[] {
  const score = (i: T) =>
    new Date(i.at).getTime() +
    (taste.following.has(i.userId) ? 24 * HOUR : 0) +
    (i.title && (taste.titles.has(i.title.id) || i.title.genres.some((g) => taste.genres.has(g)))
      ? 12 * HOUR
      : 0);
  return [...items].sort((a, b) => score(b) - score(a));
}
