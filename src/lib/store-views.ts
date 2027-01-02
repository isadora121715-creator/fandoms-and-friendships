import type { LibEntry, Title } from "./db";
import type { UserList } from "./lists.functions";
import { inProgress, isDone, isWish, withTitle, type Entry } from "./universe";

/** Ways of looking at the store, besides the shelves. */
export const STORE_VIEWS = {
  locadora: "Locadora",
  galeria: "Galeria",
  lista: "Lista",
  colecao: "Coleção",
} as const;
export type StoreView = keyof typeof STORE_VIEWS;

/** How a title is in your library, in the order the collection shows it. */
export const SHELF_STATUS = {
  andamento: { name: "Em andamento", test: inProgress },
  quero: { name: "Na sua fila", test: isWish },
  concluido: { name: "Concluídos", test: isDone },
  favorito: { name: "Favoritos", test: (e: LibEntry) => !!e.favorite },
  pausado: { name: "Pausados", test: (e: LibEntry) => e.status === "Pausado" },
  abandonado: { name: "Abandonados", test: (e: LibEntry) => e.status === "Abandonado" },
} as const;
export type ShelfStatus = keyof typeof SHELF_STATUS;

export const SORTS = {
  nome: "Nome",
  novos: "Mais novos",
  antigos: "Mais antigos",
  nota: "Sua nota",
} as const;
export type Sort = keyof typeof SORTS;
export type Filters = {
  sort: Sort;
  /** null = any; "fora" = not in your library. */
  status: ShelfStatus | "fora" | null;
  decade: number | null;
};
export const NO_FILTERS: Filters = { sort: "nome", status: null, decade: null };

export const decadeOf = (year: number) => Math.floor(year / 10) * 10;
export const decadesOf = (titles: Title[]) =>
  [...new Set(titles.filter((t) => t.year > 0).map((t) => decadeOf(t.year)))].sort((a, b) => b - a);

const byName = (a: Title, b: Title) => a.name.localeCompare(b.name, "pt-BR", { numeric: true });

export function arrange(titles: Title[], mine: Map<string, LibEntry>, f: Filters): Title[] {
  const kept = titles.filter((t) => {
    const e = mine.get(t.id);
    if (f.status === "fora" && e) return false;
    if (f.status && f.status !== "fora" && !(e && SHELF_STATUS[f.status].test(e))) return false;
    return f.decade === null || (t.year > 0 && decadeOf(t.year) === f.decade);
  });
  const rating = (t: Title) => Number(mine.get(t.id)?.rating ?? 0);
  return kept.sort((a, b) => {
    // Titles without a year go last in both directions.
    if (f.sort === "novos") return b.year - a.year || byName(a, b);
    if (f.sort === "antigos") return (a.year || Infinity) - (b.year || Infinity) || byName(a, b);
    if (f.sort === "nota") return rating(b) - rating(a) || byName(a, b);
    return byName(a, b);
  });
}

export type Collection = {
  groups: { id: ShelfStatus; name: string; entries: Entry[] }[];
  /** Everything of yours in view, and how much of it is finished. */
  total: number;
  done: number;
};
/** Your titles among the ones in view, by status. Favourites repeat titles of other groups. */
export function collectionOf(lib: LibEntry[], inView: Set<string>): Collection {
  const mine = withTitle(lib).filter((e) => inView.has(e.title_id));
  return {
    groups: (Object.keys(SHELF_STATUS) as ShelfStatus[]).flatMap((id) => {
      const entries = mine.filter(SHELF_STATUS[id].test);
      return entries.length ? [{ id, name: SHELF_STATUS[id].name, entries }] : [];
    }),
    total: mine.length,
    done: mine.filter(isDone).length,
  };
}

/** Your lists with something in view, and how much of each you finished. */
export function listProgress(lists: UserList[], lib: LibEntry[], inView: Set<string>) {
  const done = new Set(lib.filter(isDone).map((e) => e.title_id));
  return lists
    .filter((l) => l.titles.some((t) => inView.has(t.id)))
    .map((list) => ({
      list,
      total: list.titles.length,
      done: list.titles.filter((t) => done.has(t.id)).length,
    }));
}
export const percent = (done: number, total: number) =>
  total ? Math.round((done / total) * 100) : 0;
