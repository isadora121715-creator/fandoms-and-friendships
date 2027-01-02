type Kind = "jogo" | "serie" | "filme" | "livro";

/**
 * Words that give a genre away in Wikipedia and Wikidata texts, most specific first. The third
 * item limits a word to one kind ("plataforma" in a series is a streaming service).
 */
const WORDS: [string, RegExp, Kind?][] = [
  ["Super-heróis", /super[- ]?her[óo]/i],
  ["Anime", /\banimes?\b/i],
  ["Animação", /anima[çc][ãa]o|animad[ao]|animated/i],
  ["Terror", /terror|horror/i],
  ["Ficção científica", /ficção científica|science fiction/i],
  ["Pós-apocalíptico", /p[óo]s-apocal[íi]ptic|post-apocalyptic/i],
  ["Fantasia", /fantasia|fantasy/i],
  ["Sobrenatural", /sobrenatural|supernatural/i],
  ["RPG", /\bRPG\b|role-playing|interpretação de papéis/i, "jogo"],
  ["Roguelike", /rogue-?li[kt]e/i, "jogo"],
  ["Metroidvania", /metroidvania/i, "jogo"],
  ["Tiro", /tiro em (primeira|terceira)|\bshooter\b|jogos? eletrônicos? de tiro/i, "jogo"],
  ["Corrida", /corrida|racing/i, "jogo"],
  ["Estratégia", /estratégia|strategy/i, "jogo"],
  ["Simulação", /simula/i, "jogo"],
  ["Plataforma", /plataforma/i, "jogo"],
  ["Sobrevivência", /sobrevivência|survival/i, "jogo"],
  ["Crime", /policial|policiais|criminal|criminais|\bcrimes?\b/i],
  ["Suspense", /suspense|thriller/i],
  ["Mistério", /mistério|mystery/i],
  ["Espionagem", /espionagem|\bspy\b/i],
  ["Faroeste", /faroeste|\bwestern\b/i],
  ["Esportes", /esporte|esportiv|futebol/i],
  ["Musical", /\bmusica(l|is)\b/i],
  ["Documentário", /documentári/i],
  ["Biografia", /biográfic|cinebiografi/i],
  ["Médico", /(drama|série)s? médic|medical/i],
  ["Jurídico", /jurídic|legal drama/i],
  ["Juvenil", /juvenil|juvenis|adolescente|\bteen\b/i],
  ["Romance", /romântic|romance(?! (de|do|da|homônimo|gráfico|policial|literário)\b)/i],
  ["Ação", /(?<!\p{L})ação(?!\p{L})|\baction\b/iu],
  ["Aventura", /aventura|adventure/i],
  ["Comédia", /comédia|humor|comedy|sitcom/i],
  ["Histórico", /(drama|filme|ficção|série|séries)s? (de época|históric)/i],
  ["Drama", /(?<!\p{L})dramas?(?!\p{L})|dramátic/iu],
];

/** Genres a title may be filed under (also the ones only the original catalog uses). */
const GAMES_ONLY = ["Co-op", "Gestão", "Festa", "Relaxante", "Exploração"];
/** Genres only books are filed under. */
export const BOOK_GENRES = [
  "Romantasia",
  "Policial",
  "Literatura clássica",
  "Literatura brasileira",
  "Autobiografia",
  "Desenvolvimento pessoal",
  "Negócios",
  "Finanças",
  "Filosofia",
  "Religião",
  "História",
  "Young Adult",
  "New Adult",
  "LGBTQIA+",
  "Poesia",
  "HQs",
  "Mangás",
  "Graphic novels",
  "Light novels",
];
/** Genres that make no sense for a book. */
const NOT_BOOKS = ["Anime", "Animação", "Documentário", "Musical"];
export const SHELF_GENRES = [
  ...WORDS.map(([g]) => g),
  ...GAMES_ONLY,
  "Investigação",
  "Humor ácido",
  "Social",
  "Sátira",
  "Psicológico",
  "Distopia",
  "Fantasia sombria",
  ...BOOK_GENRES,
];

/** Genres that make sense for one kind, in alphabetical order. */
export function genresForKind(kind: Kind): string[] {
  const other = WORDS.filter(([, , only]) => only && only !== kind).map(([g]) => g);
  return SHELF_GENRES.filter(
    (g) =>
      !other.includes(g) &&
      (kind === "jogo" || !GAMES_ONLY.includes(g)) &&
      !(kind === "livro" ? NOT_BOOKS : BOOK_GENRES).includes(g),
  ).sort((a, b) => a.localeCompare(b, "pt"));
}

export function genresFrom(text: string, kind: Kind, max = 6): string[] {
  return WORDS.filter(([, re, only]) => (!only || only === kind) && re.test(text))
    .map(([g]) => g)
    .slice(0, max);
}
