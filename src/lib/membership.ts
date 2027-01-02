import type { Medal, Place } from "./competition";
import type { ScreenKind as Kind } from "./db";
import { dayOf } from "./universe";

/**
 * Rules of the Carteirinha Lorebox, without database access. Experience is worked out from what
 * the person has on Lorebox, so nothing extra is stored and undoing something takes its XP back.
 */
export const RANKS = [
  { from: 1, title: "Visitante", category: "Bronze", color: "#e0a06a" },
  { from: 6, title: "Frequentador", category: "Prata", color: "#d3dae3" },
  { from: 11, title: "Colecionador", category: "Gold", color: "#ffd23f" },
  { from: 21, title: "Especialista", category: "Platina", color: "#9fe6dd" },
  { from: 36, title: "Mestre da locadora", category: "Diamante", color: "#93cbff" },
  { from: 51, title: "Guardião do lore", category: "Ametista", color: "#cfa8ff" },
  { from: 76, title: "Lenda da locadora", category: "Lendária", color: "#ff9f8a" },
] as const;
export const MAX_LEVEL = 100;

/** XP needed to reach a level: the first step costs 100 and each one costs 20 more. */
export const xpFor = (level: number) => 100 * (level - 1) + 10 * (level - 1) * (level - 2);

export function levelOf(xp: number) {
  let level = 1;
  while (level < MAX_LEVEL && xp >= xpFor(level + 1)) level++;
  const next = level < MAX_LEVEL ? xpFor(level + 1) : null;
  const start = xpFor(level);
  return {
    level,
    rank: RANKS.filter((r) => level >= r.from).at(-1)!,
    /** XP still missing for the next level, or null at the top. */
    missing: next === null ? null : next - xp,
    progress: next === null ? 1 : (xp - start) / (next - start),
  };
}

/** What the server reads about the person. `at` lists hold creation times. */
export type Facts = {
  library: { status: string | null; rating: number | null; kind: Kind; genres: string[] }[];
  episodes: number;
  /** Lists with at least LIST_MIN titles. */
  lists: string[];
  tierLists: string[];
  posts: string[];
  reviews: string[];
  comments: string[];
  medals: Pick<Medal, "place">[];
};
export const LIST_MIN = 3;

/** Only this many a day count, so XP comes from taking part and not from repeating. */
export function capped(times: string[], perDay: number): number {
  const days = new Map<string, number>();
  for (const t of times) days.set(dayOf(t), (days.get(dayOf(t)) ?? 0) + 1);
  return [...days.values()].reduce((sum, n) => sum + Math.min(n, perDay), 0);
}

const MEDAL_XP: Record<Place, number> = { 1: 100, 2: 60, 3: 30 };
export type Source = { label: string; each: string; n: number; xp: number };
export type Challenge = { name: string; goal: string; n: number; target: number; xp: number };
export type Membership = { xp: number; sources: Source[]; challenges: Challenge[] };

export function membershipOf(f: Facts): Membership {
  const done = (kind: Kind) =>
    f.library.filter(
      (l) => l.kind === kind && (l.status === "Assistido" || l.status === "Concluído"),
    ).length;
  const films = done("filme");
  const series = done("serie");
  const games = done("jogo");
  const started = f.library.filter((l) => l.status && !l.status.startsWith("Quero"));
  const genres = new Set(started.flatMap((l) => l.genres)).size;
  const count = {
    rated: f.library.filter((l) => l.rating != null).length,
    lists: capped(f.lists, 3),
    tiers: capped(f.tierLists, 3),
    reviews: capped(f.reviews, 5),
    posts: capped(f.posts, 5),
    comments: capped(f.comments, 10),
  };
  const source = (label: string, n: number, xp: number): Source => ({
    label,
    each: `${xp} XP cada`,
    n,
    xp: n * xp,
  });

  const goal = (name: string, text: string, n: number, target: number, xp: number): Challenge => ({
    name,
    goal: text,
    n: Math.min(n, target),
    target,
    xp,
  });
  const challenges = [
    goal("Primeira locação", "Conclua um título", films + series + games, 1, 50),
    goal(
      "Combo da locadora",
      "Conclua um filme, uma série e um jogo",
      [films, series, games].filter(Boolean).length,
      3,
      100,
    ),
    goal("Rolo de filme", "Assista a 25 filmes", films, 25, 200),
    goal("Maratona", "Marque 100 episódios", f.episodes, 100, 200),
    goal("Último episódio", "Termine 5 séries", series, 5, 200),
    goal("Fim de jogo", "Conclua 10 jogos", games, 10, 200),
    goal("De corredor em corredor", "Explore 15 gêneros", genres, 15, 200),
    goal("Curadoria", `Crie 3 listas com ${LIST_MIN} títulos ou mais`, count.lists, 3, 150),
    goal("Ordem na estante", "Crie 3 tier lists", count.tiers, 3, 150),
    goal("Crítica da casa", "Escreva 10 resenhas", count.reviews, 10, 250),
    goal("Papo de balcão", "Faça 25 comentários", count.comments, 25, 200),
    goal("No pódio", "Ganhe uma medalha na competição do mês", f.medals.length, 1, 200),
  ];
  const won = challenges.filter((c) => c.n >= c.target);
  const sources: Source[] = [
    source("Filmes assistidos", films, 30),
    source("Séries terminadas", series, 50),
    source("Jogos concluídos", games, 50),
    source("Episódios marcados", f.episodes, 3),
    source("Gêneros explorados", genres, 40),
    source("Notas dadas", count.rated, 5),
    source("Listas criadas", count.lists, 40),
    source("Tier lists criadas", count.tiers, 40),
    source("Resenhas", count.reviews, 40),
    source("Publicações", count.posts, 15),
    source("Comentários", count.comments, 10),
    {
      label: "Medalhas",
      each: "100, 60 ou 30 XP",
      n: f.medals.length,
      xp: f.medals.reduce((sum, m) => sum + MEDAL_XP[m.place], 0),
    },
    {
      label: "Desafios concluídos",
      each: "50 a 250 XP",
      n: won.length,
      xp: won.reduce((sum, c) => sum + c.xp, 0),
    },
  ];
  return { xp: sources.reduce((sum, s) => sum + s.xp, 0), sources, challenges };
}
