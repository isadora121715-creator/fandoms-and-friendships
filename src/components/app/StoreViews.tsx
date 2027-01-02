import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { FolderHeart, LayoutGrid, Library, List as ListIcon, Store } from "lucide-react";
import { kindLabel, libraryQuery, meQuery, type Kind, type LibEntry, type Title } from "@/lib/db";
import { setStoreView, useStoreView } from "@/lib/prefs";
import {
  arrange,
  collectionOf,
  decadesOf,
  listProgress,
  NO_FILTERS,
  percent,
  SHELF_STATUS,
  SORTS,
  STORE_VIEWS,
  type Filters,
  type StoreView,
} from "@/lib/store-views";
import { cn } from "@/lib/utils";
import { CoverArt, CoverImage } from "./bits";
import { useMyLists } from "./Lists";

const ICON = { locadora: Store, galeria: LayoutGrid, lista: ListIcon, colecao: FolderHeart };
const PAGE = 60;
const NO_LIB: LibEntry[] = [];

/** Shelves, gallery, list or collection. The choice stays in this browser. */
export function ViewSwitch({ books }: { books?: boolean }) {
  const view = useStoreView();
  return (
    <div
      role="radiogroup"
      aria-label="Modo de visualização"
      className="mt-4 grid grid-cols-4 gap-1 rounded-lg bg-muted p-1 sm:inline-grid"
    >
      {(Object.keys(STORE_VIEWS) as StoreView[]).map((v) => {
        const shelves = books && v === "locadora";
        const Icon = shelves ? Library : ICON[v];
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={view === v}
            onClick={() => setStoreView(v)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs sm:flex-row sm:gap-1.5 sm:px-3 sm:text-sm",
              view === v ? "bg-card font-semibold shadow" : "text-muted-foreground",
            )}
          >
            <Icon className="h-4 w-4" /> {shelves ? "Estante" : STORE_VIEWS[v]}
          </button>
        );
      })}
    </div>
  );
}

function useMine() {
  const { data: me } = useQuery(meQuery);
  const { data: lib = NO_LIB } = useQuery({ ...libraryQuery(me?.id ?? ""), enabled: !!me });
  return { me, lib };
}

function SmallCover({
  t,
  className,
}: {
  t: Pick<Title, "id" | "kind" | "hue">;
  className?: string;
}) {
  return (
    <span
      className={cn("relative block aspect-[2/3] shrink-0 overflow-hidden rounded-md", className)}
    >
      <CoverArt id={t.id} kind={t.kind as Kind} hue={t.hue} />
      <CoverImage id={t.id} alt="" />
    </span>
  );
}

function Pick<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="block min-w-0 text-xs text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="mt-1 block w-full rounded-md border border-input bg-card px-2 py-1.5 text-sm text-foreground"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function More({ left, onClick }: { left: number; onClick: () => void }) {
  if (left <= 0) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="mx-auto mt-6 block rounded-lg border border-border px-5 py-2 text-sm font-semibold hover:border-primary"
    >
      Mostrar mais {Math.min(left, PAGE)} de {left}
    </button>
  );
}

function Gallery({ titles }: { titles: Title[] }) {
  return (
    <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 min-[480px]:grid-cols-4 sm:grid-cols-6 lg:grid-cols-8">
      {titles.map((t) => (
        <li key={t.id} className="min-w-0">
          <Link to="/titulo/$id" params={{ id: t.id }} title={t.name} className="group block">
            <SmallCover t={t} className="transition group-hover:brightness-110" />
            <span className="mt-1.5 line-clamp-2 text-xs font-semibold leading-tight group-hover:underline">
              {t.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {kindLabel[t.kind as Kind]}
              {t.year > 0 && ` · ${t.year}`}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Rows({ titles, mine }: { titles: Title[]; mine: Map<string, LibEntry> }) {
  return (
    <ul className="mt-4 divide-y divide-border border-y border-border">
      {titles.map((t) => {
        const e = mine.get(t.id);
        const rating = Number(e?.rating ?? 0);
        return (
          <li key={t.id}>
            <Link
              to="/titulo/$id"
              params={{ id: t.id }}
              className="group flex gap-3 py-2.5 sm:items-center"
            >
              <SmallCover t={t} className="w-12 self-start" />
              <span className="min-w-0 flex-1 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_9rem] sm:items-center sm:gap-4">
                <span className="block min-w-0">
                  <b className="block break-words leading-tight group-hover:underline">{t.name}</b>
                  <span className="block text-xs text-muted-foreground">
                    {[kindLabel[t.kind as Kind], ...(t.year > 0 ? [t.year] : []), ...t.genres].join(
                      " · ",
                    )}
                  </span>
                </span>
                <span className="line-clamp-2 text-xs text-muted-foreground">{t.info}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:mt-0 sm:flex-col sm:items-end">
                  {e?.status && <span className="font-semibold">{e.status}</span>}
                  {rating > 0 && <Rating value={rating} />}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
/** Stars as a picture: inside a link they must not be buttons. */
function Rating({ value }: { value: number }) {
  return (
    <span className="text-star" aria-label={`Sua nota: ${value.toLocaleString("pt-BR")}`}>
      ★ {value.toLocaleString("pt-BR")}
    </span>
  );
}

export function Ring({ value, label }: { value: number; label: string }) {
  const R = 34;
  const around = 2 * Math.PI * R;
  return (
    <span className="relative grid h-20 w-20 shrink-0 place-items-center">
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={R} fill="none" strokeWidth="7" className="stroke-muted" />
        {value > 0 && (
          <circle
            cx="40"
            cy="40"
            r={R}
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${(value / 100) * around} ${around}`}
            className="stroke-primary"
          />
        )}
      </svg>
      <b className="tabular-nums">
        {value}%<span className="sr-only"> {label}</span>
      </b>
    </span>
  );
}

const GROUP = 12;
function Group({ name, entries }: { name: string; entries: { titles: Title }[] }) {
  const [all, setAll] = useState(false);
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">
          {name} <span className="font-normal text-muted-foreground">{entries.length}</span>
        </h2>
        {entries.length > GROUP && (
          <button
            type="button"
            onClick={() => setAll(!all)}
            className="text-sm font-semibold hover:underline"
          >
            {all ? "Mostrar menos" : "Ver todos"}
          </button>
        )}
      </div>
      <Gallery titles={(all ? entries : entries.slice(0, GROUP)).map((e) => e.titles)} />
    </section>
  );
}

function CollectionView({ titles }: { titles: Title[] }) {
  const { me, lib } = useMine();
  const { data: lists } = useMyLists(me?.id ?? "");
  const inView = useMemo(() => new Set(titles.map((t) => t.id)), [titles]);
  const c = useMemo(() => collectionOf(lib, inView), [lib, inView]);
  const mine = useMemo(() => listProgress(lists?.lists ?? [], lib, inView), [lists, lib, inView]);
  return (
    <div>
      {c.total === 0 ? (
        <p className="mt-8 text-center text-muted-foreground">
          Nada da sua biblioteca por aqui ainda. Abra um título e marque o que você quer, está vendo
          ou já terminou.
        </p>
      ) : (
        <div className="mt-6 flex items-center gap-4">
          <Ring value={percent(c.done, c.total)} label="concluído" />
          <p>
            <b className="block text-lg">Sua coleção</b>
            <span className="text-sm text-muted-foreground">
              {c.done} de {c.total} {c.total === 1 ? "título concluído" : "títulos concluídos"}
            </span>
          </p>
        </div>
      )}
      {c.groups.map((g) => (
        <Group key={g.id} name={g.name} entries={g.entries} />
      ))}
      {lists?.supported && (
        <section className="mt-8">
          <h2 className="text-lg font-bold">Coleções pessoais</h2>
          {mine.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">
              As listas que você montar aparecem aqui, com o quanto já concluiu de cada uma.
            </p>
          ) : (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {mine.map(({ list, done, total }) => (
                <li key={list.id} className="min-w-0">
                  <Link
                    to="/listas/$id"
                    params={{ id: list.id }}
                    className="flex items-center gap-4 rounded-xl border border-border bg-card p-3 hover:border-primary"
                  >
                    <Ring value={percent(done, total)} label="concluído" />
                    <span className="min-w-0 flex-1">
                      <b className="line-clamp-2 break-words leading-tight">{list.name}</b>
                      <span className="text-xs text-muted-foreground">
                        {done} de {total} {total === 1 ? "concluído" : "concluídos"}
                      </span>
                      <span className="mt-2 flex gap-1.5">
                        {list.titles.slice(0, 5).map((t) => (
                          <SmallCover key={t.id} t={t} className="w-8 rounded" />
                        ))}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

/** The store in any mode but the shelves. `titles` already went through search and genre. */
export function StoreTitles({
  titles,
  view,
  genres,
  genre,
  onGenre,
}: {
  titles: Title[];
  view: Exclude<StoreView, "locadora">;
  /** For pages without their own genre buttons. */
  genres?: string[];
  genre?: string | null;
  onGenre?: (g: string | null) => void;
}) {
  const { lib } = useMine();
  const [f, setF] = useState<Filters>(NO_FILTERS);
  const [pages, setPages] = useState(1);
  const mine = useMemo(() => new Map(lib.map((e) => [e.title_id, e])), [lib]);
  const decades = useMemo(() => decadesOf(titles), [titles]);
  // A decade that is no longer on the shelves would hide everything without showing why.
  const decade = f.decade !== null && decades.includes(f.decade) ? f.decade : null;
  const list = useMemo(() => arrange(titles, mine, { ...f, decade }), [titles, mine, f, decade]);
  const change = (patch: Partial<Filters>) => {
    setF({ ...f, ...patch });
    setPages(1);
  };
  const genrePick = genres && onGenre && (
    <Pick
      label="Gênero"
      value={genre ?? ""}
      options={[["", "Todos"], ...genres.map((g) => [g, g] as const)]}
      onChange={(g) => onGenre(g || null)}
    />
  );
  if (view === "colecao")
    return (
      <>
        {genrePick && <div className="mt-4 max-w-xs">{genrePick}</div>}
        <CollectionView titles={titles} />
      </>
    );
  const shown = list.slice(0, pages * PAGE);
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-end sm:[&>label]:w-44">
        {genrePick}
        {view === "lista" && (
          <>
            <Pick
              label="Na sua biblioteca"
              value={f.status ?? ""}
              options={[
                ["", "Tudo"],
                ...Object.entries(SHELF_STATUS).map(([k, s]) => [k, s.name] as const),
                ["fora", "Ainda não tenho"],
              ]}
              onChange={(v) => change({ status: (v || null) as Filters["status"] })}
            />
            <Pick
              label="Década"
              value={decade === null ? "" : String(decade)}
              options={[["", "Todas"], ...decades.map((d) => [String(d), `Anos ${d}`] as const)]}
              onChange={(v) => change({ decade: v ? Number(v) : null })}
            />
          </>
        )}
        <Pick
          label="Ordenar por"
          value={f.sort}
          options={Object.entries(SORTS) as [Filters["sort"], string][]}
          onChange={(sort) => change({ sort })}
        />
      </div>
      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {list.length} {list.length === 1 ? "título" : "títulos"}
      </p>
      {view === "galeria" ? <Gallery titles={shown} /> : <Rows titles={shown} mine={mine} />}
      <More left={list.length - shown.length} onClick={() => setPages(pages + 1)} />
    </div>
  );
}
