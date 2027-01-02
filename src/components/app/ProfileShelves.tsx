import { kindPlural, type Kind, type LibEntry, type Title } from "@/lib/db";
import { inProgress, isWish, type ShelfId } from "@/lib/universe";
import { ResultShelf, Shelf, ShelfWall, type CaseNote } from "./Locadora";

/** Profile library dressed as the rental store: the person's own shelves. */
const KINDS: Kind[] = ["filme", "serie", "jogo", "livro"];
type Entry = LibEntry & { titles: Title };

const ofKind = (lib: LibEntry[], kind: Kind) =>
  lib.filter((l): l is Entry => l.titles?.kind === kind);

/** Where the person is with a title, for the shelf tag, and their rating, for the cover. */
export function entryNote(l: LibEntry): CaseNote {
  const where =
    l.platform ?? (l.season ? `T${l.season}${l.episode ? ` · E${l.episode}` : ""}` : null);
  return {
    caption: [where, l.status].filter(Boolean).join(" · ") || null,
    badge:
      l.rating != null
        ? `★ ${Number(l.rating).toLocaleString("pt-BR", { minimumFractionDigits: 1 })}`
        : null,
  };
}

const notesOf = (entries: Entry[]) =>
  Object.fromEntries(entries.map((l) => [l.titles.id, entryNote(l)]));

const FAVORITES: ShelfId[] = ["fav-filme", "fav-serie", "fav-jogo", "fav-livro"];
const isEntry = (l: LibEntry): l is Entry => !!l.titles;

/** The shelves above the tabs: favorites of each kind and the extra ones the person turned on. */
export function FavoriteShelves({
  lib,
  show = FAVORITES,
}: {
  lib: LibEntry[];
  show?: readonly ShelfId[];
}) {
  const favorites = lib.filter((l) => l.favorite);
  const shelves: { id: ShelfId; name: string; entries: Entry[] }[] = [
    ...KINDS.map((kind) => ({
      id: `fav-${kind}` as const,
      name: `${kindPlural[kind]} favorit${kind === "serie" ? "as" : "os"}`,
      entries: ofKind(favorites, kind),
    })),
    { id: "andamento", name: "Em andamento", entries: lib.filter(inProgress).filter(isEntry) },
    { id: "desejos", name: "Quero ver, jogar e ler", entries: lib.filter(isWish).filter(isEntry) },
  ];
  return (
    <ShelfWall>
      {shelves
        .filter((s) => show.includes(s.id) && s.entries.length > 0)
        .map((s) => (
          <Shelf
            key={s.id}
            name={s.name}
            titles={s.entries.map((l) => l.titles)}
            total={s.entries.length}
            notes={notesOf(s.entries)}
          />
        ))}
    </ShelfWall>
  );
}

/** Everything of one kind in the library, on as many shelves as it needs. */
export function LibraryShelf({ lib, kind }: { lib: LibEntry[]; kind: Kind }) {
  const entries = ofKind(lib, kind);
  if (entries.length === 0)
    return <p className="mt-4 text-sm text-muted-foreground">Esta prateleira está vazia.</p>;
  return (
    <ResultShelf
      name={kindPlural[kind]}
      titles={entries.map((l) => l.titles)}
      notes={notesOf(entries)}
    />
  );
}
