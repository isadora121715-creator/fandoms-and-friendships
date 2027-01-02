import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Home,
  Gamepad2,
  Joystick,
  Tv,
  Film,
  User,
  Sparkles,
  Users,
  Search,
  LogOut,
  Mail,
  MessagesSquare,
} from "lucide-react";
import { useEffect, useMemo, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { meQuery, SEED_MIN_TITLES, titlesQuery } from "@/lib/db";
import { waitingDuels } from "@/lib/arcade.functions";
import { seedCatalog, seedReleases } from "@/lib/catalog.functions";
import { BOOK_IDS } from "@/lib/books-index";
import { booksQuery } from "@/lib/books";
import { seedBooks } from "@/lib/books.functions";
import { MUSICAL_IDS, RELEASE_DATES, UNDATED } from "@/lib/releases";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";
import { inboxQuery } from "./Safety";
import { NotificationBell } from "./Notifications";
import { Footer } from "./Footer";
import { AppearanceMenu, WallpaperLayer } from "./Appearance";

const main = [
  { to: "/feed", label: "Feed", icon: Home },
  { to: "/jogos", label: "Jogos", icon: Gamepad2 },
  { to: "/series", label: "Séries", icon: Tv },
  { to: "/filmes", label: "Filmes", icon: Film },
  { to: "/livros", label: "Livros", icon: BookOpen },
] as const;
const community = [
  { to: "/comunidades", label: "Comunidades", icon: Users },
  { to: "/descobrir", label: "Descobrir", icon: Sparkles },
  { to: "/grupos", label: "Clubes", icon: MessagesSquare },
  { to: "/arcade", label: "Arcade", icon: Joystick },
] as const;

/** Something new behind a menu icon. */
const Dot = () => <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-primary" />;

export function Logo() {
  return (
    <Link to="/" className="font-display text-xl font-extrabold">
      <span className="text-brand">lore</span>box
    </Link>
  );
}

/** Runs an import at most once per visit, then reloads the catalog. */
function useImportOnce(needed: boolean, key: string, run: () => Promise<unknown>) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!needed) return;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage unavailable: try anyway, the import is idempotent */
    }
    run()
      .then(() =>
        Promise.all([
          qc.invalidateQueries({ queryKey: ["titles"] }),
          qc.invalidateQueries({ queryKey: ["books"] }),
        ]),
      )
      .catch((e) => console.warn("Catalog import failed", e));
  }, [needed, key, run, qc]);
}

const importCatalog = () => seedCatalog();
const importReleases = () => seedReleases();
const importBooks = () => seedBooks();

/** Imports the spreadsheet catalog, then the releases and the musicals, when they aren't there yet. */
function useEnsureCatalog() {
  const { data: titles } = useQuery(titlesQuery);
  const empty = !!titles && titles.length < SEED_MIN_TITLES;
  const outdated = useMemo(() => {
    const ids = new Set(titles?.map((t) => t.id));
    return [...Object.keys(RELEASE_DATES), ...UNDATED, ...MUSICAL_IDS].some((id) => !ids.has(id));
  }, [titles]);
  useImportOnce(empty, "lorebox_seeded", importCatalog);
  useImportOnce(!!titles && !empty && outdated, "lorebox_extras", importReleases);
  // Answers null while the book tables don't exist.
  const { data: books } = useQuery(booksQuery);
  const noBooks = useMemo(() => !!books && BOOK_IDS.some((id) => !books.has(id)), [books]);
  useImportOnce(!!titles && !empty && noBooks, "lorebox_books", importBooks);
}

export function Shell({ children }: { children: ReactNode }) {
  const { data: me } = useQuery(meQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  useEnsureCatalog();
  const { data: inbox } = useQuery({ ...inboxQuery, enabled: !!me });
  const { data: duels } = useQuery({
    queryKey: ["arcade-waiting"],
    queryFn: () => waitingDuels(),
    enabled: !!me,
    staleTime: 60_000,
  });
  const alerts: Record<string, string | false> = {
    "/arcade": !!duels && "Arcade, há desafios para você",
  };
  const unread = inbox?.conversations.some((c) => c.unread) ?? false;
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", search: { redirect: undefined }, replace: true });
  }
  const linkCls =
    "flex items-center gap-2 rounded-md px-1.5 py-1.5 text-sm lg:px-3 text-muted-foreground hover:text-foreground";
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <WallpaperLayer />
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {main.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={linkCls}
                activeProps={{ className: "bg-primary font-semibold !text-primary-foreground" }}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
              </Link>
            ))}
            <span className="mx-1 h-5 w-px bg-border" />
            {community.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                aria-label={alerts[n.to] || n.label}
                className={linkCls}
                activeProps={{ className: "bg-primary font-semibold !text-primary-foreground" }}
              >
                <span className="relative">
                  <n.icon className="h-4 w-4" />
                  {alerts[n.to] && <Dot />}
                </span>
                <span className="hidden xl:inline">{n.label}</span>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            {community.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                aria-label={alerts[n.to] || n.label}
                className="relative text-muted-foreground md:hidden"
                activeProps={{ className: "text-primary" }}
              >
                <n.icon className="h-5 w-5" />
                {alerts[n.to] && <Dot />}
              </Link>
            ))}
            <Link
              to="/explorar"
              aria-label="Buscar"
              className="text-muted-foreground hover:text-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <Search className="h-5 w-5 md:h-4 md:w-4" />
            </Link>
            {inbox?.supported && (
              <Link
                to="/mensagens"
                aria-label={unread ? "Mensagens, há novas" : "Mensagens"}
                className="relative text-muted-foreground hover:text-foreground"
                activeProps={{ className: "text-primary" }}
              >
                <Mail className="h-5 w-5 md:h-4 md:w-4" />
                {unread && <Dot />}
              </Link>
            )}
            <NotificationBell enabled={!!me} />
            <AppearanceMenu />
            {me && (
              <Link
                to="/perfil"
                aria-label="Meu perfil"
                title={`@${me.username}`}
                className="hidden shrink-0 md:block"
              >
                <Avatar name={me.display_name} hue={me.avatar_hue} size={28} src={me.avatar_url} />
              </Link>
            )}
            <button
              onClick={signOut}
              aria-label="Sair"
              className="text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <Footer />
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-border bg-background/95 backdrop-blur md:hidden">
        {[...main, { to: "/perfil", label: "Perfil", icon: User } as const].map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className="flex flex-col items-center gap-1 py-2 text-[11px] text-muted-foreground"
            activeProps={{ className: "text-primary" }}
          >
            <n.icon className="h-5 w-5" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
