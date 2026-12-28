import type { Title } from "@/lib/db";

/** Year on the "Lançamentos" shelf. The data below was collected for it. */
export const RELEASE_YEAR = 2026;
export const RELEASES_SHELF = "Lançamentos";

export type NewSeason = { season: number; date: string };
export type Seasons = Record<string, NewSeason>;

/** Latest season that started in RELEASE_YEAR, for series of the original catalog (TVMaze). */
export const NEW_SEASONS: Seasons = {
  "the-bear": { season: 5, date: "2026-05-05" },
  bridgerton: { season: 4, date: "2026-01-29" },
  "the-boys": { season: 5, date: "2026-04-08" },
  invencivel: { season: 4, date: "2026-03-18" },
  reacher: { season: 4, date: "2026-08-12" },
  "o-senhor-dos-aneis-os-aneis-de-poder": { season: 3, date: "2026-11-11" },
  "percy-jackson-e-os-olimpianos": { season: 3, date: "2026-11-20" },
  "a-casa-do-dragao": { season: 3, date: "2026-06-21" },
  euphoria: { season: 3, date: "2026-04-12" },
  silo: { season: 3, date: "2026-07-03" },
  "for-all-mankind": { season: 5, date: "2026-03-27" },
  "ted-lasso": { season: 4, date: "2026-08-05" },
  "slow-horses": { season: 6, date: "2026-09-16" },
  "tulsa-king": { season: 4, date: "2026-10-16" },
  lioness: { season: 3, date: "2026-08-02" },
  "star-trek-strange-new-worlds": { season: 4, date: "2026-07-23" },
  "os-outros": { season: 3, date: "2026-04-09" },
  "one-piece": { season: 2, date: "2026-03-10" },
  "jujutsu-kaisen": { season: 3, date: "2026-01-08" },
  "only-murders-in-the-building": { season: 6, date: "2026-12-08" },
  "helluva-boss": { season: 3, date: "2026-10-14" },
  "the-body": { season: 1, date: "2026-11-11" },
  yellowjackets: { season: 4, date: "2026-11-20" },
  "the-pitt": { season: 2, date: "2026-01-08" },
  "falando-a-real": { season: 3, date: "2026-01-28" },
  "frieren-alem-do-fim-da-jornada": { season: 2, date: "2026-01-16" },
};

/** First release of the titles in releases-data.ts, to put the latest ones first. */
export const RELEASE_DATES: Record<string, string> = {
  "grand-theft-auto-vi": "2026-11-19",
  "a-odisseia": "2026-07-06",
  "homem-aranha-um-novo-dia": "2026-07-29",
  "vingadores-doutor-destino": "2026-12-14",
  "toy-story-5": "2026-06-09",
  "super-mario-galaxy-o-filme": "2026-04-01",
  "devoradores-de-estrelas": "2026-03-18",
  michael: "2026-04-10",
  "backrooms-um-nao-lugar": "2026-05-07",
  "minions-monstros": "2026-06-24",
  "duna-parte-3": "2026-12-02",
  "dia-d": "2026-06-10",
  "supergirl-2026": "2026-06-22",
  "o-diabo-veste-prada-2": "2026-04-20",
  "cara-de-um-focinho-de-outro": "2026-02-28",
  "o-morro-dos-ventos-uivantes-2026": "2026-02-12",
  "mortal-kombat-ii": "2026-04-27",
  "angry-birds-3-o-filme": "2026-12-23",
  digger: "2026-10-01",
  "star-wars-o-mandaloriano-e-grogu": "2026-05-14",
  "panico-7": "2026-02-25",
  "jogos-vorazes-amanhecer-na-colheita": "2026-10-28",
  "moana-2026": "2026-07-08",
  "o-gatola-da-cartola-2026": "2026-10-25",
  "mestres-do-universo-2026": "2026-05-18",
  "cara-de-barro": "2026-10-13",
  "a-noiva": "2026-02-26",
  socorro: "2026-01-29",
  "o-drama": "2026-03-17",
  "coyote-vs-acme": "2026-07-25",
  "resident-evil-2026": "2026-09-15",
  "as-ovelhas-detetives": "2026-05-07",
  "todo-mundo-em-panico-2026": "2026-06-04",
  "um-cabra-bom-de-bola": "2026-02-13",
  "enfeiticadas-bem-vindos-a-hexe": "2026-11-12",
  "da-magia-a-seducao-feitico-de-amor": "2026-08-26",
  "maldicao-da-mumia": "2026-04-09",
  "a-ilha-esquecida": "2026-04-15",
  "o-bosque-selvagem": "2026-10-22",
  "outra-mamae": "2026-10-08",
  "justica-artificial": "2026-01-22",
  "entrando-numa-grande-fria": "2026-11-25",
  "street-fighter-2026": "2026-10-12",
  hytale: "2026-01-13",
  "resident-evil-requiem": "2026-02-27",
  pragmata: "2026-04-17",
  "007-first-light": "2026-05-27",
  "call-of-duty-modern-warfare-4": "2026-10-23",
  "crimson-desert": "2026-03-19",
  "forza-horizon-6": "2026-05-15",
  "marvel-s-wolverine": "2026-09-15",
  "tomodachi-life-living-the-dream": "2026-04-16",
  "assassin-s-creed-black-flag-resynced": "2026-07-09",
  "the-legend-of-zelda-ocarina-of-time-2026": "2026-11-05",
  "pokemon-pokopia": "2026-03-05",
  reanimal: "2026-02-13",
  "ace-combat-8-wings-of-theve": "2026-10-02",
  "the-blood-of-dawnwalker": "2026-09-03",
  "onimusha-way-of-the-sword": "2026-09-04",
  "nioh-3": "2026-02-06",
  "subnautica-2": "2026-05-14",
  "lego-batman-legacy-of-the-dark-knight": "2026-05-22",
  "ea-sports-fc-27": "2026-09-25",
  "silent-hill-townfall": "2026-09-24",
  "control-resonant": "2026-09-24",
  "marathon-2026": "2026-03-01",
  "gears-of-war-e-day": "2026-10-06",
  "god-of-war-sons-of-sparta": "2026-02-12",
  "harry-potter": "2026-12-25",
  "o-cavaleiro-dos-sete-reinos": "2026-01-18",
  "blade-runner-2099": "2026-11-25",
  magnum: "2026-01-27",
  visionquest: "2026-10-13",
  lanterns: "2026-08-16",
  "spider-noir": "2026-05-25",
  "avatar-os-sete-refugios": "2026-10-09",
  "o-segredo-de-widow-s-bay": "2026-04-29",
  "off-campus-amores-improvaveis": "2026-05-13",
  "a-leste-do-eden": "2026-10-01",
  "stranger-things-historias-de-85": "2026-04-23",
  "stuart-nao-consegue-salvar-o-universo": "2026-07-23",
  "crystal-lake": "2026-10-15",
  "jovem-sherlock": "2026-03-04",
  "os-testamentos": "2026-04-08",
  "the-beauty": "2026-01-21",
  "star-wars-maul-lorde-das-sombras": "2026-04-06",
  "margo-esta-em-apuros": "2026-04-15",
  "cabo-do-medo": "2026-06-05",
  "a-imperatriz-se-casou-novamente": "2026-11-04",
  "scarpetta-medica-legista": "2026-03-11",
  "apenas-um-show-as-fitas-perdidas": "2026-05-11",
  "sterling-point": "2026-08-05",
  "love-story": "2026-02-12",
  "algo-horrivel-vai-acontecer": "2026-01-01",
  "star-detective-pretty-cure": "2026-02-01",
  rooster: "2026-03-08",
  "among-us": "2026-06-05",
  "o-roubo": "2026-01-21",
  "emergencia-radioativa": "2026-03-17",
  "dragon-ball-super-beerus": "2026-10-11",
  "o-submarino-do-jim": "2026-01-11",
  "treasure-island": "2026-10-11",
};

/** When a title came out this year ("" if only the year is known), or null if it didn't. */
export function releaseDate(t: Title, seasons: Seasons = NEW_SEASONS): string | null {
  const season = t.kind === "serie" ? seasons[t.id]?.date : undefined;
  return season ?? RELEASE_DATES[t.id] ?? (t.year === RELEASE_YEAR ? "" : null);
}

/** This year's titles, latest first. */
export function releasesOf(titles: Title[], seasons: Seasons = NEW_SEASONS): Title[] {
  return titles
    .map((t) => ({ t, date: releaseDate(t, seasons) }))
    .filter((r): r is { t: Title; date: string } => r.date !== null)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((r) => r.t);
}

/** Badge of a series on the shelf: a new season of an older one, or a brand-new series. */
export function seasonBadge(t: Title, seasons: Seasons = NEW_SEASONS): string | null {
  if (t.kind !== "serie") return null;
  const s = seasons[t.id];
  if (s && s.season > 1) return `Nova temporada · T${s.season}`;
  return releaseDate(t, seasons) === null ? null : "Série nova";
}

/** Musicals added after the first import (musicals-data.ts); lets the app notice they are missing. */
export const MUSICAL_IDS = [
  "la-la-land-cantando-estacoes",
  "o-rei-do-show",
  "mamma-mia-o-filme",
  "mamma-mia-la-vamos-nos-de-novo",
  "os-miseraveis",
  "chicago",
  "moulin-rouge-amor-em-vermelho",
  "grease-nos-tempos-da-brilhantina",
  "a-novica-rebelde",
  "o-magico-de-oz",
  "mary-poppins",
  "cantando-na-chuva",
  "hairspray-em-busca-da-fama",
  "high-school-musical",
  "camp-rock",
  "frozen-uma-aventura-congelante",
  "moana-um-mar-de-aventuras",
  "encanto",
  "bohemian-rhapsody",
  "rocketman",
  "nasce-uma-estrela",
  "sweeney-todd-o-barbeiro-demoniaco-da-rua-fleet",
  "o-fantasma-da-opera",
  "amor-sublime-amor",
  "wonka",
  "dreamgirls-em-busca-de-um-sonho",
  "tick-tick-boom",
  "wicked-parte-2",
  "guerreiras-do-k-pop",
  "a-bela-e-a-fera",
  "smash",
  "crazy-ex-girlfriend",
  "zoey-e-a-sua-fantastica-playlist",
  "schmigadoon",
  "galavant",
  "julie-and-the-phantoms",
  "rebelde",
  "violetta",
  "sou-luna",
  "hannah-montana",
  "brilhante-victoria",
  "big-time-rush",
  "nashville",
  "empire-fama-e-poder",
  "grease-rise-of-the-pink-ladies",
  "hazbin-hotel",
  "the-get-down",
];
