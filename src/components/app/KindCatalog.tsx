import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { titlesQuery, kindPlural, type Kind } from "@/lib/db";
import { isReleaseShelf, notOutYet } from "@/lib/releases";
import { buildShelves, matchTitles } from "@/lib/shelves";
import { booksQuery } from "@/lib/books";
import { useStoreView } from "@/lib/prefs";
import { useNewSeasons } from "@/lib/tvmaze";
import { DiaryLink } from "./Diary";
import { Shell } from "./Shell";
import { ClerkTip } from "./Clerk";
import { StoreTitles, ViewSwitch } from "./StoreViews";
import { ResultShelf, Shelf, ShelfWall, StoreButton, StoreFront, useClerk } from "./Locadora";
import { AddToGenre, useSortedShelves } from "./GenreShelf";
import { useBookShelves } from "./useBookShelves";
import { WebSearch } from "./WebSearch";

const INTRO: Record<Kind, string> = {
  jogo: "Registre o que você joga, em qual plataforma, e descubra o próximo.",
  serie: "Acompanhe temporadas e episódios e encontre a próxima maratona.",
  filme: "Avalie o que assistiu e monte sua fila de filmes.",
  livro: "Puxe um livro da estante, marque onde parou e guarde o que achou.",
};
const SEARCH_LABEL: Record<Kind, string> = {
  jogo: "Busque um jogo pelo nome ou gênero",
  serie: "Busque uma série pelo nome ou gênero",
  filme: "Busque um filme pelo nome ou gênero",
  livro: "Busque um livro por título, autor ou ISBN",
};

/** Catalog page for a single kind (Jogos / Séries / Filmes / Livros) with filters and web search. */
export function KindCatalog({ kind }: { kind: Kind }) {
  const { data: titles, isLoading, isError } = useQuery(titlesQuery);
  const books = kind === "livro";
  const shop = useQuery({ ...booksQuery, enabled: books });
  const [q, setQ] = useState("");
  const [genre, setGenre] = useState<string | null>(null);
  const [extra, setExtra] = useState<string | null>(null);

  useSortedShelves(titles);
  const seasons = useNewSeasons(titles);
  const ofKind = useMemo(() => (titles ?? []).filter((t) => t.kind === kind), [titles, kind]);
  const genres = useMemo(() => {
    const count = new Map<string, number>();
    ofKind.forEach((t) => t.genres.forEach((g) => count.set(g, (count.get(g) ?? 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g);
  }, [ofKind]);
  // Second filter row: platform for games, streaming service for series, Brazilian cinema for films.
  const extras = useMemo(() => {
    if (kind === "filme")
      return ofKind.some((t) => t.info === "Filme brasileiro") ? ["Filme brasileiro"] : [];
    if (kind === "livro") return [];
    const prefix = kind === "jogo" ? "Plataforma de referência: " : "Onde assistir: ";
    return [
      ...new Set(
        ofKind.filter((t) => t.info.startsWith(prefix)).map((t) => t.info.slice(prefix.length)),
      ),
    ].sort();
  }, [ofKind, kind]);

  const inStore = useMemo(
    () => ofKind.filter((t) => !extra || t.info.endsWith(extra)),
    [ofKind, extra],
  );
  const view = useStoreView();
  // The clerk only suggests what is already out.
  const inStock = useMemo(() => inStore.filter((t) => !notOutYet(t)), [inStore]);
  const clerk = useClerk(inStock);
  const forPeople = useBookShelves(inStock, books);
  const shelves = useMemo(() => {
    const all = buildShelves(ofKind, seasons);
    return ofKind.length ? [...forPeople, ...all] : all;
  }, [ofKind, seasons, forPeople]);
  const releases = shelves.map((s) => s.genre).filter(isReleaseShelf);
  const browsing = !q.trim() && !genre && !extra;
  const found = browsing ? [] : matchTitles(inStore, q, genre, seasons);

  return (
    <Shell>
      <div data-store={books ? "livraria" : undefined}>
        <StoreFront
          sign={books ? "Livraria Lorebox" : kindPlural[kind]}
          intro={INTRO[kind]}
          label={SEARCH_LABEL[kind]}
          placeholder={books ? "Título, autor ou ISBN" : "Nome ou gênero"}
          q={q}
          onSearch={setQ}
          clerk={clerk}
          books={books}
        >
          {extras.map((x) => (
            <StoreButton
              key={x}
              active={extra === x}
              onClick={() => setExtra(extra === x ? null : x)}
            >
              {x}
            </StoreButton>
          ))}
        </StoreFront>
        <ClerkTip clerk={clerk} pool={inStock} />
        {kind === "jogo" && <DiaryLink />}
        <ViewSwitch books={books} />

        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto sm:flex-wrap">
          {[null, ...releases, ...genres].map((g) => (
            <button
              key={g ?? "todos"}
              onClick={() => setGenre(genre === g ? null : g)}
              aria-pressed={genre === g}
              className={`shrink-0 rounded-md px-3 py-1 text-sm ${genre === g ? "bg-brand font-semibold text-primary-foreground" : "border border-border bg-card text-foreground"}`}
            >
              {g ?? "Todos"}
            </button>
          ))}
        </div>

        {books && shop.data === null && (
          <p className="mt-8 text-sm text-muted-foreground">
            A livraria está sendo montada: os livros chegam assim que o banco de dados for
            atualizado.
          </p>
        )}
        {isLoading && (
          <p className="mt-8 text-sm text-muted-foreground">Arrumando as prateleiras…</p>
        )}
        {isError && (
          <p className="mt-8 text-sm text-muted-foreground">
            Não deu para carregar o catálogo. Atualize a página para tentar de novo.
          </p>
        )}
        {view !== "locadora" && titles && (browsing || found.length > 0) && (
          <StoreTitles titles={browsing ? ofKind : found} view={view} />
        )}
        {view === "locadora" && browsing && (
          <ShelfWall>
            {shelves.map((s) => (
              <Shelf
                key={s.name}
                name={s.name}
                titles={s.titles}
                total={s.total}
                genre={s.genre}
                seasons={seasons}
                {...(s.genre
                  ? {
                      onOpen: () => setGenre(s.genre),
                      action: <AddToGenre genre={s.genre} kind={kind} />,
                    }
                  : {})}
              />
            ))}
          </ShelfWall>
        )}
        {view === "locadora" && !browsing && found.length > 0 && (
          <ResultShelf
            name={genre ?? extra ?? "Resultados"}
            titles={found}
            genre={genre}
            seasons={seasons}
            action={genre && <AddToGenre genre={genre} kind={kind} />}
            onBack={() => {
              setQ("");
              setGenre(null);
              setExtra(null);
            }}
          />
        )}
        {!browsing && titles && found.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">
            {books ? "Nenhum livro nas estantes" : "Nada encontrado"}
            {q.trim() ? ` para “${q.trim()}”` : ""} com esses filtros.
          </p>
        )}
        {titles && <WebSearch q={q} kind={kind} />}
      </div>
    </Shell>
  );
}
