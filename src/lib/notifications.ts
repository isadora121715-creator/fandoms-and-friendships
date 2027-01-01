import type { Person } from "./people-db";

/** What the bell shows. Rows come from database triggers (docs/banco/11-...). */
export const NOTICE_KINDS = {
  seguiu: "interacoes",
  curtiu_post: "interacoes",
  comentou_post: "interacoes",
  curtiu_atividade: "interacoes",
  comentou_atividade: "interacoes",
  comentou_tier: "interacoes",
  diario: "interacoes",
  clube: "convites",
  desafio: "convites",
  indicou: "indicacoes",
} as const;
export type NoticeKind = keyof typeof NOTICE_KINDS;
export type NoticeGroup = (typeof NOTICE_KINDS)[NoticeKind];
export const NOTICE_GROUPS: { k: NoticeGroup; l: string }[] = [
  { k: "interacoes", l: "Interações" },
  { k: "convites", l: "Convites" },
  { k: "indicacoes", l: "Recomendações" },
];

export type Notice = {
  id: string;
  kind: NoticeKind;
  place: string;
  created_at: string;
  read: boolean;
  actor: Person;
  /** Name of what it is about (club, title, tier list, diary), or the start of the post. */
  about: string | null;
};

const TEXT: Record<NoticeKind, [string, string]> = {
  seguiu: ["começou a seguir você", ""],
  curtiu_post: ["curtiu sua publicação", ""],
  comentou_post: ["comentou sua publicação", ""],
  curtiu_atividade: ["curtiu sua atividade", " em"],
  comentou_atividade: ["comentou sua atividade", " em"],
  comentou_tier: ["comentou sua tier list", ""],
  diario: ["passou a acompanhar seu diário", ""],
  clube: ["colocou você no clube", ""],
  desafio: ["desafiou você no Arcade", ""],
  indicou: ["recomendou", ""],
};

/** The sentence after the person's name, without the thing it is about. */
export const noticeText = (n: Pick<Notice, "kind" | "about">) =>
  TEXT[n.kind][0] + (n.about ? TEXT[n.kind][1] : "");

/** Path the notice opens. */
export function noticeLink(n: Notice): { to: string; params?: Record<string, string> } {
  switch (n.kind) {
    case "seguiu":
      return { to: "/u/$username", params: { username: n.actor.username } };
    case "curtiu_post":
    case "comentou_post":
      return { to: "/publicacao/$id", params: { id: n.place } };
    case "curtiu_atividade":
    case "comentou_atividade":
      return { to: "/atividade/$id", params: { id: n.place } };
    case "comentou_tier":
      return { to: "/tierlist/$id", params: { id: n.place } };
    case "diario":
      return { to: "/diarios/$id", params: { id: n.place } };
    case "clube":
      return { to: "/grupos/$id", params: { id: n.place } };
    case "desafio":
      return { to: "/arcade" };
    case "indicou":
      return { to: "/titulo/$id", params: { id: n.place } };
  }
}

/** Splits by day group, newest first: today, this week and before. */
export function byPeriod(list: Notice[], now = Date.now()): { name: string; items: Notice[] }[] {
  const day = 86_400_000;
  const start = new Date(now).setHours(0, 0, 0, 0);
  const groups = [
    { name: "Hoje", from: start },
    { name: "Nos últimos 7 dias", from: start - 6 * day },
    { name: "Antes", from: -Infinity },
  ].map((g) => ({ ...g, items: [] as Notice[] }));
  for (const n of list)
    groups.find((g) => new Date(n.created_at).getTime() >= g.from)!.items.push(n);
  return groups.filter((g) => g.items.length > 0).map(({ name, items }) => ({ name, items }));
}
