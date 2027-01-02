import { z } from "zod";
import type { LibEntry, Title } from "./db";
import { isDone, isWish } from "./universe";

/** The store clerk: who they are, what they ask, and how they choose. No database access. */
export const SKINS = ["#f6d7c3", "#e8b897", "#cf9468", "#a86d45", "#7c4a2d", "#4f2e1d"];
export const HAIR_COLORS = ["#1d1a1a", "#5a3522", "#b5652a", "#e4b95c", "#9a9a9f", "#d2477f"];
export const HAIRS = {
  curto: "Curto",
  longo: "Longo",
  cacheado: "Cacheado",
  black: "Black power",
  coque: "Coque",
  moicano: "Moicano",
  careca: "Careca",
} as const;
export const EXTRAS = { oculos: "Óculos", bone: "Boné", fone: "Fones", barba: "Barba" } as const;
export const TONES = { animado: "Animado", calmo: "Calmo", ironico: "Irônico" } as const;
export type Hair = keyof typeof HAIRS;
export type Extra = keyof typeof EXTRAS;
export type Tone = keyof typeof TONES;
const keys = <T extends object>(o: T) =>
  Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

export const clerkSchema = z.object({
  name: z.string().trim().max(24),
  tone: z.enum(keys(TONES)),
  skin: z
    .number()
    .int()
    .min(0)
    .max(SKINS.length - 1),
  hair: z.enum(keys(HAIRS)),
  hairColor: z
    .number()
    .int()
    .min(0)
    .max(HAIR_COLORS.length - 1),
  extras: z.array(z.enum(keys(EXTRAS))).max(4),
  /** Streaming services the person has, so the clerk asks only once. */
  services: z.array(z.string().max(60)).max(20),
});
export type ClerkProfile = z.infer<typeof clerkSchema>;
export const DEFAULT_CLERK: ClerkProfile = {
  name: "",
  tone: "animado",
  skin: 2,
  hair: "curto",
  hairColor: 0,
  extras: ["bone"],
  services: [],
};
export function readClerk(raw: unknown): ClerkProfile {
  const r = clerkSchema.safeParse(raw);
  return r.success ? r.data : DEFAULT_CLERK;
}

/** What the clerk says at each moment, in their own way. */
export const LINES: Record<Tone, { hello: string; tip: string; again: string; none: string }> = {
  animado: {
    hello: "Oi! Que bom te ver por aqui! Vamos achar algo incrível para hoje?",
    tip: "Achei! Esse aqui é a sua cara!",
    again: "Sem problema, tenho mais! Olha este!",
    none: "Puxa, nada bateu com tudo isso. Vamos mudar uma resposta?",
  },
  calmo: {
    hello: "Olá. Fique à vontade. Se quiser, ajudo a escolher com calma.",
    tip: "Pensei neste para você.",
    again: "Tudo bem. Que tal este?",
    none: "Não encontrei nada com essas respostas. Podemos mudar uma delas.",
  },
  ironico: {
    hello: "Deixa eu adivinhar: quarenta minutos escolhendo e nada? Eu resolvo.",
    tip: "De nada. É este.",
    again: "Exigente, hein? Então vai este.",
    none: "Com essas exigências, nem na prateleira dos fundos. Tenta mudar uma.",
  },
};

export type Answers = {
  time?: "pouco" | "filme" | "noite";
  mood?: "divertido" | "emocionante";
  company?: "sozinho" | "junto";
  length?: "curto" | "longo";
  platform?: string;
  services?: string[];
  novelty?: "novo" | "favorito";
};
export type QuestionId = keyof Answers;
export type Question = {
  id: QuestionId;
  ask: string;
  options: { value: string; label: string }[];
  many?: boolean;
};

const PLATFORM = "Plataforma de referência: ";
const SERVICE = "Onde assistir: ";
export const platformOf = (t: Title) =>
  t.info.startsWith(PLATFORM) ? t.info.slice(PLATFORM.length) : null;
export const serviceOf = (t: Title) =>
  t.info.startsWith(SERVICE) ? t.info.slice(SERVICE.length) : null;
const distinct = (titles: Title[], of: (t: Title) => string | null) =>
  [...new Set(titles.flatMap((t) => of(t) ?? []))]
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map((value) => ({ value, label: value }));

/** Only the questions that can change the answer for what is on the shelves in view. */
export function questionsFor(pool: Title[]): Question[] {
  const kinds = new Set(pool.map((t) => t.kind));
  // The catalog doesn't know running times: length only tells kinds and types of game apart.
  const lengths = kinds.size > 1 || kinds.has("jogo");
  const onlyBooks = kinds.size === 1 && kinds.has("livro");
  const platforms = distinct(pool, platformOf);
  const services = distinct(pool, serviceOf);
  const list: (Question | false)[] = [
    lengths && {
      id: "time",
      ask: "Quanto tempo você tem disponível hoje?",
      options: [
        { value: "pouco", label: "Menos de 1 hora" },
        { value: "filme", label: "Umas 2 horas" },
        { value: "noite", label: "O dia todo" },
      ],
    },
    {
      id: "mood",
      ask: "Está procurando algo divertido ou emocionante?",
      options: [
        { value: "divertido", label: "Divertido" },
        { value: "emocionante", label: "Emocionante" },
      ],
    },
    !onlyBooks && {
      id: "company",
      ask: kinds.has("jogo")
        ? "Vai ser só você ou tem companhia?"
        : "Quer assistir sozinho ou acompanhado?",
      options: [
        { value: "sozinho", label: "Só eu" },
        { value: "junto", label: "Com companhia" },
      ],
    },
    lengths && {
      id: "length",
      ask: "Prefere algo curto ou uma história longa?",
      options: [
        { value: "curto", label: "Algo curto" },
        { value: "longo", label: "História longa" },
      ],
    },
    platforms.length > 1 && {
      id: "platform",
      ask: "Em qual plataforma deseja jogar?",
      options: platforms,
    },
    services.length > 1 && {
      id: "services",
      ask: "Quais serviços de streaming você tem?",
      options: services,
      many: true,
    },
    {
      id: "novelty",
      ask: "Quer descobrir algo novo ou revisitar um favorito?",
      options: [
        { value: "novo", label: "Descobrir algo novo" },
        { value: "favorito", label: "Revisitar um favorito" },
      ],
    },
  ];
  return list.filter((q) => !!q);
}

const QUICK = ["Corrida", "Festa", "Esportes", "Co-op", "Roguelike", "Plataforma", "Tiro"];
const LONG = [
  "RPG",
  "Estratégia",
  "Simulação",
  "Gestão",
  "Exploração",
  "Sobrevivência",
  "Aventura",
];
const MOOD = {
  divertido: [
    "Comédia",
    "Animação",
    "Musical",
    "Festa",
    "Humor ácido",
    "Sátira",
    "Co-op",
    "Relaxante",
    "Plataforma",
    "Corrida",
    "Esportes",
    "Juvenil",
  ],
  emocionante: [
    "Drama",
    "Suspense",
    "Ação",
    "Terror",
    "Romance",
    "Biografia",
    "Histórico",
    "Ficção científica",
    "Crime",
    "Mistério",
    "Tiro",
    "Sobrevivência",
    "Psicológico",
    "Espionagem",
    "Policial",
    "Distopia",
  ],
};
const COMPANY = {
  sozinho: [
    "RPG",
    "Suspense",
    "Mistério",
    "Drama",
    "Psicológico",
    "Exploração",
    "Relaxante",
    "Metroidvania",
    "Gestão",
    "Simulação",
    "Investigação",
    "Documentário",
  ],
  junto: [
    "Co-op",
    "Festa",
    "Comédia",
    "Animação",
    "Esportes",
    "Corrida",
    "Musical",
    "Aventura",
    "Super-heróis",
    "Terror",
    "Ação",
  ],
};
const other = {
  divertido: "emocionante",
  emocionante: "divertido",
  sozinho: "junto",
  junto: "sozinho",
} as const;

type Length = "episodio" | "filme" | "partida" | "campanha" | "leitura";
function lengthOf(t: Title): Length {
  if (t.kind === "filme") return "filme";
  if (t.kind === "serie") return "episodio";
  if (t.kind === "livro") return "leitura";
  const n = (list: string[]) => t.genres.filter((g) => list.includes(g)).length;
  return n(QUICK) > n(LONG) ? "partida" : "campanha";
}
const TIME: Record<NonNullable<Answers["time"]>, Record<Length, number>> = {
  pouco: { episodio: 3, partida: 3, campanha: -2, filme: -5, leitura: 1 },
  filme: { filme: 3, episodio: 1, partida: 1, campanha: 0, leitura: 1 },
  noite: { campanha: 3, episodio: 2, filme: 1, partida: 0, leitura: 2 },
};
const LENGTH: Record<NonNullable<Answers["length"]>, Record<Length, number>> = {
  curto: { filme: 3, partida: 3, episodio: -3, campanha: -4, leitura: -3 },
  longo: { episodio: 3, campanha: 3, filme: -4, partida: -3, leitura: 3 },
};
const FITS: Record<Length, string> = {
  episodio: "dá para ver um episódio por vez",
  filme: "começa e termina hoje",
  partida: "tem partidas rápidas",
  campanha: "rende uma campanha longa",
  leitura: "dá para ler aos poucos",
};

/** Genres of what the person finished, liked or favourited, with how much they weigh (0–1). */
export function tasteOf(lib: LibEntry[]): Map<string, number> {
  const n = new Map<string, number>();
  for (const e of lib) {
    const rating = Number(e.rating ?? 0);
    const w = e.favorite ? 3 : rating >= 4 ? 2 : rating > 0 && rating <= 2 ? -1 : isDone(e) ? 1 : 0;
    if (w) for (const g of e.titles?.genres ?? []) n.set(g, (n.get(g) ?? 0) + w);
  }
  const max = Math.max(1, ...n.values());
  return new Map([...n].map(([g, w]) => [g, w / max]));
}

export type Tip = { title: Title; score: number; reasons: string[] };
/** Everything that suits the answers, best first, each with the reasons to say out loud. */
export function recommend(pool: Title[], a: Answers, lib: LibEntry[]): Tip[] {
  const mine = new Map(lib.map((e) => [e.title_id, e]));
  const taste = tasteOf(lib);
  const tips = pool.flatMap((title): Tip[] => {
    const e = mine.get(title.id);
    const loved = !!e && (!!e.favorite || Number(e.rating ?? 0) >= 4);
    if (a.novelty === "novo" && e && !isWish(e)) return [];
    if (a.novelty === "favorito" && !loved) return [];
    if (e?.status === "Abandonado" && !loved) return [];
    let score = 0;
    const reasons: string[] = [];

    if (a.platform && title.kind === "jogo") {
      if (platformOf(title) !== a.platform && e?.platform !== a.platform) return [];
      reasons.push(`está na prateleira de ${a.platform}`);
    } else if (a.platform) score -= 3; // they talked about playing
    const service = serviceOf(title);
    if (a.services?.length && title.kind === "serie") {
      if (service && !a.services.includes(service)) return [];
      if (service) {
        score += 2;
        reasons.push(`passa em ${service}`);
      }
    }

    const length = lengthOf(title);
    const time = a.time ? TIME[a.time][length] : 0;
    const size = a.length ? LENGTH[a.length][length] : 0;
    score += time + size;
    if (time + size >= 2) reasons.push(FITS[length]);

    const weigh = (yes: string[], no: string[]) => {
      const hits = title.genres.filter((g) => yes.includes(g));
      const misses = title.genres.filter((g) => no.includes(g) && !yes.includes(g));
      // A second matching genre counts for less: it must not outweigh the time available.
      score += (hits.length ? 2 : 0) + (hits.length > 1 ? 1 : 0) - Math.min(misses.length, 2);
      return misses.length ? undefined : hits[0]; // said out loud only when it's all true
    };
    if (a.mood) {
      const g = weigh(MOOD[a.mood], MOOD[other[a.mood]]);
      if (g) reasons.push(`é ${a.mood}, com ${g.toLowerCase()}`);
    }
    if (a.company) {
      const g = weigh(COMPANY[a.company], COMPANY[other[a.company]]);
      if (g)
        reasons.push(
          a.company === "junto" ? "funciona bem em grupo" : "combina com um tempo só seu",
        );
    }

    const liked = [...title.genres].sort((x, y) => (taste.get(y) ?? 0) - (taste.get(x) ?? 0))[0];
    const affinity = liked ? (taste.get(liked) ?? 0) : 0;
    score += affinity * 2;
    if (e && isWish(e)) {
      score += 1.5;
      reasons.unshift("já estava na sua fila");
    } else if (a.novelty === "favorito" && e) {
      reasons.unshift(
        e.favorite
          ? "é um dos seus favoritos"
          : `você deu ${Number(e.rating).toLocaleString("pt-BR")} estrelas`,
      );
    } else if (liked && affinity >= 0.5) reasons.push(`você gosta de ${liked.toLowerCase()}`);
    // Without an answer about it, what was already finished only comes up when little else does.
    if (!a.novelty && e && isDone(e)) score -= 3;
    return [{ title, score, reasons }];
  });
  return tips.sort((x, y) => y.score - x.score);
}

const NEAR = 2.5;
const TOP = 8;
/** One of the best not shown yet: a little chance, so the clerk isn't always the same. */
export function pickTip(tips: Tip[], shown: string[], random = Math.random): Tip | null {
  const left = tips.filter((t) => !shown.includes(t.title.id));
  const best = left[0];
  if (!best) return null;
  const near = left.filter((t) => t.score >= best.score - NEAR).slice(0, TOP);
  return near[Math.floor(random() * near.length)] ?? best;
}

/** "Escolhi porque x, y e z." */
export function because(reasons: string[]): string {
  const r = [...new Set(reasons)].slice(0, 3);
  if (!r.length) return "";
  const last = r.pop()!;
  return `Escolhi porque ${r.length ? `${r.join(", ")} e ${last}` : last}.`;
}
