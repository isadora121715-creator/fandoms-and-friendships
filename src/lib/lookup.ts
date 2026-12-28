/**
 * Title lookups that run in the visitor's browser (TVMaze, Wikipedia and Wikidata all allow
 * cross-origin requests). Doing them here instead of on the server avoids the rate limits these
 * services apply to shared cloud servers, which made episodes, characters and cast fail.
 */
import { genresFrom } from "./genres";

export type Kind = "jogo" | "serie" | "filme";
type T = { name: string; kind: Kind; year: number };

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
const same = (a: string, b: string) => slugify(a) === slugify(b);
const cleanName = (t: string) => t.replace(/\s*\([^)]*\)\s*$/, "").trim();
const yearFrom = (s?: string) => Number(s?.match(/\b(19[2-9]\d|20[0-3]\d)\b/)?.[1] ?? 0);

const RE = {
  pt: {
    jogo: /jogo|\bgame\b|videogame/i,
    serie: /série|seriado|minissérie|programa de televisão|telenovela|websérie|anime/i,
    filme: /\bfilme|longa-metragem/i,
  },
  en: {
    jogo: /video game|game\b/i,
    serie:
      /television series|tv series|web series|anime|sitcom|miniseries|drama series|animated series/i,
    filme: /\bfilm\b|movie/i,
  },
} as const;
const HINT = {
  pt: { jogo: "jogo eletrônico", serie: "série", filme: "filme" },
  en: { jogo: "video game", serie: "TV series", filme: "film" },
} as const;

async function json<R>(url: string): Promise<R> {
  // Browsers identify themselves; on the server Wikipedia asks for a User-Agent.
  const res = await fetch(
    url,
    typeof window === "undefined" ? { headers: { "User-Agent": "LoreboxCatalog/1.0" } } : {},
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as R;
}

type WikiPage = {
  title: string;
  index?: number;
  description?: string;
  pageprops?: { disambiguation?: string; wikibase_item?: string };
  thumbnail?: { source: string };
  langlinks?: { title: string }[];
  templates?: { title: string }[];
};

async function wiki(host: "pt" | "en", params: Record<string, string>) {
  const u = new URL(`https://${host}.wikipedia.org/w/api.php`);
  Object.entries({ format: "json", formatversion: "2", origin: "*", ...params }).forEach(([k, v]) =>
    u.searchParams.set(k, v),
  );
  return (await json<{ query?: { pages?: WikiPage[] } }>(u.toString())).query?.pages ?? [];
}

/**
 * Best Wikipedia page for a title: same name (ignoring "(filme)" etc.), right kind and year.
 * With `loose`, falls back to the top search result of the right kind — needed when the
 * Portuguese article uses the original name (e.g. "Wandinha" lives at "Wednesday").
 */
async function findPage(host: "pt" | "en", t: T, loose = false) {
  const pages = (
    await wiki(host, {
      action: "query",
      generator: "search",
      gsrsearch: `${t.name} ${HINT[host][t.kind]}`,
      gsrlimit: "8",
      prop: "description|pageprops|pageimages|langlinks",
      ppprop: "disambiguation|wikibase_item",
      pilicense: "any",
      piprop: "thumbnail",
      pithumbsize: "500",
      lllang: "en",
    })
  )
    .filter(
      (p) =>
        !p.pageprops?.disambiguation &&
        // kind from the short description, or from the title's "(série de televisão)" / "(filme)"
        (RE[host][t.kind].test(p.description ?? "") ||
          RE[host][t.kind].test(p.title.match(/\(([^)]*)\)\s*$/)?.[1] ?? "")),
    )
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const norm = slugify(t.name);
  const short = slugify(t.name.split(":")[0]!);
  const pageYear = (p: WikiPage) =>
    yearFrom(p.description) || yearFrom(p.title.match(/\(([^)]*)\)\s*$/)?.[1]);
  // A page whose year contradicts ours is never the same work (e.g. "Duna (1984)" for 2021).
  const candidates = pages.filter(
    (p) => !t.year || !pageYear(p) || Math.abs(pageYear(p) - t.year) <= 1,
  );
  const named = (n: string) => candidates.find((p) => slugify(cleanName(p.title)) === n);
  return (
    named(norm) ??
    named(short) ??
    candidates.find((p) => slugify(cleanName(p.title)).startsWith(norm)) ??
    // Portuguese article under the original name ("Interstellar", "Prisoners", "Wednesday"):
    // with a known year, only a page of exactly that year counts.
    (loose
      ? ((t.year ? candidates.find((p) => pageYear(p) === t.year) : candidates[0]) ?? null)
      : null)
  );
}

// ---- series: TVMaze -------------------------------------------------------------------

type TvShow = {
  id: number;
  name: string;
  premiered: string | null;
  image: { medium: string } | null;
};

async function tvmazeShow(name: string, year: number) {
  const list = await json<{ show: TvShow }[]>(
    `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(name)}`,
  );
  const shows = list.map((r) => r.show).filter((s) => same(s.name, name));
  return (
    (year ? shows.find((s) => Number(s.premiered?.slice(0, 4)) === year) : undefined) ??
    shows.find((s) => s.image) ??
    shows[0] ??
    null
  );
}

/** TVMaze show of one of our series; Portuguese names are retried via the English Wikipedia title. */
export async function findShow(t: { name: string; year: number }): Promise<TvShow | null> {
  const direct = await tvmazeShow(t.name, t.year).catch(() => null);
  if (direct) return direct;
  // Loose match is safe here: TVMaze must still have a show with exactly the English name.
  const pt = await findPage("pt", { ...t, kind: "serie" }, true).catch(() => null);
  const en = pt?.langlinks?.[0]?.title;
  if (en && !same(cleanName(en), t.name))
    return tvmazeShow(cleanName(en), t.year).catch(() => null);
  return null;
}

// ---- covers ---------------------------------------------------------------------------

/** Cover image: TVMaze poster for series, else the Wikipedia infobox image (English first). */
export async function findCoverInBrowser(t: T): Promise<string | null> {
  if (t.kind === "serie") {
    const s = await findShow(t);
    if (s?.image) return s.image.medium;
  }
  const pt = await findPage("pt", t).catch(() => null);
  const enTitle = pt?.langlinks?.[0]?.title;
  if (enTitle) {
    const [en] = await wiki("en", {
      action: "query",
      titles: enTitle,
      redirects: "1",
      prop: "pageimages",
      pilicense: "any",
      piprop: "thumbnail",
      pithumbsize: "500",
    }).catch(() => [] as WikiPage[]);
    if (en?.thumbnail) return en.thumbnail.source.split("?")[0]!;
  }
  if (pt?.thumbnail) return pt.thumbnail.source.split("?")[0]!;
  const en = await findPage("en", t).catch(() => null);
  return en?.thumbnail?.source.split("?")[0] ?? null;
}

// ---- films: cast from Wikidata ----------------------------------------------------------

export type FilmCastMember = { actor: string; character: string | null; image: string | null };

type WdEntity = {
  labels?: Record<string, { value: string }>;
  claims?: Record<
    string,
    {
      mainsnak: { datavalue?: { value: unknown } };
      qualifiers?: Record<string, { datavalue?: { value: unknown } }[]>;
    }[]
  >;
};

async function wikidata(params: Record<string, string>) {
  const u = new URL("https://www.wikidata.org/w/api.php");
  Object.entries({ format: "json", origin: "*", ...params }).forEach(([k, v]) =>
    u.searchParams.set(k, v),
  );
  return (await json<{ entities: Record<string, WdEntity> }>(u.toString())).entities;
}

/** Main cast of a film: actor, role and photo (Wikimedia Commons). */
export async function findFilmCast(t: { name: string; year: number }): Promise<FilmCastMember[]> {
  const film = { ...t, kind: "filme" as const };
  const page = (await findPage("pt", film, true)) ?? (await findPage("en", film, true));
  const qid = page?.pageprops?.wikibase_item;
  if (!qid) return [];
  const claims = (await wikidata({ action: "wbgetentities", ids: qid, props: "claims" }))[qid]
    ?.claims?.["P161"];
  const cast = (claims ?? []).slice(0, 16).map((c) => ({
    actor: (c.mainsnak.datavalue?.value as { id?: string } | undefined)?.id ?? null,
    role:
      (c.qualifiers?.["P453"]?.[0]?.datavalue?.value as { id?: string } | undefined)?.id ?? null,
    roleText: (c.qualifiers?.["P4633"]?.[0]?.datavalue?.value as string | undefined) ?? null,
  }));
  const ids = [...new Set(cast.flatMap((c) => [c.actor, c.role]).filter((x): x is string => !!x))];
  if (!ids.length) return [];
  const ents = await wikidata({
    action: "wbgetentities",
    ids: ids.slice(0, 50).join("|"),
    props: "labels|claims",
    languages: "pt-br|pt|en",
  });
  const label = (id: string | null) => {
    const l = id ? ents[id]?.labels : undefined;
    return l?.["pt-br"]?.value ?? l?.["pt"]?.value ?? l?.["en"]?.value ?? null;
  };
  const photo = (id: string | null) => {
    const f = id
      ? (ents[id]?.claims?.["P18"]?.[0]?.mainsnak.datavalue?.value as string | undefined)
      : undefined;
    return f
      ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f.replace(/ /g, "_"))}?width=240`
      : null;
  };
  return cast
    .map((c) => ({
      actor: label(c.actor),
      character: c.role ? label(c.role) : c.roleText,
      image: photo(c.actor),
    }))
    .filter((c): c is FilmCastMember => !!c.actor);
}

// ---- characters of any title ------------------------------------------------------------

export type Character = { id: string; name: string; image: string | null };

/** Wikidata classes that mean "a character" (video game, fictional human, animated, film…). */
const CHARACTER_CLASSES = new Set([
  "Q1569167",
  "Q15632617",
  "Q95074",
  "Q15773317",
  "Q15773347",
  "Q15711870",
  "Q80447738",
  "Q87576284",
  "Q1114461",
]);
const claimIds = (e: WdEntity | undefined, p: string) =>
  (e?.claims?.[p] ?? [])
    .map((c) => (c.mainsnak.datavalue?.value as { id?: string } | undefined)?.id)
    .filter((x): x is string => !!x);

/** Characters listed on Wikidata for a game or film, with the picture of their article if any. */
async function wikidataCharacters(t: T): Promise<Character[]> {
  const page = (await findPage("pt", t, true)) ?? (await findPage("en", t, true));
  const qid = page?.pageprops?.wikibase_item;
  if (!qid) return [];
  const listed = claimIds(
    (await wikidata({ action: "wbgetentities", ids: qid, props: "claims" }))[qid],
    "P674",
  );
  // Characters that name this work as theirs, even when the work doesn't list them.
  const u = new URL("https://www.wikidata.org/w/api.php");
  Object.entries({
    action: "query",
    list: "search",
    srsearch: `haswbstatement:P1441=${qid}`,
    srlimit: "50",
    format: "json",
    origin: "*",
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  const found = await json<{ query?: { search: { title: string }[] } }>(u.toString())
    .then((r) => (r.query?.search ?? []).map((s) => s.title))
    .catch(() => [] as string[]);
  const ids = [...new Set([...listed, ...found])].slice(0, 50);
  if (!ids.length) return [];
  const ents = (await wikidata({
    action: "wbgetentities",
    ids: ids.join("|"),
    props: "labels|claims|sitelinks",
    languages: "pt-br|pt|en|mul",
    sitefilter: "enwiki",
  })) as Record<string, WdEntity & { sitelinks?: { enwiki?: { title: string } } }>;
  const people = ids.filter(
    (id) => listed.includes(id) || claimIds(ents[id], "P31").some((c) => CHARACTER_CLASSES.has(c)),
  );
  const article = (id: string) => ents[id]?.sitelinks?.enwiki?.title;
  const titles = people.map(article).filter((x): x is string => !!x);
  const pictures = new Map<string, string>();
  if (titles.length)
    for (const p of await wiki("en", {
      action: "query",
      titles: titles.join("|"),
      prop: "pageimages",
      pilicense: "any",
      piprop: "thumbnail",
      pithumbsize: "250",
      pilimit: "50",
    }).catch(() => [] as WikiPage[]))
      if (p.thumbnail) pictures.set(p.title, p.thumbnail.source.split("?")[0]!);
  return people.flatMap((id) => {
    const l = ents[id]?.labels;
    const name = (l?.["pt-br"] ?? l?.["pt"] ?? l?.["en"] ?? l?.["mul"])?.value;
    return name ? [{ id, name, image: pictures.get(article(id) ?? "") ?? null }] : [];
  });
}

/** Characters of a series (TVMaze), film (cast roles) or game (Wikidata), without repeats. */
export async function findCharacters(t: T): Promise<Character[]> {
  let list: Character[] = [];
  if (t.kind === "serie") {
    const show = await findShow(t);
    if (show) {
      type Pic = { medium: string } | null;
      const cast = await json<
        { person: { image: Pic }; character: { id: number; name: string; image: Pic } }[]
      >(`https://api.tvmaze.com/shows/${show.id}/cast`);
      list = cast.map((c) => ({
        id: `tv${c.character.id}`,
        name: c.character.name,
        image: c.character.image?.medium ?? c.person.image?.medium ?? null,
      }));
    }
  } else if (t.kind === "filme") {
    list = (await findFilmCast(t))
      .filter((c) => c.character)
      .map((c) => ({ id: `ator-${slugify(c.actor)}`, name: c.character!, image: c.image }));
  }
  if (list.length < 3) list = [...list, ...(await wikidataCharacters(t))];
  const seen = new Set<string>();
  return list
    .map((c) => ({ ...c, image: c.image?.replace(/^http:/, "https:") ?? null }))
    .filter((c) => {
      const k = slugify(c.name) || c.id;
      return seen.has(k) ? false : (seen.add(k), true);
    });
}

// ---- search by name ----------------------------------------------------------------------

export type FoundTitle = { pageTitle: string; name: string; description: string; kind: Kind };
type FoundPage = {
  title: string;
  description?: string | undefined;
  index?: number | undefined;
  /** Other name this page was found under ("Round 6" for "Squid Game"). */
  alias?: string | undefined;
  /** Infobox templates of the page: the surest sign of what it is about. */
  templates?: string[] | undefined;
};

/** Infoboxes the Portuguese Wikipedia uses for each kind. */
const INFOBOX: Record<Kind, string[]> = {
  serie: ["Info/Televisão", "Info/Animangá/Anime"],
  filme: ["Info/Filme"],
  jogo: ["Info/Jogo eletrônico", "Info/Jogo"],
};

const NOT_A_TITLE =
  /s[ée]rie de (v[ií]deo)?jogos|pe[çc]a (de teatro|teatral)|temporada|epis[óo]dio|franquia|personagem|trilha sonora|[áa]lbum|can[çc][ãa]o|single|livro|romance de|ator\b|atriz|diretor|produtor|programador|roteirista|empresa|editora|est[úu]dio|desenvolvedora|servi[çc]o|console|lista d|desambigua|pr[êe]mio|turn[êe]/i;

/** Game, series or film, from whichever is said first ("filme baseado no jogo" is a film). */
function kindOfPage(p: FoundPage): Kind | null {
  if (/temporada|epis[óo]dio/i.test(p.title)) return null;
  const boxed = (["serie", "filme", "jogo"] as const).find((k) =>
    INFOBOX[k].some((t) => p.templates?.includes(t)),
  );
  if (boxed) return boxed;
  for (const text of [p.description, p.title.match(/\(([^)]*)\)\s*$/)?.[1]]) {
    if (!text) continue;
    const found = (["jogo", "serie", "filme"] as const)
      .map((k) => ({ k, at: text.search(RE.pt[k]) }))
      .filter((x) => x.at >= 0)
      .sort((a, b) => a.at - b.at)[0];
    const not = text.search(NOT_A_TITLE);
    if (not >= 0 && (!found || not <= found.at)) return null;
    if (found) return found.k;
  }
  return null;
}

/** 0 = same name, 1 = starts like it, 2 = has it, 9 = another name. "Flash" equals "The Flash". */
function nameScore(q: string, name: string) {
  const bare = (x: string) => slugify(x).replace(/^(the|an?|os?|as?|la|el|los|las)-(?=.)/, "");
  const [want, n] = [bare(q), bare(name)];
  return n === want ? 0 : n.startsWith(want) ? 1 : `-${n}`.includes(`-${want}`) ? 2 : 9;
}

/** Best matches first. Pages with another name only count when nothing has the typed one. */
export function rankPages(q: string, pages: FoundPage[], kind?: Kind): FoundTitle[] {
  const seen = new Set<string>();
  const all = pages
    .flatMap((p, i) => {
      const k = kindOfPage(p);
      if (!k || (kind && k !== kind) || seen.has(p.title)) return [];
      seen.add(p.title);
      const name = cleanName(p.title);
      const s = Math.min(nameScore(q, name), p.alias ? nameScore(q, p.alias) : 9);
      const about = p.title.match(/\(([^)]*)\)\s*$/)?.[1] ?? "";
      // "The Office (Reino Unido)": what tells same-named titles apart must stay visible.
      const description = !p.description
        ? about
        : /\d/.test(about) && !p.description.includes(about.match(/\d+/)![0])
          ? `${about} · ${p.description}`
          : p.description;
      return [{ s, i, t: { pageTitle: p.title, name, description, kind: k } }];
    })
    .sort((a, b) => a.s - b.s || a.i - b.i);
  const named = all.filter((x) => x.s < 9);
  return (named.length ? named.slice(0, 8) : all.slice(0, 3)).map((x) => x.t);
}

/** Looks a game, series or film up by (part of) its name on the Portuguese Wikipedia. */
export async function searchTitlesOnWeb(q: string, kind?: Kind): Promise<FoundTitle[]> {
  const boxes = kind ? INFOBOX[kind] : Object.values(INFOBOX).flat();
  const find = async (params: Record<string, string>): Promise<FoundPage[]> => {
    const u = new URL("https://pt.wikipedia.org/w/api.php");
    Object.entries({
      action: "query",
      format: "json",
      formatversion: "2",
      origin: "*",
      redirects: "1",
      prop: "description|pageprops|templates",
      ppprop: "disambiguation",
      tltemplates: boxes.map((b) => `Predefinição:${b}`).join("|"),
      tllimit: "500",
      ...params,
    }).forEach(([k, v]) => u.searchParams.set(k, v));
    const { query } = await json<{
      query?: { pages?: WikiPage[]; redirects?: { from: string; to: string }[] };
    }>(u.toString());
    return (query?.pages ?? [])
      .filter((p) => !p.pageprops)
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map((p) => ({
        title: p.title,
        description: p.description,
        templates: p.templates?.map((t) => t.title.replace(/^Predefinição:/, "")),
        alias: query?.redirects?.find((r) => r.to === p.title)?.from,
      }));
  };
  // Only pages with a series, film or game infobox: a plain search for "Flash" is buried under
  // the superhero, Adobe Flash and flash memory.
  const words = q.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const [text] = await Promise.allSettled([
    find({
      generator: "search",
      gsrsearch: `${words} hastemplate:"${boxes.join("|")}"`,
      gsrlimit: "20",
    }),
  ]);
  const pages = text.status === "fulfilled" ? text.value : [];
  if (rankPages(q, pages, kind).some((t) => nameScore(q, t.name) < 9))
    return rankPages(q, pages, kind);
  // Half-typed names ("stranger thi") and Portuguese names that redirect ("Round 6"). Asked
  // only when needed, because Wikipedia limits how many requests a visitor makes.
  const starts = await find({ generator: "prefixsearch", gpssearch: q, gpslimit: "15" }).catch(
    (e: unknown) => {
      if (!pages.length) throw e;
      return [];
    },
  );
  return rankPages(q, [...starts, ...pages], kind);
}

// ---- genres ------------------------------------------------------------------------------

/**
 * Genres of a Wikipedia page, from its opening sentence, its categories and Wikidata. One of
 * them alone often misses the obvious: Arrow's page never says "super-heróis" up front.
 */
export async function genresOfPage(pageTitle: string, kind: Kind): Promise<string[]> {
  const [page] = (await wiki("pt", {
    action: "query",
    titles: pageTitle,
    redirects: "1",
    prop: "description|pageprops|categories|extracts",
    ppprop: "wikibase_item",
    clshow: "!hidden",
    cllimit: "200",
    exintro: "1",
    explaintext: "1",
  })) as (WikiPage & { categories?: { title: string }[]; extract?: string })[];
  if (!page) return [];
  // "Séries de televisão de aventura…" says the genre; awards and channels don't.
  const categories = (page.categories ?? [])
    .map((c) => c.title.replace(/^Categoria:/, ""))
    .filter((c) => /^(teless|s|miniss)éries .*\bde |^filmes de |^jogos eletrônicos de /i.test(c));
  const labels = async () => {
    const qid = page.pageprops?.wikibase_item;
    if (!qid) return [];
    const ids = claimIds(
      (await wikidata({ action: "wbgetentities", ids: qid, props: "claims" }))[qid],
      "P136",
    );
    if (!ids.length) return [];
    const ents = await wikidata({
      action: "wbgetentities",
      ids: ids.slice(0, 20).join("|"),
      props: "labels",
      languages: "pt-br|pt|en",
    });
    return Object.values(ents).flatMap((e) => Object.values(e.labels ?? {}).map((l) => l.value));
  };
  const text = [
    page.description ?? "",
    (page.extract ?? "").split(". ")[0]!,
    ...categories,
    ...(await labels().catch(() => [])),
  ].join(". ");
  return genresFrom(text, kind);
}

/** Genres of a title already in the catalog. */
export async function genresOfTitle(t: T): Promise<string[]> {
  const found = (await searchTitlesOnWeb(t.name, t.kind)).filter((r) => same(r.name, t.name));
  const page = found.find((r) => t.year && r.description.includes(String(t.year))) ?? found[0];
  return page ? genresOfPage(page.pageTitle, t.kind) : [];
}
