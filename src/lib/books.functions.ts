import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  editionFrom,
  openLibraryEdition,
  openLibraryWork,
  portugueseEditions,
  searchOpenLibrary,
  seriesFrom,
  type EditionFacts,
  type FoundBook,
} from "./book-lookup";
import {
  bookGenresFrom,
  isbn13Of,
  percentOf,
  sameBook,
  type Reading,
  type SeedBook,
} from "./books";
import { every, today } from "./competition-db";
import { check, missing, openDb, rowsOrNone, type From } from "./people-db";
import { externalId } from "./same-title";

/**
 * Books: bringing works into the catalog and each person's own reading. `books` and
 * `book_editions` are read straight from the browser and written only here; `book_reading` and
 * `book_finishes` are closed to clients and every query is pinned to the signed-in person.
 */
const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
function hueFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 360;
}
const attempt = async <T>(fn: () => Promise<T>): Promise<T | null> => {
  try {
    return await fn();
  } catch {
    return null;
  }
};
const trim = (s: string) => (s.length > 700 ? s.slice(0, 697).trimEnd() + "…" : s);

// ---- catalog -------------------------------------------------------------------------------

/** Rows of `titles`, `books` and `book_editions` for the books that come with the site. */
export function seedRows(books: SeedBook[], taken: Set<string>) {
  return {
    titles: books.map((b) => ({
      id: b.id,
      kind: "livro",
      name: b.name,
      year: b.year,
      genres: b.genres,
      synopsis: b.synopsis,
      // The author, so lists and searches show it without another table.
      info: b.authors.join(", "),
      hue: hueFor(b.id),
      // The item may already belong to the series or film of the same name.
      external_id: b.qid && !taken.has(externalId(b.qid)) ? externalId(b.qid) : null,
      released_on: b.released,
    })),
    books: books.map((b) => ({
      title_id: b.id,
      work_key: b.work,
      original_title: b.original,
      authors: b.authors,
      saga: b.saga,
      saga_order: b.order,
      characters: b.characters,
    })),
    editions: books.flatMap((b) =>
      b.edition
        ? [
            {
              title_id: b.id,
              source_key: b.edition.key,
              isbn10: b.edition.isbn10,
              isbn13: b.edition.isbn13,
              publisher: b.edition.publisher,
              published: b.edition.published,
              language: "por",
              pages: b.edition.pages,
            },
          ]
        : [],
    ),
  };
}

/** Puts the first books on the shelves. Books someone already added are kept as they are. */
export const seedBooks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const from = await openDb();
    const probe = await from("books").select("title_id").limit(1);
    if (missing(probe.error)) return { supported: false, inserted: 0 };
    const { SEED_BOOKS } = await import("./books-data");
    const [titles, known] = await Promise.all([
      every<{ id: string; external_id: string | null }>(
        () => from("titles").select("id, external_id"),
        ["id"],
      ),
      every<Known>(() => from("books").select(KNOWN), ["title_id"]),
    ]);
    const have = new Set(known.map((b) => b.title_id));
    const works = new Set(known.map((b) => b.work_key));
    const list = known.map(asKnown);
    const fresh = SEED_BOOKS.filter(
      (b) => !have.has(b.id) && !(b.work && works.has(b.work)) && !sameBook(list, b),
    );
    if (!fresh.length) return { supported: true, inserted: 0 };
    const ids = new Set(titles.map((t) => t.id));
    const rows = seedRows(fresh, new Set(titles.flatMap((t) => t.external_id ?? [])));
    const keep = (onConflict: string) => ({ onConflict, ignoreDuplicates: true });
    check(
      await from("titles").upsert(
        rows.titles.filter((t) => !ids.has(t.id)),
        keep("id"),
      ),
    );
    check(await from("books").upsert(rows.books, keep("title_id")));
    check(await from("book_editions").upsert(rows.editions, keep("source_key")));
    return { supported: true, inserted: fresh.length };
  });

const KNOWN = "title_id, work_key, original_title, authors, titles(name)";
type Known = {
  title_id: string;
  work_key: string | null;
  original_title: string | null;
  authors: string[];
  titles: { name: string } | null;
};
const asKnown = (b: Known) => ({
  id: b.title_id,
  name: b.titles?.name ?? "",
  original: b.original_title,
  authors: b.authors,
});

/** Same search as the browser's, for when it can't reach Open Library, plus Google Books. */
export const searchBooks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ q: z.string().trim().min(2).max(100), googleOnly: z.boolean().optional() }).parse(d),
  )
  .handler(async ({ data }): Promise<FoundBook[]> => {
    const { hasGoogleBooks, searchGoogleBooks } = await import("./google-books");
    const [ol, google] = await Promise.all([
      data.googleOnly ? [] : searchOpenLibrary(data.q),
      hasGoogleBooks() ? attempt(() => searchGoogleBooks(data.q)) : null,
    ]);
    return [...ol, ...(google ?? [])];
  });

const KEY = /^(OL\d+W(\/OL\d+M)?|g:[\w-]{5,40})$/;

/** Who owns this ISBN already, if anyone. */
async function ownerOf(from: From, isbn13: string | null, isbn10: string | null) {
  const code = isbn13 ?? (isbn10 && isbn13Of(isbn10));
  if (!code) return null;
  const r = await from("book_editions").select("title_id").eq("isbn13", code).maybeSingle();
  return check<{ title_id: string } | null>(r)?.title_id ?? null;
}

async function addEditions(from: From, titleId: string, editions: EditionFacts[]) {
  const now = check<{ source_key: string; isbn13: string | null }[]>(
    await from("book_editions")
      .select("source_key, isbn13")
      .in(
        "isbn13",
        editions.flatMap((e) => e.isbn13 ?? []),
      ),
  );
  const seen = new Set(now.map((e) => e.isbn13));
  const fresh = editions.filter((e) => {
    if (e.isbn13 && seen.has(e.isbn13)) return false;
    seen.add(e.isbn13);
    return true;
  });
  if (fresh.length)
    check(
      await from("book_editions").upsert(
        fresh.map((e) => ({ ...e, title_id: titleId })),
        { onConflict: "source_key", ignoreDuplicates: true },
      ),
    );
  return fresh.length;
}

/**
 * Adds a work to the catalog, or finds the entry that already is it. Only the key comes from the
 * browser; names, authors and everything else are read from the source here.
 */
export const importBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ key: z.string().regex(KEY) }).parse(d))
  .handler(async ({ data }): Promise<{ id: string; cover: string | null }> => {
    const from = await openDb();
    if (missing((await from("books").select("title_id").limit(1)).error))
      throw new Error("A livraria ainda não foi aberta: falta rodar o script dos livros.");
    const NOT_FOUND = "Não encontramos esse livro na fonte. Tente de novo em instantes.";

    let work: Awaited<ReturnType<typeof openLibraryWork>> = null;
    let edition: EditionFacts | null = null;
    let series: string[] | undefined;
    let google: Awaited<ReturnType<typeof import("./google-books").googleVolume>> = null;
    if (data.key.startsWith("g:")) {
      google = await (await import("./google-books")).googleVolume(data.key.slice(2));
      if (!google?.authors.length) throw new Error(NOT_FOUND);
      edition = google.edition;
      // The work behind this edition, so another edition of it isn't added as another book.
      const isbn = edition.isbn13 ?? edition.isbn10;
      const twin = isbn ? (await attempt(() => searchOpenLibrary(isbn, 1)))?.[0] : undefined;
      if (twin) work = await attempt(() => openLibraryWork(twin.key.split("/")[0]!));
    } else {
      const [workKey, editionKey] = data.key.split("/") as [string, string?];
      const [w, e] = await Promise.all([
        openLibraryWork(workKey),
        editionKey ? openLibraryEdition(editionKey) : null,
      ]);
      if (!w) throw new Error(NOT_FOUND);
      work = w;
      if (e?.works?.some((x) => x.key.endsWith(`/${workKey}`))) {
        edition = editionFrom(e);
        series = e.series;
      }
    }

    // The name people know here: the Portuguese edition's; otherwise the work's.
    const portuguese = edition?.language === "por" ? edition.name : null;
    const title = work?.title ?? google!.title;
    const name = portuguese ?? title;
    const authors = work?.authors.length ? work.authors : (google?.authors ?? []);
    if (!authors.length) throw new Error("A fonte não diz quem escreveu esse livro.");
    const original = work && work.title !== name ? work.title : null;

    const known = await every<Known>(() => from("books").select(KNOWN), ["title_id"]);
    const existing =
      (work && known.find((b) => b.work_key === work.key)?.title_id) ??
      (await ownerOf(from, edition?.isbn13 ?? null, edition?.isbn10 ?? null)) ??
      sameBook(known.map(asKnown), { name, original, authors })?.id;
    if (existing) {
      if (edition) await addEditions(from, existing, [edition]);
      return { id: existing, cover: null };
    }

    const { wikiBook } = await import("./book-wiki");
    const [wiki, others] = await Promise.all([
      attempt(() => wikiBook({ name, original, authors })),
      work ? attempt(() => portugueseEditions(work.key)) : null,
    ]);
    const base = slugify(name) || "livro";
    const candidates = [`${base}-livro`, `${base}-${slugify(authors[0]!)}-livro`];
    candidates.push(`${base}-${Date.now().toString(36)}-livro`);
    const taken = check<{ id: string }[]>(await from("titles").select("id").in("id", candidates));
    const id = candidates.find((c) => !taken.some((t) => t.id === c))!;
    const qid = wiki?.qid ? externalId(wiki.qid) : null;
    const used = qid
      ? check<unknown[]>(await from("titles").select("id").eq("external_id", qid)).length > 0
      : false;
    const saga = seriesFrom(series);
    const cover = edition?.cover_url ?? work?.cover ?? null;
    check(
      await from("titles").insert({
        id,
        kind: "livro",
        name,
        year: work?.year ?? 0,
        genres: bookGenresFrom(
          [wiki?.description, wiki?.extract.split(". ")[0], work?.subjects, google?.subjects]
            .filter(Boolean)
            .join("; "),
        ),
        synopsis: trim(wiki?.extract || google?.synopsis || ""),
        info: authors.join(", "),
        hue: hueFor(id),
        external_id: used ? null : qid,
      }),
    );
    const added = await from("books").insert({
      title_id: id,
      work_key: work?.key ?? null,
      original_title: original,
      authors,
      saga: saga?.name ?? null,
      saga_order: saga?.order ?? null,
      cover_url: cover,
      source: google && !work ? "google" : "openlibrary",
    });
    if (added.error) {
      // Someone added the same work a moment ago, or it failed: no title is left without its book.
      await from("titles").delete().eq("id", id);
      if (added.error.code === "23505" && work) {
        const other = await from("books").select("title_id").eq("work_key", work.key).single();
        return { id: check<{ title_id: string }>(other).title_id, cover: null };
      }
      throw new Error(added.error.message);
    }
    await attempt(() => addEditions(from, id, [...(edition ? [edition] : []), ...(others ?? [])]));
    return { id, cover };
  });

/** Brings the Portuguese editions of a book that is already in the catalog. */
export const moreEditions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ titleId: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const from = await openDb();
    const b = check<{ work_key: string | null } | null>(
      await from("books").select("work_key").eq("title_id", data.titleId).maybeSingle(),
    );
    if (!b?.work_key) return { added: 0 };
    return { added: await addEditions(from, data.titleId, await portugueseEditions(b.work_key)) };
  });

// ---- each person's reading -----------------------------------------------------------------

const READING =
  "title_id, edition_id, format, page, pages, minutes, minutes_total, percent, started_on, finished_on, rereads";

/** All your readings. Nobody else's ever leave the server. */
export const myReadings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ supported: boolean; readings: Reading[] }> => {
    const from = await openDb();
    const r = await from("book_reading").select(READING).eq("user_id", context.userId);
    return { supported: !missing(r.error), readings: rowsOrNone<Reading>(r) };
  });

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d),
    "Data inválida.",
  )
  .nullable();
const int = (min: number, max: number) => z.number().int().min(min).max(max).nullable();

export const readingSchema = z
  .object({
    title_id: z.string().min(1).max(200),
    edition_id: z.string().uuid().nullable(),
    format: z.enum(["fisico", "digital", "audio"]).nullable(),
    page: int(0, 20000),
    pages: int(1, 20000),
    minutes: int(0, 60000),
    minutes_total: int(1, 60000),
    percent: int(0, 100),
    started_on: day,
    finished_on: day,
    rereads: z.number().int().min(0).max(99),
  })
  .superRefine((r, ctx) => {
    const no = (message: string) => ctx.addIssue({ code: "custom", message });
    if (r.page != null && r.pages != null && r.page > r.pages)
      no(`Este livro tem ${r.pages} páginas: confira a página atual.`);
    if (r.minutes != null && r.minutes_total != null && r.minutes > r.minutes_total)
      no("O tempo ouvido passa da duração do audiolivro.");
    if (r.started_on && r.finished_on && r.started_on > r.finished_on)
      no("A conclusão não pode vir antes do início.");
    if ([r.started_on, r.finished_on].some((d) => d && d > today())) no("A data ainda não chegou.");
  });

/** Saves where you are in a book. A book you hadn't started becomes "Lendo". */
export const saveReading = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => {
    const r = readingSchema.safeParse(d);
    if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Dados inválidos.");
    return r.data;
  })
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const me = context.userId;
    const t = check<{ kind: string } | null>(
      await from("titles").select("kind").eq("id", data.title_id).maybeSingle(),
    );
    if (t?.kind !== "livro") throw new Error("Livro não encontrado.");
    if (data.edition_id) {
      const e = await from("book_editions")
        .select("id")
        .eq("id", data.edition_id)
        .eq("title_id", data.title_id)
        .maybeSingle();
      if (!check(e)) throw new Error("Essa edição não é deste livro.");
    }
    const entry = check<{ status: string | null } | null>(
      await from("library_entries")
        .select("status")
        .eq("user_id", me)
        .eq("title_id", data.title_id)
        .maybeSingle(),
    );
    const started = !!entry?.status && entry.status !== "Quero ler";
    if (!started)
      check(
        await from("library_entries").upsert(
          {
            user_id: me,
            title_id: data.title_id,
            status: "Lendo",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,title_id" },
        ),
      );
    const done = entry?.status === "Lido";
    const { title_id, ...rest } = data;
    const row = {
      ...rest,
      percent: done ? 100 : percentOf(data),
      // Only a finished book has an end; the status is what says it's finished.
      finished_on: done ? (data.finished_on ?? today()) : null,
      started_on: data.started_on ?? (started ? null : today()),
      updated_at: new Date().toISOString(),
    };
    check(
      await from("book_reading").upsert(
        { ...row, user_id: me, title_id },
        { onConflict: "user_id,title_id" },
      ),
    );
    return { status: started ? entry!.status! : "Lendo" };
  });
