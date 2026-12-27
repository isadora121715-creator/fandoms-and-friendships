/**
 * Title lookups that run in the visitor's browser (TVMaze, Wikipedia and Wikidata all allow
 * cross-origin requests). Doing them here instead of on the server avoids the rate limits these
 * services apply to shared cloud servers, which made episodes, characters and cast fail.
 */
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
  const res = await fetch(url);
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
