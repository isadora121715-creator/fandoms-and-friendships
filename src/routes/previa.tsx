import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { KindCatalog } from "@/components/app/KindCatalog";
import { BookAbout, ReadingPanel } from "@/components/app/Books";
import { Shell } from "@/components/app/Shell";
import { SEED_BOOKS } from "@/lib/books-data";
import type { Book } from "@/lib/books";
import type { Kind, Title } from "@/lib/db";
export const Route = createFileRoute("/previa")({ ssr: false, validateSearch: (s) => s as { k?: string }, component: P });
function P() {
  const qc = useQueryClient();
  const { k } = Route.useSearch();
  const [status, setStatus] = useState("Lendo");
  useState(() => {
    qc.setDefaultOptions({ queries: { staleTime: Infinity, retry: false, refetchOnMount: false } });
    const titles = SEED_BOOKS.map((b, i) => ({ id: b.id, kind: "livro", name: b.name, year: b.year, genres: b.genres, synopsis: b.synopsis, info: b.authors.join(", "), hue: (i * 47) % 360, external_id: b.qid && "wikidata:" + b.qid, released_on: b.released })) as unknown as Title[];
    titles.push({ id: "dark", kind: "serie", name: "Dark", year: 2017, genres: ["Ficção científica"], synopsis: "x", info: "Onde assistir: Netflix", hue: 200 } as Title);
    qc.setQueryData(["titles"], titles);
    qc.setQueryData(["books"], new Map(SEED_BOOKS.map((b) => [b.id, { title_id: b.id, work_key: b.work, original_title: b.original, authors: b.authors, saga: b.saga, saga_order: b.order, characters: b.characters, cover_url: null, source: "openlibrary" } as Book])));
    qc.setQueryData(["me"], { id: "u", username: "previa", display_name: "Prévia", genres: [], is_public: true });
    const e = (id: string, s: string, rating: number | null) => ({ title_id: id, user_id: "u", status: s, rating, updated_at: "2026-12-01", favorite: false, titles: titles.find((t) => t.id === id) });
    qc.setQueryData(["library", "u"], [e("duna-livro", "Lendo", null), e("1984-livro", "Lido", 5)]);
    qc.setQueryData(["library", "popular-books"], ["duna-livro", "1984-livro", "duna-livro", "o-hobbit-livro"]);
    qc.setQueryData(["library", "readings"], { supported: true, readings: [{ title_id: "duna-livro", edition_id: null, format: "fisico", page: 120, pages: 680, minutes: null, minutes_total: null, percent: 18, started_on: "2026-12-01", finished_on: null, rereads: 0 }] });
    const d = SEED_BOOKS.find((b) => b.id === "duna-livro")!;
    qc.setQueryData(["books", "editions", "duna-livro"], d.edition ? [{ id: "1", title_id: d.id, source_key: d.edition.key, name: "Duna", ...d.edition, language: "por", format: "fisico", cover_url: null }] : []);
    return 0;
  });
  if (k === "titulo") {
    const t = qc.getQueryData<Title[]>(["titles"])!.find((x) => x.id === "duna-livro")!;
    return (
      <Shell>
        <div className="rounded-xl border border-border bg-card p-4">
          <ReadingPanel titleId="duna-livro" status={status} onStatus={setStatus} />
        </div>
        <BookAbout title={t} book={qc.getQueryData<Map<string, Book>>(["books"])!.get("duna-livro")!} />
      </Shell>
    );
  }
  return <KindCatalog kind={(k ?? "livro") as Kind} />;
}
