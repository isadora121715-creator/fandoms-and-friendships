import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { searchLists } from "@/lib/lists.functions";
import { kindLabel, titlesQuery, type Kind, type Profile, type Title } from "@/lib/db";
import { isReleaseShelf, notOutYet, releaseBadge, type Seasons } from "@/lib/releases";
import { buildShelves, matchTitles } from "@/lib/shelves";
import { useNewSeasons } from "@/lib/tvmaze";
import { useStoreView } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { Avatar, CoverArt, CoverImage } from "./bits";
import { ClerkTip, useMyClerk } from "./Clerk";
import { ClerkFace } from "./ClerkFace";
import { AddToGenre, EditGenre, useSortedShelves } from "./GenreShelf";
import { ListCard } from "./Lists";
import { StoreTitles, ViewSwitch } from "./StoreViews";
import { WebSearch } from "./WebSearch";

const AISLES: { k: Kind | "all"; l: string }[] = [
  { k: "all", l: "Tudo" },
  { k: "jogo", l: "Jogos" },
  { k: "serie", l: "Séries" },
  { k: "filme", l: "Filmes" },
  { k: "livro", l: "Livros" },
];

/** Text on a rental box: over the bottom of the cover, and in place of kind and year on its tag. */
export type CaseNote = { badge?: string | null; caption?: string | null };

/** A title as a rental box (tape for films, box set for series, game case) with its shelf tag. */
function RentalCase({ t, badge, caption }: { t: Title } & CaseNote) {
  const kind = t.kind as Kind;
  return (
    <Link
      to="/titulo/$id"
      params={{ id: t.id }}
      className="group block px-2 outline-none"
      title={t.name}
    >
      <div
        className={cn(
          "rental-case relative flex aspect-[2/3] overflow-hidden transition-transform duration-200 group-hover:-translate-y-2 group-focus-visible:-translate-y-2 group-focus-visible:ring-2 group-focus-visible:ring-ring motion-reduce:transition-none",
          kind === "jogo" && "flex-col",
          kind === "serie" && "rental-boxset",
          kind === "livro" && "book-case",
        )}
      >
        {kind === "filme" && <span aria-hidden className="tape-spine w-[9%] shrink-0" />}
        {kind === "livro" && (
          <span
            aria-hidden
            className="book-spine w-[7%] shrink-0"
            style={{ backgroundColor: `oklch(0.36 0.08 ${t.hue})` }}
          />
        )}
        {kind === "jogo" && (
          <span
            aria-hidden
            className="shrink-0 px-2 py-0.5 text-[10px] font-bold text-white"
            style={{ background: `oklch(0.42 0.13 ${t.hue})` }}
          >
            Jogo
          </span>
        )}
        <span className="relative min-h-0 flex-1 overflow-hidden">
          <CoverArt id={t.id} kind={kind} hue={t.hue} />
          <CoverImage id={t.id} alt="" />
          {badge && (
            <span className="absolute inset-x-0 bottom-0 bg-brand px-1 py-1 text-center text-[11px] font-bold leading-tight text-primary-foreground">
              {badge}
            </span>
          )}
        </span>
      </div>
      <div className="flex h-16 items-center">
        <div className="shelf-tag w-full px-1.5 py-1">
          <p className="line-clamp-2 text-xs font-bold leading-tight group-hover:underline">
            {t.name}
          </p>
          <p className="truncate text-[11px] leading-tight opacity-75">
            {caption ??
              (kind === "livro" && t.info ? t.info : null) ??
              `${kindLabel[kind]}${t.year > 0 ? ` · ${t.year}` : ""}`}
          </p>
        </div>
      </div>
    </Link>
  );
}

function AisleSign({ children }: { children: string }) {
  return <h2 className="aisle-sign px-4 py-1.5 text-sm sm:text-base">{children}</h2>;
}

/** Keeps short shelves side by side instead of one per row. */
export const ShelfWall = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-x-5">{children}</div>
);

/** One shelf, as wide as its titles; when they don't fit the page it scrolls sideways. */
export function Shelf({
  name,
  titles,
  total,
  onOpen,
  action,
  genre,
  seasons,
  notes,
}: {
  name: string;
  titles: Title[];
  total: number;
  onOpen?: () => void;
  action?: ReactNode;
  genre?: string | null;
  seasons?: Seasons;
  /** By title id. */
  notes?: Record<string, CaseNote>;
}) {
  const row = useRef<HTMLUListElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = row.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setScrolls(el.scrollWidth > el.clientWidth + 1));
    watch.observe(el);
    return () => watch.disconnect();
  }, [titles.length]);
  const slide = (dir: 1 | -1) =>
    row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" });
  const arrow =
    "hidden h-8 w-8 place-items-center rounded-md border border-border bg-card text-foreground hover:border-primary sm:grid";
  return (
    <section className="mt-8 w-fit max-w-full">
      <div className="flex items-end justify-between gap-3 px-3">
        <AisleSign>{name}</AisleSign>
        <div className="flex items-center gap-2 pb-1.5">
          {action}
          {onOpen && total > titles.length && (
            <button
              onClick={onOpen}
              className="whitespace-nowrap text-sm font-semibold hover:underline"
            >
              Ver os {total}
            </button>
          )}
          {scrolls && (
            <>
              <button onClick={() => slide(-1)} aria-label={`Voltar em ${name}`} className={arrow}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button onClick={() => slide(1)} aria-label={`Avançar em ${name}`} className={arrow}>
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
      <ul ref={row} className="shelf shelf-row no-scrollbar flex overflow-x-auto px-2 pt-5">
        {titles.map((t) => (
          <li key={t.id} className="relative -mt-5 w-32 shrink-0 pt-5 sm:w-40">
            <RentalCase
              t={t}
              badge={isReleaseShelf(genre) ? releaseBadge(t, genre, seasons) : null}
              {...notes?.[t.id]}
            />
            {genre && !isReleaseShelf(genre) && <EditGenre title={t} genre={genre} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The clerk asks for a genre (null = any) and picks a random title of it from the ones in view. */
export function useClerk(pool: Title[]) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  const [tipId, setTipId] = useState<string | null>(null);
  const genres = useMemo(() => {
    const count = new Map<string, number>();
    pool.forEach((t) => t.genres.forEach((g) => count.set(g, (count.get(g) ?? 0) + 1)));
    return [...count].sort((a, b) => b[1] - a[1]).map(([g]) => g);
  }, [pool]);
  const of = (genre: string | null) => pool.filter((t) => !genre || t.genres.includes(genre));
  const tip = pool.find((t) => t.id === tipId) ?? null;
  return {
    open,
    genres,
    tip,
    /** The genre asked for; undefined until the person chooses. */
    chosen: tip ? chosen : undefined,
    canAsk: pool.length > 0,
    hasMore: chosen !== undefined && of(chosen).length > 1,
    toggle: () => setOpen(!open),
    ask: (genre: string | null) => {
      const others = of(genre).filter((t) => t.id !== tipId);
      setChosen(genre);
      setTipId(others[Math.floor(Math.random() * others.length)]?.id ?? tipId);
    },
    dismiss: () => {
      setOpen(false);
      setTipId(null);
    },
  };
}
type Clerk = ReturnType<typeof useClerk>;

export function StoreButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 rounded-md px-3 py-1.5 text-sm font-semibold",
        active ? "bg-brand text-primary-foreground" : "bg-white/12 hover:bg-white/20",
      )}
    >
      {children}
    </button>
  );
}

/** Awning, sign, search field and filter buttons at the top of every store page. */
export function StoreFront({
  sign,
  intro,
  label,
  placeholder,
  q,
  onSearch,
  clerk,
  books,
  children,
}: {
  sign: string;
  intro?: string;
  label: string;
  placeholder: string;
  q: string;
  onSearch: (q: string) => void;
  clerk: Clerk;
  /** The book store: spines on a shelf instead of the awning, and a bookseller at the counter. */
  books?: boolean;
  children?: ReactNode;
}) {
  const { clerk: who } = useMyClerk();
  return (
    <div className="overflow-hidden rounded-xl">
      <div aria-hidden className={books ? "store-spines h-14" : "store-awning h-8"} />
      <div className="store-front px-4 pb-6 pt-5 sm:px-8">
        <h1 className="store-sign text-3xl sm:text-5xl">{sign}</h1>
        {intro && <p className="mt-2 text-sm sm:text-base">{intro}</p>}
        <div className="relative mt-5">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => onSearch(e.target.value)}
            aria-label={label}
            placeholder={placeholder}
            className="w-full rounded-lg border border-input bg-background py-3.5 pl-11 pr-11 text-foreground outline-none placeholder:text-sm focus-visible:ring-2 focus-visible:ring-ring sm:placeholder:text-base"
          />
          {q && (
            <button
              onClick={() => onSearch("")}
              aria-label="Limpar pesquisa"
              className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-6">
          <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto sm:flex-wrap">
            {children}
          </div>
          <button
            onClick={clerk.toggle}
            disabled={!clerk.canAsk}
            aria-expanded={clerk.open}
            className="flex shrink-0 items-center gap-2 self-start text-sm font-semibold underline underline-offset-4 disabled:opacity-60"
          >
            <ClerkFace c={who} size={32} />
            {who.name
              ? `Pedir dica para ${who.name}`
              : books
                ? "Pedir dica ao livreiro"
                : "Pedir dica ao balconista"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Up to this many titles the shelf is only as wide as they are. */
const FEW = 6;

/** Filtered titles, laid out on as many shelves as they need. */
export function ResultShelf({
  name,
  titles,
  onBack,
  action,
  genre,
  seasons,
  notes,
}: {
  name: string;
  titles: Title[];
  onBack?: () => void;
  action?: ReactNode;
  genre?: string | null;
  seasons?: Seasons;
  /** By title id. */
  notes?: Record<string, CaseNote>;
}) {
  const few = titles.length <= FEW;
  return (
    <section className={cn("mt-8", few && "w-fit max-w-full")}>
      <div className="flex items-end justify-between gap-3 px-3">
        <AisleSign>{name}</AisleSign>
        <div className="flex items-center gap-3 pb-1.5 text-sm">
          {action}
          <span className="hidden whitespace-nowrap text-muted-foreground sm:inline">
            {titles.length} {titles.length === 1 ? "título" : "títulos"}
          </span>
          {onBack && (
            <button onClick={onBack} className="font-semibold hover:underline">
              Voltar
            </button>
          )}
        </div>
      </div>
      <ul
        className={cn(
          "shelf shelf-grid",
          few ? "flex flex-wrap" : "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6",
        )}
      >
        {titles.map((t) => (
          <li key={t.id} className={cn("relative pt-5", few && "w-36 shrink-0 sm:w-44")}>
            <RentalCase
              t={t}
              badge={isReleaseShelf(genre) ? releaseBadge(t, genre, seasons) : null}
              {...notes?.[t.id]}
            />
            {genre && !isReleaseShelf(genre) && <EditGenre title={t} genre={genre} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Someone found by the search, shown as a store membership card. */
function MemberCard({ u }: { u: Profile }) {
  return (
    <Link
      to="/u/$username"
      params={{ username: u.username }}
      className="block overflow-hidden rounded-lg border border-border bg-card hover:border-primary"
    >
      <p className="store-front px-3 py-1 text-xs font-bold">Carteirinha de sócio</p>
      <div className="flex items-center gap-3 p-3">
        <Avatar name={u.display_name} hue={u.avatar_hue} size={40} src={u.avatar_url} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{u.display_name}</p>
          <p className="truncate text-xs text-muted-foreground">@{u.username}</p>
        </div>
      </div>
    </Link>
  );
}

/** Search page dressed as a video rental store: browse the shelves or ask at the counter. */
export function Locadora() {
  const [q, setQ] = useState("");
  const [k, setK] = useState<Kind | "all">("all");
  const [genre, setGenre] = useState<string | null>(null);
  const { data: titles, isLoading, isError } = useQuery(titlesQuery);
  useSortedShelves(titles);
  const seasons = useNewSeasons(titles);
  const view = useStoreView();
  const ql = q.trim().toLowerCase();
  const plus = (g: string) => <AddToGenre genre={g} kind={k === "all" ? undefined : k} />;
  const { data: people } = useQuery({
    queryKey: ["people", ql],
    enabled: ql.length >= 2,
    queryFn: async () =>
      (
        await supabase
          .from("profiles")
          .select("*")
          .or(
            `username.ilike.%${ql.replace(/[%,()]/g, "")}%,display_name.ilike.%${ql.replace(/[%,()]/g, "")}%`,
          )
          .limit(8)
      ).data ?? [],
  });
  const { data: lists } = useQuery({
    queryKey: ["list-search", ql],
    enabled: ql.length >= 2,
    queryFn: () => searchLists({ data: { q: ql } }),
  });

  const inAisle = useMemo(
    () => (titles ?? []).filter((t) => k === "all" || t.kind === k),
    [titles, k],
  );
  // The clerk only suggests what is already out.
  const inStock = useMemo(() => inAisle.filter((t) => !notOutYet(t)), [inAisle]);
  const clerk = useClerk(inStock);
  const shelves = useMemo(() => buildShelves(inAisle, seasons), [inAisle, seasons]);
  const browsing = !ql && !genre;
  const found = browsing ? [] : matchTitles(inAisle, ql, genre, seasons);

  const genres = useMemo(() => {
    const all = [...new Set(inAisle.flatMap((t) => t.genres))].sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    );
    return [...shelves.map((s) => s.genre).filter(isReleaseShelf), ...all];
  }, [inAisle, shelves]);

  function changeAisle(next: Kind | "all") {
    setK(next);
    setGenre(null);
    clerk.dismiss();
  }

  return (
    <>
      <StoreFront
        sign="Locadora Lorebox"
        label="Pesquisar na locadora"
        placeholder="Título, gênero, pessoa, lista"
        q={q}
        onSearch={setQ}
        clerk={clerk}
      >
        {AISLES.map((a) => (
          <StoreButton key={a.k} active={k === a.k} onClick={() => changeAisle(a.k)}>
            {a.l}
          </StoreButton>
        ))}
      </StoreFront>

      <ClerkTip clerk={clerk} pool={inStock} />
      <ViewSwitch />

      {ql.length >= 2 && people && people.length > 0 && (
        <section className="mt-6">
          <h2 className="font-bold">Pessoas</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {people.map((u) => (
              <MemberCard key={u.id} u={u} />
            ))}
          </div>
        </section>
      )}
      {ql.length >= 2 && lists && lists.length > 0 && (
        <section className="mt-6">
          <h2 className="font-bold">Listas públicas</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lists.map((l) => (
              <ListCard key={l.id} list={l} showOwner />
            ))}
          </div>
        </section>
      )}

      {isLoading && <p className="mt-8 text-sm text-muted-foreground">Arrumando as prateleiras…</p>}
      {isError && (
        <p className="mt-8 text-sm text-muted-foreground">
          Não deu para carregar o catálogo. Atualize a página para tentar de novo.
        </p>
      )}

      {view !== "locadora" && titles && (browsing || found.length > 0) && (
        <StoreTitles
          titles={browsing ? inAisle : found}
          view={view}
          genres={genres}
          genre={genre}
          onGenre={setGenre}
        />
      )}
      {view === "locadora" && browsing && (
        <ShelfWall>
          {shelves.map((s) => (
            <Shelf
              key={`${k}-${s.name}`}
              name={s.name}
              titles={s.titles}
              total={s.total}
              genre={s.genre}
              seasons={seasons}
              {...(s.genre ? { onOpen: () => setGenre(s.genre), action: plus(s.genre) } : {})}
            />
          ))}
        </ShelfWall>
      )}

      {view === "locadora" && !browsing && found.length > 0 && (
        <ResultShelf
          name={genre ?? "Resultados"}
          titles={found}
          genre={genre}
          seasons={seasons}
          {...(genre ? { onBack: () => setGenre(null), action: plus(genre) } : {})}
        />
      )}
      {!browsing && titles && found.length === 0 && (
        <p className="mt-10 text-center text-muted-foreground">
          {ql ? `Não temos “${q.trim()}” nas prateleiras.` : "Esta prateleira está vazia."}
        </p>
      )}
      {titles && <WebSearch q={q} {...(k === "all" ? {} : { kind: k })} />}
    </>
  );
}
