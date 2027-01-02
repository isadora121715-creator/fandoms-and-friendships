import type { Kind, Title } from "./db";

/** Rules of the clubs (what a group can do besides chatting), without database access. */
export const CLUB_TYPES = {
  amigos: "Clube de amigos",
  cinema: "Clube de cinema",
  series: "Clube de séries",
  jogos: "Clube de jogos",
  fandom: "Fã-clube",
} as const;
export type ClubType = keyof typeof CLUB_TYPES;
export const CLUB_TYPE_IDS = Object.keys(CLUB_TYPES) as [ClubType, ...ClubType[]];

export type ClubTitle = Pick<Title, "id" | "name" | "kind" | "year" | "hue">;
export type ClubEvent = {
  id: string;
  created_by: string | null;
  title: ClubTitle | null;
  name: string;
  place: string;
  starts_at: string;
  going: string[];
  notGoing: string[];
};
export type ClubPoll = {
  id: string;
  created_by: string | null;
  question: string;
  closes_at: string;
  options: { title: ClubTitle; voters: string[] }[];
};
export type ClubList = {
  id: string;
  created_by: string | null;
  name: string;
  items: { title: ClubTitle; added_by: string | null }[];
};

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 12;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** A session still counts as current for three hours after it starts. */
export const isPast = (e: Pick<ClubEvent, "starts_at">, now: number) =>
  Date.parse(e.starts_at) + 3 * HOUR < now;
export const isOpen = (p: Pick<ClubPoll, "closes_at">, now: number) =>
  Date.parse(p.closes_at) > now;

/** The titles with most votes: one winner, several when tied, none without votes. */
export function leaders(p: Pick<ClubPoll, "options">): ClubTitle[] {
  const top = Math.max(0, ...p.options.map((o) => o.voters.length));
  return top ? p.options.filter((o) => o.voters.length === top).map((o) => o.title) : [];
}

export type Highlight =
  | { type: "sessao"; event: ClubEvent }
  | { type: "vencedor"; title: ClubTitle; poll: ClubPoll }
  | null;
/** What the club page shows on top: the next session, or the winner still waiting for a date. */
export function highlightOf(events: ClubEvent[], polls: ClubPoll[], now: number): Highlight {
  const next = events
    .filter((e) => !isPast(e, now))
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
  if (next) return { type: "sessao", event: next };
  const poll = polls
    .filter((p) => !isOpen(p, now) && Date.parse(p.closes_at) > now - 14 * DAY)
    .sort((a, b) => Date.parse(b.closes_at) - Date.parse(a.closes_at))[0];
  const [title, tied] = poll ? leaders(poll) : [];
  if (!poll || !title || tied) return null;
  // Already watched or played together since the poll ended.
  const done = events.some((e) => e.title?.id === title.id && e.starts_at > poll.closes_at);
  return done ? null : { type: "vencedor", title, poll };
}

const CHOSEN: Record<Kind, string> = {
  filme: "Filme escolhido",
  serie: "Série escolhida",
  jogo: "Jogo escolhido",
  livro: "Livro escolhido",
};
export function headline(h: NonNullable<Highlight>, now: number): string {
  const title = h.type === "sessao" ? h.event.title : h.title;
  if (!title) return "Próximo encontro";
  const chosen = CHOSEN[title.kind as Kind];
  if (h.type === "vencedor") return `${chosen} pelo clube`;
  return Date.parse(h.event.starts_at) - now < 7 * DAY ? `${chosen} da semana` : "Próxima sessão";
}
export const eventName = (e: Pick<ClubEvent, "name" | "title">) =>
  e.name || e.title?.name || "Encontro do clube";

/** "Sábado · 20h" within a week, "Sáb., 10 de jan. · 20h30" otherwise (in the reader's time zone). */
export function whenOf(iso: string, now: number, timeZone?: string): string {
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) =>
    d.toLocaleString("pt-BR", timeZone ? { ...o, timeZone } : o);
  const near = d.getTime() - now < 6 * DAY && d.getTime() > now;
  const day = near
    ? f({ weekday: "long" }).replace("-feira", "")
    : f({ weekday: "short", day: "numeric", month: "short" });
  const [h, m] = f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).split(":");
  const time = `${Number(h)}h${m === "00" ? "" : m}`;
  return `${day[0]!.toUpperCase()}${day.slice(1)} · ${time}`;
}

/* ---------- Ratings side by side ---------- */
export type Rating = { user_id: string; rating: number | null; status: string | null };
export type Compared = {
  title: ClubTitle;
  inLibrary: boolean;
  added_by: string | null;
  entries: Rating[];
};
export const ratingsOf = (c: Pick<Compared, "entries">) =>
  c.entries.flatMap((e) => (e.rating ? [e.rating] : []));
export function average(c: Pick<Compared, "entries">): number | null {
  const r = ratingsOf(c);
  return r.length ? r.reduce((a, b) => a + b, 0) / r.length : null;
}
/** Distance between the highest and the lowest rating: how much the title divides the club. */
export function spread(c: Pick<Compared, "entries">): number {
  const r = ratingsOf(c);
  return r.length > 1 ? Math.max(...r) - Math.min(...r) : 0;
}
export const SORTS = {
  notas: "Mais avaliados",
  media: "Maior média",
  divide: "Divide opiniões",
} as const;
export type Sort = keyof typeof SORTS;
/** Titles at least two members rated. */
export function compared(list: Compared[], sort: Sort): Compared[] {
  const value = (c: Compared) =>
    sort === "notas" ? ratingsOf(c).length : sort === "media" ? average(c)! : spread(c);
  return list
    .filter((c) => ratingsOf(c).length > 1 && (sort !== "divide" || spread(c) >= 1))
    .sort((a, b) => value(b) - value(a) || a.title.name.localeCompare(b.title.name));
}
