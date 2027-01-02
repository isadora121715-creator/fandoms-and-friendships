import type { QuizTheme } from "./arcade-data";
import type { ScreenKind as Kind } from "./db";
import type { Person } from "./people-db";

/** Rules of the Arcade, without database access or answers. */
export const GAMES = [
  {
    id: "poster",
    name: "Adivinhe o pôster",
    ask: "De que título é este pôster?",
    help: "Descubra o título com a imagem quase toda coberta.",
  },
  {
    id: "quiz",
    name: "Quiz geek",
    ask: "Quiz geek",
    help: "Perguntas sobre universos, personagens e histórias.",
  },
  {
    id: "duelo",
    name: "Duelo de fandoms",
    ask: "Duelo de fandoms",
    help: "Escolha um universo, responda e desafie um amigo.",
  },
  {
    id: "personagem",
    name: "Quem é o personagem?",
    ask: "Quem é o personagem?",
    help: "As pistas começam difíceis e vão ficando fáceis.",
  },
  {
    id: "tempo",
    name: "Linha do tempo",
    ask: "Do mais antigo ao mais novo",
    help: "Coloque os títulos em ordem de lançamento.",
  },
  {
    id: "sinopse",
    name: "Adivinhe pela sinopse",
    ask: "Que título é este?",
    help: "Leia a história e descubra o filme, o jogo ou a série.",
  },
] as const;
export type Game = (typeof GAMES)[number]["id"];
export const GAME_IDS = GAMES.map((g) => g.id) as [Game, ...Game[]];
export const gameOf = (id: Game) => GAMES.find((g) => g.id === id)!;

export const FANDOMS: { id: QuizTheme; name: string }[] = [
  { id: "harry-potter", name: "Harry Potter" },
  { id: "star-wars", name: "Star Wars" },
  { id: "marvel", name: "Marvel" },
  { id: "dc", name: "DC" },
  { id: "terra-media", name: "O Senhor dos Anéis" },
  { id: "westeros", name: "Game of Thrones" },
  { id: "stranger-things", name: "Stranger Things" },
  { id: "animes", name: "Animes" },
  { id: "nintendo", name: "Nintendo" },
  { id: "zumbis", name: "Resident Evil e The Last of Us" },
  { id: "animacoes", name: "Animações" },
  { id: "musicais", name: "Musicais" },
];
export const CATEGORIES: { id: "tudo" | Kind; name: string }[] = [
  { id: "tudo", name: "Tudo" },
  { id: "jogo", name: "Jogos" },
  { id: "serie", name: "Séries" },
  { id: "filme", name: "Filmes" },
];
/** What the person may choose before each game; the first one is the default. */
export function themesOf(game: Game): { id: string; name: string }[] {
  if (game === "duelo") return FANDOMS;
  if (game === "quiz") return [{ id: "todos", name: "Todos os universos" }];
  return CATEGORIES;
}
export const themeName = (game: Game, theme: string) =>
  themesOf(game).find((t) => t.id === theme)?.name ?? "";

export const QUESTIONS = 5;
export const WORTH = 200;
export const HINT_COST = 50;
export const MAX_SCORE = QUESTIONS * WORTH;

/** One question as stored on the server, with its answer. */
export type Question = {
  /** Identifies the content, so recent questions aren't repeated. */
  key: string;
  kind: Kind | null;
  text: string | null;
  cover: string | null;
  options: string[];
  /** Index of the right option; in "tempo", every index in the right order. */
  answer: number[];
  clues: string[];
  /** Clues shown for free. */
  open: number;
  /** Catalog title shown after answering. */
  title: string | null;
  /** "tempo": year of each option. */
  years: number[] | null;
};
/** What the player sees while answering. */
export type OpenQuestion = Pick<Question, "kind" | "text" | "cover" | "options"> & {
  clues: string[];
  hintsUsed: number;
  hintsLeft: number;
  worth: number;
};
export type Result = { pick: number[]; points: number };
/** An answered question, with everything revealed. */
export type Answered = Pick<Question, "kind" | "text" | "options" | "answer" | "title" | "years"> &
  Result;

export type RoundRow = {
  id: string;
  user_id: string;
  game: Game;
  theme: string;
  questions: Question[];
  results: Result[];
  step: number;
  hints: number;
  score: number;
  finished_at: string | null;
};
export type DuelView = {
  id: string;
  /** The other person. */
  rival: Person;
  game: Game;
  theme: string;
  state: "sua-vez" | "esperando" | "fim" | "recusado";
  mine: number | null;
  /** Null until both finished: the score doesn't tell the other how hard it is. */
  theirs: number | null;
  /** Your round, when there is one. */
  round: string | null;
};
export type Round = {
  id: string;
  game: Game;
  theme: string;
  step: number;
  score: number;
  finished: boolean;
  question: OpenQuestion | null;
  answered: Answered[];
};

const worth = (hints: number) => Math.max(WORTH - hints * HINT_COST, HINT_COST);
export const hintsLeft = (q: Question, used: number) => q.clues.length - q.open - used;

/** The round as its player may see it: answers only of what was already answered. */
export function viewRound(r: RoundRow): Round {
  const q = r.questions[r.step];
  return {
    id: r.id,
    game: r.game,
    theme: r.theme,
    step: r.step,
    score: r.score,
    finished: r.finished_at !== null,
    question: q
      ? {
          kind: q.kind,
          text: q.text,
          cover: q.cover,
          options: q.options,
          clues: q.clues.slice(0, q.open + r.hints),
          hintsUsed: r.hints,
          hintsLeft: hintsLeft(q, r.hints),
          worth: worth(r.hints),
        }
      : null,
    answered: r.results.map((res, i) => {
      const { kind, text, options, answer, title, years } = r.questions[i]!;
      return { kind, text, options, answer, title, years, ...res };
    }),
  };
}

/** Every option exactly once (tempo), or one of the options. */
export function validPick(q: Question, pick: number[]): boolean {
  return (
    pick.length === q.answer.length &&
    new Set(pick).size === pick.length &&
    pick.every((i) => Number.isInteger(i) && i >= 0 && i < q.options.length)
  );
}

/** Choosing: all or nothing, minus the hints. Ordering: a share for each one in its place. */
export function pointsOf(q: Question, pick: number[], hints: number): number {
  const right = pick.filter((p, i) => p === q.answer[i]).length;
  return Math.round((worth(hints) * right) / q.answer.length);
}

export type Ranked = { person: Person; points: number; games: number };
/** Week's ranking: the best round of each game counts, so playing more never lowers anyone. */
export function rank(
  rounds: { user_id: string; game: Game; score: number }[],
  people: Map<string, Person>,
): Ranked[] {
  const best = new Map<string, Map<Game, number>>();
  for (const r of rounds) {
    const mine = best.get(r.user_id) ?? new Map<Game, number>();
    mine.set(r.game, Math.max(mine.get(r.game) ?? 0, r.score));
    best.set(r.user_id, mine);
  }
  return [...best]
    .flatMap(([id, games]) => {
      const person = people.get(id);
      const points = [...games.values()].reduce((a, b) => a + b, 0);
      return person && points > 0 ? [{ person, points, games: games.size }] : [];
    })
    .sort(
      (a, b) =>
        b.points - a.points || a.person.display_name.localeCompare(b.person.display_name, "pt-BR"),
    );
}

/** Last Monday, 00:00 in Brasília (UTC−3). */
export function weekStart(now = new Date()): string {
  const local = new Date(now.getTime() - 3 * 3_600_000);
  const back = (local.getUTCDay() + 6) % 7;
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - back, 3),
  ).toISOString();
}

/** The part of a duel that depends on whose side you are. */
export function duelState(d: {
  mine: boolean;
  declined: boolean;
  opponentDone: boolean;
}): DuelView["state"] {
  if (d.opponentDone) return "fim";
  if (d.declined) return "recusado";
  return d.mine ? "esperando" : "sua-vez";
}

/** Which of the 24 squares of the poster are open: a few more for each hint, always the same ones. */
export const TILES = 24;
export function openTiles(seed: string, hints: number): Set<number> {
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const order = Array.from({ length: TILES }, (_, i) => i);
  for (let i = TILES - 1; i > 0; i--) {
    h = (h * 1_103_515_245 + 12_345) >>> 0;
    const j = Math.floor((h / 2 ** 32) * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return new Set(order.slice(0, 4 + hints * 4));
}
