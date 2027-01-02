import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => {
  const fn = { middleware: () => fn, validator: () => fn, handler: () => vi.fn() };
  return { createServerFn: () => fn };
});

import { editionFrom, formatFrom, foundFrom, publishedFrom, seriesFrom } from "@/lib/book-lookup";
import { pickBookPage } from "@/lib/book-wiki";
import {
  bookGenresFrom,
  isbn13Of,
  isbnOf,
  percentOf,
  progressText,
  sameBook,
  uniqueNames,
  type Reading,
} from "@/lib/books";
import { SEED_BOOKS } from "@/lib/books-data";
import { BOOK_COVERS, BOOK_IDS } from "@/lib/books-index";
import { readingSchema, seedRows } from "@/lib/books.functions";
import { SHELF_GENRES, genresForKind } from "@/lib/genres";
import { booksForYou, popularBooks } from "@/components/app/useBookShelves";
import type { LibEntry, Title } from "@/lib/db";
import { readStyle } from "@/lib/universe";

const reading: Reading = {
  title_id: "duna-livro",
  edition_id: null,
  format: null,
  page: null,
  pages: null,
  minutes: null,
  minutes_total: null,
  percent: null,
  started_on: null,
  finished_on: null,
  rereads: 0,
};

describe("livros", () => {
  it("reconhece ISBN válido e converte o de 10 dígitos", () => {
    expect(isbnOf("978-85-7657-313-5")).toBe("9788576573135");
    expect(isbnOf("ISBN 0-306-40615-2")).toBe("0306406152");
    expect(isbn13Of("0306406152")).toBe("9780306406157");
    expect(isbnOf("9788576573136")).toBeNull();
    expect(isbnOf("1984")).toBeNull();
  });

  it("junta a mesma obra e separa homônimas", () => {
    const known = [{ id: "a", name: "Duna", original: "Dune", authors: ["Frank Herbert"] }];
    expect(sameBook(known, { name: "Dune", original: null, authors: ["F. Herbert"] })?.id).toBe(
      "a",
    );
    expect(sameBook(known, { name: "Duna", original: null, authors: ["Outra Pessoa"] })).toBeNull();
    expect(sameBook(known, { name: "Duna", original: null, authors: [] })).toBeNull();
  });

  it("só diz o que a fonte diz", () => {
    expect(publishedFrom("Mar 3, 2015")).toBe("2015-03-03");
    expect(publishedFrom("2015-02-31")).toBe("2015");
    expect(publishedFrom("março de 2015")).toBe("2015");
    expect(publishedFrom("s.d.")).toBeNull();
    expect(formatFrom("Paperback")).toBe("fisico");
    expect(formatFrom("Kindle Edition")).toBe("digital");
    expect(formatFrom("Audio CD")).toBe("audio");
    expect(formatFrom("?")).toBeNull();
    const e = editionFrom({ key: "/books/OL1M", isbn_13: ["123"], number_of_pages: 0 });
    expect(e).toMatchObject({ source_key: "OL1M", isbn13: null, pages: null, language: null });
  });

  it("usa a edição em português quando existe", () => {
    const doc = (language: string) => ({
      key: "/works/OL1W",
      title: "Dune",
      author_name: ["Frank Herbert"],
      editions: { docs: [{ key: "/books/OL2M", title: "Duna", language: [language] }] },
    });
    expect(foundFrom(doc("por"), false)).toMatchObject({ key: "OL1W/OL2M", name: "Duna" });
    expect(foundFrom(doc("eng"), false)).toMatchObject({ key: "OL1W", name: "Dune" });
    expect(editionFrom({ key: "/books/OL1M", isbn_10: ["0306406152"] }).isbn13).toBe(
      "9780306406157",
    );
    expect(uniqueNames(["Itamar Junior", "Itamar Júnior", "Ana"])).toEqual([
      "Itamar Junior",
      "Ana",
    ]);
    expect(seriesFrom(["Duna #2"])).toEqual({ name: "Duna", order: 2 });
    expect(seriesFrom(["Coleção Azul"])).toEqual({ name: "Coleção Azul", order: null });
  });

  it("não confunde o livro com o filme na Wikipédia", () => {
    const b = { name: "Duna", original: "Dune", authors: ["Frank Herbert"] };
    const film = {
      title: "Duna (2021)",
      extract: "Duna é um filme baseado no romance de Frank Herbert.",
    };
    const book = { title: "Duna (livro)", extract: "Duna é um romance de Frank Herbert." };
    expect(pickBookPage([film, book], b)).toBe(book);
    expect(pickBookPage([film], b)).toBeNull();
  });

  it("tira os gêneros dos assuntos", () => {
    expect(bookGenresFrom("Dystopias; Science fiction")).toEqual(["Distopia", "Ficção científica"]);
    expect(bookGenresFrom("Autobiography")).toEqual(["Autobiografia"]);
    expect(bookGenresFrom("mangá japonês")).toEqual(["Mangás"]);
    expect(bookGenresFrom("")).toEqual([]);
  });

  it("calcula e confere o progresso", () => {
    expect(percentOf({ ...reading, page: 120, pages: 400 })).toBe(30);
    expect(percentOf({ ...reading, format: "audio", minutes: 80, minutes_total: 540 })).toBe(15);
    expect(percentOf({ ...reading, percent: 42 })).toBe(42);
    expect(progressText({ ...reading, format: "audio", minutes: 80, minutes_total: 540 })).toBe(
      "1h20 de 9h",
    );
    expect(readingSchema.safeParse({ ...reading, page: 120, pages: 400 }).success).toBe(true);
    const bad: Partial<Reading>[] = [
      { page: 500, pages: 400 },
      { minutes: 600, minutes_total: 540 },
      { started_on: "2026-05-02", finished_on: "2026-05-01" },
      { started_on: "2999-01-01" },
      { started_on: "2026-02-31" },
      { percent: 101 },
    ];
    bad.forEach((b) => expect(readingSchema.safeParse({ ...reading, ...b }).success).toBe(false));
  });

  it("o acervo inicial é coerente", () => {
    expect(SEED_BOOKS.map((b) => b.id).sort()).toEqual([...BOOK_IDS].sort());
    expect(new Set(BOOK_IDS).size).toBe(BOOK_IDS.length);
    const allowed = new Set(genresForKind("livro"));
    for (const b of SEED_BOOKS) {
      expect(b.id).toMatch(/-livro$/);
      expect(b.authors.length).toBeGreaterThan(0);
      expect(b.genres.filter((g) => !allowed.has(g))).toEqual([]);
      if (b.edition) expect(isbnOf(b.edition.isbn13)).toBe(b.edition.isbn13);
    }
    expect(Object.keys(BOOK_COVERS).filter((id) => !BOOK_IDS.includes(id))).toEqual([]);
    const rows = seedRows(SEED_BOOKS, new Set());
    const items = rows.titles.flatMap((t) => t.external_id ?? []);
    expect(new Set(items).size).toBe(items.length);
    const taken = seedRows(SEED_BOOKS, new Set(items));
    expect(taken.titles.every((t) => t.external_id === null)).toBe(true);
  });

  it("gêneros de livro não aparecem nos outros catálogos", () => {
    expect(genresForKind("filme")).not.toContain("Mangás");
    expect(genresForKind("livro")).toContain("Mangás");
    expect(SHELF_GENRES).toContain("Romantasia");
  });

  it("recomenda pelo gosto e conta os populares", () => {
    const t = (id: string, kind: string, genres: string[]) =>
      ({ id, kind, name: id, year: 2000, genres, info: "", synopsis: "", hue: 0 }) as Title;
    const film = t("f", "filme", ["Terror"]);
    const shop = [t("a", "livro", ["Terror"]), t("b", "livro", ["Poesia"]), t("c", "livro", [])];
    const lib = [{ title_id: "f", rating: 5, status: "Assistido", titles: film }] as LibEntry[];
    expect(booksForYou(shop, lib).map((x) => x.id)).toEqual(["a"]);
    expect(booksForYou(shop, [])).toEqual([]);
    expect(popularBooks(shop, ["c", "b", "c", "f"]).map((x) => x.id)).toEqual(["c", "b"]);
  });

  it("perfil salvo antes dos livros ganha as estantes; depois, respeita a escolha", () => {
    expect(readStyle({ shelves: ["jogo"] }).shelves).toEqual(["jogo", "fav-livro", "livro"]);
    expect(readStyle({ shelves: ["jogo"], v: 2 }).shelves).toEqual(["jogo"]);
  });
});
