import { kindPlural, type Kind, type LibEntry, type Title } from "@/lib/db";
import { ResultShelf, Shelf, type CaseNote } from "./Locadora";

/** Profile library dressed as the rental store: the person's own shelves. */
const KINDS: Kind[] = ["filme", "serie", "jogo"];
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

/** One shelf of favorites for each kind that has any. */
export function FavoriteShelves({ lib }: { lib: LibEntry[] }) {
  const favorites = lib.filter((l) => l.favorite);
  return KINDS.map((kind) => {
    const entries = ofKind(favorites, kind);
    if (entries.length === 0) return null;
    return (
      <Shelf
        key={kind}
        name={`${kindPlural[kind]} favorit${kind === "serie" ? "as" : "os"}`}
        titles={entries.map((l) => l.titles)}
        total={entries.length}
        notes={notesOf(entries)}
      />
    );
  });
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
