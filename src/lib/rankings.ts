import { weekStart, type Game } from "./arcade";
import {
  addMonths,
  COMPETITION_KINDS,
  countLabel,
  DAILY_LIMIT,
  monthName,
  type Medal,
  type Place,
} from "./competition";
import type { ScreenKind as Kind } from "./db";

/** Rules of the wider competition (rankings, seasons, challenges, goals), without database access. */

/* ---------- Periods: a month ("2026-12-01") or a season, one per quarter ("2026-T4") ---------- */
export const PERIOD = /^\d{4}-(?:(?:0[1-9]|1[0-2])-01|T[1-4])$/;
export const isSeason = (p: string) => p.includes("T");
export const seasonOf = (month: string) =>
  `${month.slice(0, 4)}-T${Math.ceil(Number(month.slice(5, 7)) / 3)}`;
/** First month of a period. */
export function firstMonthOf(p: string): string {
  if (!isSeason(p)) return p;
  return `${p.slice(0, 4)}-${String(Number(p.slice(6)) * 3 - 2).padStart(2, "0")}-01`;
}
export const monthsOf = (p: string) =>
  isSeason(p) ? [0, 1, 2].map((i) => addMonths(firstMonthOf(p), i)) : [p];
/** First day after the period. */
export const endOf = (p: string) => addMonths(firstMonthOf(p), isSeason(p) ? 3 : 1);
export function shiftPeriod(p: string, n: number): string {
  return isSeason(p) ? seasonOf(addMonths(firstMonthOf(p), n * 3)) : addMonths(p, n);
}
export function periodName(p: string): string {
  if (!isSeason(p)) return monthName(p);
  return `${p.slice(6)}ª temporada de ${p.slice(0, 4)}`;
}
/** Midnight in Brasília (UTC−3) of a YYYY-MM-DD day. */
export const startsAt = (day: string) => `${day}T03:00:00.000Z`;

/* ---------- What people did in a period ---------- */
type By = { user_id: string };
export type LogFact = By & {
  title_id: string;
  month: string;
  day: string;
  titles: { kind: Kind; genres: string[] | null } | null;
};
export type PostFact = By & {
  id: string;
  body: string;
  is_review: boolean;
  spoiler: boolean;
  title_id: string | null;
  titles: { name: string } | null;
  post_likes: By[];
  comments: By[];
};
export type Facts = {
  log: LogFact[];
  /** The three months before the period: what isn't a new genre. */
  before: Pick<LogFact, "user_id" | "titles">[];
  posts: PostFact[];
  tiers: (By & { tier_list_comments: By[] })[];
  /** Public lists created in the period. */
  lists: (By & { list_items: { count: number }[] })[];
  votes: (By & {
    lists: {
      id: string;
      user_id: string;
      name: string;
      is_public: boolean;
      list_items: { count: number }[];
    } | null;
  })[];
  arcade: (By & { game: Game; score: number; finished_at: string })[];
};
/** A list needs this many titles to be voted on or to count. */
export const LIST_TITLES = 3;
export const bigEnough = (l: { list_items: { count: number }[] }) =>
  (l.list_items[0]?.count ?? 0) >= LIST_TITLES;

/* ---------- Categories ---------- */
export const CATEGORIES = [
  {
    id: "total",
    name: "Classificação",
    help: "Soma os pontos de todas as categorias abaixo: 10 para o 1º lugar, 8 para o 2º, 6 para o 3º, e assim por diante. Quem participa de tudo um pouco sai na frente.",
  },
  {
    id: "resenha",
    name: "Melhor resenha",
    help: "A resenha publicada no período que recebeu mais curtidas de outras pessoas.",
  },
  {
    id: "lista",
    name: "Lista mais votada",
    help: `Os votos que a sua lista pública recebeu no período. Ela precisa ter pelo menos ${LIST_TITLES} títulos.`,
  },
  {
    id: "generos",
    name: "Explorador de novos gêneros",
    help: "Gêneros que você viu ou jogou agora e não tinha marcado nos três meses anteriores.",
  },
  {
    id: "comunidade",
    name: "Melhor contribuição à comunidade",
    help: "Quantas pessoas curtiram ou comentaram o que você publicou. Cada pessoa conta no máximo 5 vezes.",
  },
  {
    id: "quiz",
    name: "Rei ou rainha dos quizzes",
    help: "Em cada semana vale a sua melhor rodada de cada jogo do Arcade.",
  },
  { id: "filme", name: "Mais filmes", help: "Filmes marcados como assistidos." },
  { id: "serie", name: "Mais episódios", help: "Episódios marcados como assistidos." },
  { id: "jogo", name: "Mais jogos", help: "Jogos marcados como jogando ou concluídos." },
] as const;
export type Category = (typeof CATEGORIES)[number]["id"];
export const categoryOf = (id: string) => CATEGORIES.find((c) => c.id === id);
const THINGS: Record<Exclude<Category, Kind>, [string, string]> = {
  total: ["ponto", "pontos"],
  resenha: ["curtida", "curtidas"],
  lista: ["voto", "votos"],
  generos: ["gênero novo", "gêneros novos"],
  comunidade: ["reação", "reações"],
  quiz: ["ponto", "pontos"],
};
export function amount(c: Category, n: number): string {
  if (c === "filme" || c === "serie" || c === "jogo") return countLabel(c, n);
  return `${n.toLocaleString("pt-BR")} ${THINGS[c][n === 1 ? 0 : 1]}`;
}

/** What the score is about: the review or the list. */
export type Ref =
  | { type: "resenha"; titleId: string | null; title: string; excerpt: string | null }
  | { type: "lista"; id: string; name: string };
export type Entry = { id: string; n: number; place: number; ref?: Ref };
export type Boards = Record<Category, Entry[]>;
type Scores = Map<string, { n: number; ref?: Ref }>;

const plus = (m: Scores, id: string, n = 1) => m.set(id, { n: (m.get(id)?.n ?? 0) + n });
/** Keeps each person's best item (their most liked review, their most voted list). */
function best(m: Scores, id: string, n: number, ref: Ref) {
  if (n > (m.get(id)?.n ?? 0)) m.set(id, { n, ref });
}
const others = (list: By[], owner: string) =>
  new Set(list.map((x) => x.user_id).filter((id) => id !== owner));

/** Drops marks beyond the daily limit: someone filling in what they saw years ago. */
export function withinLimit(log: LogFact[]): LogFact[] {
  const perDay = new Map<string, number>();
  return log.filter((r) => {
    if (!r.titles) return false;
    const key = `${r.user_id} ${r.titles.kind} ${r.day}`;
    const n = perDay.get(key) ?? 0;
    perDay.set(key, n + 1);
    return n < DAILY_LIMIT[r.titles.kind];
  });
}

const EXCERPT = 160;
const REACTIONS_EACH = 5;
const scorers: Record<Exclude<Category, "total" | Kind>, (f: Facts) => Scores> = {
  resenha(f) {
    const m: Scores = new Map();
    for (const p of f.posts)
      if (p.is_review)
        best(m, p.user_id, others(p.post_likes, p.user_id).size, {
          type: "resenha",
          titleId: p.title_id,
          title: p.titles?.name ?? "Resenha",
          excerpt: p.spoiler
            ? null
            : p.body.length > EXCERPT
              ? `${p.body.slice(0, EXCERPT).trimEnd()}…`
              : p.body,
        });
    return m;
  },
  lista(f) {
    const lists = new Map<
      string,
      { list: NonNullable<Facts["votes"][number]["lists"]>; n: number }
    >();
    for (const { user_id, lists: list } of f.votes) {
      if (!list?.is_public || list.user_id === user_id || !bigEnough(list)) continue;
      lists.set(list.id, { list, n: (lists.get(list.id)?.n ?? 0) + 1 });
    }
    const m: Scores = new Map();
    for (const { list, n } of lists.values())
      best(m, list.user_id, n, { type: "lista", id: list.id, name: list.name });
    return m;
  },
  generos(f) {
    const known = new Set(
      f.before.flatMap((r) => (r.titles?.genres ?? []).map((g) => `${r.user_id} ${g}`)),
    );
    const m: Scores = new Map();
    for (const r of withinLimit(f.log))
      for (const g of r.titles!.genres ?? []) {
        const key = `${r.user_id} ${g}`;
        if (known.has(key)) continue;
        known.add(key);
        plus(m, r.user_id);
      }
    return m;
  },
  comunidade(f) {
    const each = new Map<string, number>();
    const m: Scores = new Map();
    const reacted = (owner: string, list: By[]) => {
      for (const id of others(list, owner)) {
        const key = `${owner} ${id}`;
        const n = each.get(key) ?? 0;
        if (n >= REACTIONS_EACH) continue;
        each.set(key, n + 1);
        plus(m, owner);
      }
    };
    f.posts.forEach((p) => reacted(p.user_id, [...p.post_likes, ...p.comments]));
    f.tiers.forEach((t) => reacted(t.user_id, t.tier_list_comments));
    return m;
  },
  quiz(f) {
    const top = new Map<string, { user: string; score: number }>();
    for (const r of f.arcade) {
      const key = `${r.user_id} ${r.game} ${weekStart(new Date(r.finished_at))}`;
      if (r.score > (top.get(key)?.score ?? 0)) top.set(key, { user: r.user_id, score: r.score });
    }
    const m: Scores = new Map();
    for (const { user, score } of top.values()) plus(m, user, score);
    return m;
  },
};

function toBoard(scores: Scores, allowed: (id: string) => boolean): Entry[] {
  const list = [...scores]
    .filter(([id, s]) => s.n > 0 && allowed(id))
    .sort(([a, x], [b, y]) => y.n - x.n || a.localeCompare(b));
  // People with the same score share the place.
  return list.map(([id, s]) => ({ id, ...s, place: 1 + list.filter(([, o]) => o.n > s.n).length }));
}

const POINTS = [10, 8, 6, 5, 4, 3, 2];
export const pointsFor = (place: number) => POINTS[place - 1] ?? 1;

export function boardsOf(facts: Facts, allowed: (id: string) => boolean = () => true): Boards {
  const volume = Object.fromEntries(
    COMPETITION_KINDS.map((k) => [k, new Map() as Scores]),
  ) as Record<Kind, Scores>;
  for (const r of withinLimit(facts.log)) plus(volume[r.titles!.kind], r.user_id);
  const boards = {
    resenha: toBoard(scorers.resenha(facts), allowed),
    lista: toBoard(scorers.lista(facts), allowed),
    generos: toBoard(scorers.generos(facts), allowed),
    comunidade: toBoard(scorers.comunidade(facts), allowed),
    quiz: toBoard(scorers.quiz(facts), allowed),
    filme: toBoard(volume.filme, allowed),
    serie: toBoard(volume.serie, allowed),
    jogo: toBoard(volume.jogo, allowed),
  };
  const total: Scores = new Map();
  for (const board of Object.values(boards))
    for (const e of board) plus(total, e.id, pointsFor(e.place));
  return { total: toBoard(total, allowed), ...boards };
}

/* ---------- Champions ---------- */
export type Winner = { category: Category; user_id: string; place: Place; n: number; what: string };
/** Other people already chose these, so they are worth a medal even with a single contender. */
const VOTED: Category[] = ["resenha", "lista", "comunidade"];
/** The podium of the general ranking of a finished period. */
export function podium(boards: Boards): Winner[] {
  return CATEGORIES.flatMap(({ id: category }) => {
    const board = boards[category];
    if (board.length < 2 && !VOTED.includes(category)) return [];
    return board
      .filter((e) => e.place <= 3)
      .map((e) => ({
        category,
        user_id: e.id,
        place: e.place as Place,
        n: e.n,
        what: [
          amount(category, e.n),
          e.ref?.type === "lista" ? e.ref.name : e.ref?.type === "resenha" ? e.ref.title : null,
        ]
          .filter(Boolean)
          .join(" · "),
      }));
  });
}
/** A saved champion as a medal of the profile. */
export function championMedal(w: {
  period: string;
  category: string;
  place: number;
  n: number;
  what: string;
}): Medal {
  const [type, challenge] = w.category.split(":");
  const together = type === "desafio" ? COLLECTIVE.find((c) => c.id === challenge) : undefined;
  const kind = COMPETITION_KINDS.find((k) => k === w.category);
  return {
    kind: kind ?? "filme",
    genre: null,
    place: w.place as Place,
    n: w.n,
    special: {
      name: together
        ? `Desafio coletivo · ${together.name}`
        : `${w.category === "total" ? "Classificação geral" : (categoryOf(w.category)?.name ?? "Medalha")} · Lorebox`,
      when: periodName(w.period),
      icon: type!,
      what: w.what,
    },
  };
}

/* ---------- Fandoms ---------- */
export type FandomScore = { id: string; fans: number; points: number; place: number };
const FAN_LIMIT = 20;
/**
 * What the declared fans of a title did about it: 1 point for each mark, 3 for each post and 5
 * for each review. Each fan gives at most 20, so a crowd beats a single very busy fan.
 */
export function fandomBoard(
  fans: { user_id: string; fandoms: string[] }[],
  facts: Pick<Facts, "log" | "posts">,
): FandomScore[] {
  const did = new Map<string, number>();
  const add = (user: string, title: string | null, n: number) =>
    title && did.set(`${user} ${title}`, (did.get(`${user} ${title}`) ?? 0) + n);
  withinLimit(facts.log).forEach((r) => add(r.user_id, r.title_id, 1));
  facts.posts.forEach((p) => add(p.user_id, p.title_id, p.is_review ? 5 : 3));
  const totals = new Map<string, { fans: number; points: number }>();
  for (const f of fans)
    for (const id of new Set(f.fandoms)) {
      const t = totals.get(id) ?? { fans: 0, points: 0 };
      totals.set(id, {
        fans: t.fans + 1,
        points: t.points + Math.min(FAN_LIMIT, did.get(`${f.user_id} ${id}`) ?? 0),
      });
    }
  const list = [...totals]
    .map(([id, t]) => ({ id, ...t }))
    .sort((a, b) => b.points - a.points || b.fans - a.fans || a.id.localeCompare(b.id));
  return list.map((f) => ({ ...f, place: 1 + list.filter((x) => x.points > f.points).length }));
}

/* ---------- Metrics shared by goals, events and collective challenges ---------- */
export const METRICS = {
  filmes: { name: "Assistir a filmes", things: ["filme", "filmes"] },
  episodios: { name: "Ver episódios", things: ["episódio", "episódios"] },
  jogos: { name: "Jogar jogos", things: ["jogo", "jogos"] },
  titulos: { name: "Ver ou jogar títulos", things: ["título", "títulos"] },
  generos: { name: "Explorar gêneros diferentes", things: ["gênero", "gêneros"] },
  resenhas: { name: "Escrever resenhas", things: ["resenha", "resenhas"] },
  listas: { name: "Publicar listas", things: ["lista pública", "listas públicas"] },
  arcade: { name: "Jogar rodadas do Arcade", things: ["rodada", "rodadas"] },
} as const;
export type Metric = keyof typeof METRICS;
export const METRIC_IDS = Object.keys(METRICS) as [Metric, ...Metric[]];
export const metricAmount = (m: Metric, n: number) => `${n} ${METRICS[m].things[n === 1 ? 0 : 1]}`;

/** How much each person did of something, optionally only within some genres. */
export function measure(metric: Metric, f: Facts, genres?: readonly string[]): Map<string, number> {
  const seen = new Map<string, Set<string>>();
  const mark = (user: string, what: string) =>
    seen.set(user, (seen.get(user) ?? new Set()).add(what));
  const log = f.log.filter(
    (r) => r.titles && (!genres || (r.titles.genres ?? []).some((g) => genres.includes(g))),
  );
  const kind: Partial<Record<Metric, Kind>> = {
    filmes: "filme",
    episodios: "serie",
    jogos: "jogo",
  };
  if (kind[metric])
    log.forEach((r, i) => r.titles!.kind === kind[metric] && mark(r.user_id, String(i)));
  if (metric === "titulos") log.forEach((r) => mark(r.user_id, r.title_id));
  if (metric === "generos")
    log.forEach((r) => (r.titles!.genres ?? []).forEach((g) => mark(r.user_id, g)));
  if (metric === "resenhas") f.posts.forEach((p) => p.is_review && mark(p.user_id, p.id));
  if (metric === "listas") f.lists.forEach((l, i) => bigEnough(l) && mark(l.user_id, String(i)));
  if (metric === "arcade") f.arcade.forEach((r, i) => mark(r.user_id, String(i)));
  return new Map([...seen].map(([id, s]) => [id, s.size]));
}

/* ---------- Collective challenges: everyone adds to the same number ---------- */
export type Collective = {
  id: string;
  name: string;
  text: string;
  metric: Metric;
  genres?: readonly string[];
  /** How much is expected from each person on the site. */
  each: number;
};
export const COLLECTIVE: Collective[] = [
  {
    id: "sessao",
    name: "Sessão lotada",
    text: "Vamos encher a sala de cinema.",
    metric: "filmes",
    each: 2,
  },
  {
    id: "caneta",
    name: "Caneta afiada",
    text: "Conte para os outros o que achou.",
    metric: "resenhas",
    each: 0.5,
  },
  {
    id: "fichas",
    name: "Fichas no fliperama",
    text: "Todo mundo jogando no Arcade.",
    metric: "arcade",
    each: 3,
  },
  {
    id: "maratona",
    name: "Maratona em grupo",
    text: "Um episódio de cada vez.",
    metric: "episodios",
    each: 8,
  },
  {
    id: "aventura",
    name: "Caça ao tesouro",
    text: "Só valem títulos de Aventura.",
    metric: "titulos",
    genres: ["Aventura"],
    each: 1,
  },
  {
    id: "curadoria",
    name: "Curadoria coletiva",
    text: "Publique listas com três títulos ou mais.",
    metric: "listas",
    each: 0.3,
  },
  { id: "fase", name: "Próxima fase", text: "Tire os jogos da fila.", metric: "jogos", each: 1 },
  {
    id: "susto",
    name: "Noite do susto",
    text: "Só valem títulos de Terror ou Suspense.",
    metric: "titulos",
    genres: ["Terror", "Suspense"],
    each: 1,
  },
  {
    id: "riso",
    name: "Riso coletivo",
    text: "Só valem títulos de Comédia.",
    metric: "titulos",
    genres: ["Comédia"],
    each: 1,
  },
];
/** Three per month, always the same for a given month; every challenge comes back in turn. */
export function collectiveOf(month: string): Collective[] {
  const n = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
  return [0, 1, 2].map((i) => COLLECTIVE[(n * 3 + i) % COLLECTIVE.length]!);
}
/** Depends on how many people the site had when the month began, so it doesn't move midway. */
export const collectiveTarget = (c: Collective, people: number) =>
  Math.min(5000, Math.max(5, Math.ceil((c.each * people) / 5) * 5));

/* ---------- Events: once a year, with a medal nobody can win at another time ---------- */
export type Task = { metric: Metric; target: number; genres?: readonly string[]; text: string };
export type GeekEvent = {
  id: string;
  name: string;
  text: string;
  hue: number;
  /** MM-DD, both included. */
  from: string;
  to: string;
  tasks: Task[];
};
export const EVENTS: GeekEvent[] = [
  {
    id: "verao",
    name: "Maratona de Verão",
    text: "Férias, sofá e ventilador ligado.",
    hue: 60,
    from: "01-01",
    to: "01-31",
    tasks: [
      { metric: "titulos", target: 5, text: "Veja ou jogue 5 títulos" },
      { metric: "generos", target: 5, text: "Passe por 5 gêneros" },
    ],
  },
  {
    id: "premiacao",
    name: "Noite de Premiação",
    text: "Escolha os seus favoritos e defenda cada um.",
    hue: 95,
    from: "02-15",
    to: "03-15",
    tasks: [
      { metric: "filmes", target: 3, text: "Assista a 3 filmes" },
      { metric: "resenhas", target: 1, text: "Escreva uma resenha" },
    ],
  },
  {
    id: "galaxia",
    name: "Semana da Galáxia",
    text: "Naves, robôs e planetas distantes.",
    hue: 265,
    from: "05-01",
    to: "05-10",
    tasks: [
      {
        metric: "titulos",
        genres: ["Ficção científica"],
        target: 2,
        text: "Veja ou jogue 2 títulos de Ficção científica",
      },
    ],
  },
  {
    id: "orgulho-geek",
    name: "Orgulho Geek",
    text: "Mostre o que você sabe e do que você gosta.",
    hue: 330,
    from: "05-20",
    to: "05-31",
    tasks: [
      { metric: "arcade", target: 5, text: "Jogue 5 rodadas do Arcade" },
      { metric: "listas", target: 1, text: "Publique uma lista" },
    ],
  },
  {
    id: "ferias-gamer",
    name: "Férias Gamer",
    text: "Controle carregado, notificações desligadas.",
    hue: 200,
    from: "07-01",
    to: "07-31",
    tasks: [{ metric: "jogos", target: 2, text: "Jogue 2 jogos" }],
  },
  {
    id: "terror",
    name: "Mês do Terror",
    text: "Deixe a luz do corredor acesa.",
    hue: 20,
    from: "10-01",
    to: "10-31",
    tasks: [
      {
        metric: "titulos",
        genres: ["Terror", "Suspense"],
        target: 4,
        text: "Veja ou jogue 4 títulos de Terror ou Suspense",
      },
    ],
  },
  {
    id: "critica",
    name: "Semana da Crítica",
    text: "A sua opinião também conta história.",
    hue: 150,
    from: "11-10",
    to: "11-20",
    tasks: [{ metric: "resenhas", target: 3, text: "Escreva 3 resenhas" }],
  },
  {
    id: "retrospectiva",
    name: "Retrospectiva Geek",
    text: "Feche o ano contando o que marcou você.",
    hue: 350,
    from: "12-15",
    to: "12-31",
    tasks: [
      { metric: "listas", target: 1, text: "Publique uma lista" },
      { metric: "arcade", target: 3, text: "Jogue 3 rodadas do Arcade" },
    ],
  },
];
export type Occurrence = { event: GeekEvent; year: number; start: string; end: string };
const dayAfter = (day: string) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** `end` is the first day after the event. */
export function occurrences(year: number): Occurrence[] {
  return EVENTS.map((event) => ({
    event,
    year,
    start: `${year}-${event.from}`,
    end: dayAfter(`${year}-${event.to}`),
  }));
}
/** Events still open to be won: running now, or ended within the last 60 days. */
export function openEvents(today: string): Occurrence[] {
  const year = Number(today.slice(0, 4));
  const limit = new Date(Date.parse(`${today}T00:00:00Z`) - 60 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return [...occurrences(year - 1), ...occurrences(year)].filter(
    (o) => o.start <= today && o.end > limit,
  );
}
export function nextEvent(today: string): Occurrence {
  const year = Number(today.slice(0, 4));
  return [...occurrences(year), ...occurrences(year + 1)].find((o) => o.start > today)!;
}
export function eventMedal(e: { event: string; year: number }): Medal | null {
  const event = EVENTS.find((x) => x.id === e.event);
  if (!event) return null;
  return {
    kind: "filme",
    genre: null,
    place: 1,
    n: event.tasks.length,
    special: {
      name: event.name,
      when: String(e.year),
      icon: `evento-${event.id}`,
      what: "exclusiva",
      hue: event.hue,
    },
  };
}

/** Tells medals of the same month apart. Older medals keep the key saved in people's profiles. */
export const medalKey = (month: string, m: Medal) =>
  m.special
    ? `${month}|${m.special.icon}|${m.special.name}`.slice(0, 120)
    : `${month}|${m.kind}|${m.genre ?? ""}`;
