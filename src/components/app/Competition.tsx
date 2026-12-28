import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Trophy } from "lucide-react";
import {
  addMonths,
  COMPETITION_KINDS,
  countLabel,
  medalName,
  monthName,
  placeOf,
  type Place,
  type Score,
} from "@/lib/competition";
import { competition, type Competition as Data } from "@/lib/competition.functions";
import { kindPlural, type Kind } from "@/lib/db";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";
import { KIND_ICON, MedalCard, MedalIcon } from "./Medals";

export const competitionQuery = (month: string | null) => ({
  queryKey: ["competition", month],
  queryFn: () => competition({ data: { month } }),
  staleTime: 30_000,
});

const TITLE: Record<Kind, string> = {
  filme: "Quem viu mais filmes",
  serie: "Quem viu mais episódios",
  jogo: "Quem jogou mais jogos",
};
const EMPTY: Record<Kind, string> = {
  filme: "Ninguém marcou filmes neste mês.",
  serie: "Ninguém marcou episódios neste mês.",
  jogo: "Ninguém marcou jogos neste mês.",
};

export function Competition({ meId }: { meId: string }) {
  const [month, setMonth] = useState<string | null>(null);
  const { data, isLoading, isError } = useQuery({
    ...competitionQuery(month),
    placeholderData: keepPreviousData,
  });
  const [genreKind, setGenreKind] = useState<Kind>("filme");
  if (isLoading) return <p className="text-sm text-muted-foreground">Contando os pontos…</p>;
  if (isError)
    return (
      <p className="text-sm text-muted-foreground">
        Não deu para carregar a competição. Atualize a página para tentar de novo.
      </p>
    );
  if (!data)
    return <p className="text-sm text-muted-foreground">A competição ainda não está disponível.</p>;

  const running = data.month === data.current;
  const go = (n: number) => {
    const next = addMonths(data.month, n);
    setMonth(next >= data.current ? null : next);
  };
  const genres = data.genres.filter((g) => g.kind === genreKind);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Competição do mês</h1>
        <div className="flex items-center gap-1">
          <MonthButton label="Mês anterior" off={data.month <= data.first} onClick={() => go(-1)}>
            <ChevronLeft className="h-5 w-5" />
          </MonthButton>
          <span className="min-w-36 text-center text-sm font-semibold first-letter:uppercase">
            {monthName(data.month)}
          </span>
          <MonthButton label="Próximo mês" off={running} onClick={() => go(1)}>
            <ChevronRight className="h-5 w-5" />
          </MonthButton>
        </div>
      </div>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        {running
          ? "Vale o que vocês marcarem até o último dia do mês. Depois disso, as medalhas vão para o perfil."
          : "Mês encerrado. As medalhas já estão no perfil de cada um."}
      </p>

      {data.friends === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border p-8 text-center">
          <p className="font-semibold">
            {running ? "Falta alguém para competir com você" : "Você não competiu neste mês"}
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            A competição é entre pessoas que se seguem: você segue e a pessoa segue você de volta.
          </p>
          <Link
            to="/descobrir"
            className="mt-4 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Encontrar pessoas
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {COMPETITION_KINDS.map((k) => (
              <Board key={k} kind={k} data={data} meId={meId} />
            ))}
          </div>

          <h2 className="mt-10 text-xl font-bold">
            {running ? "Medalhas que você está ganhando" : "Medalhas que você ganhou"}
          </h2>
          {data.medals.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {running
                ? "Nenhuma por enquanto. Marque o que assistir e jogar para entrar na disputa."
                : "Nenhuma neste mês."}
            </p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.medals.map((m) => (
                <MedalCard key={`${m.kind}-${m.genre}`} medal={m} />
              ))}
            </ul>
          )}

          <h2 className="mt-10 text-xl font-bold">Medalhas de ouro por gênero</h2>
          <div className="mt-3 flex gap-2">
            {COMPETITION_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={genreKind === k}
                onClick={() => setGenreKind(k)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm",
                  genreKind === k
                    ? "bg-brand font-semibold text-primary-foreground"
                    : "border border-border text-muted-foreground",
                )}
              >
                {kindPlural[k]}
              </button>
            ))}
          </div>
          {genres.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Ninguém chegou ao mínimo ainda: 2 filmes, 5 episódios ou 2 jogos do mesmo gênero.
            </p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {genres.map((g) => (
                <li
                  key={g.genre}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
                >
                  <MedalIcon medal={{ ...g, place: 1 }} />
                  <div className="min-w-0 text-sm">
                    <p className="font-bold leading-tight">{g.genre}</p>
                    <p className="truncate">{namesOf(g.top, data, meId)}</p>
                    <p className="text-muted-foreground">{countLabel(g.kind, g.top[0]!.n)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function namesOf(top: Score[], data: Data, meId: string) {
  return top
    .map((s) =>
      s.id === meId ? "Você" : (data.people.find((p) => p.id === s.id)?.display_name ?? "Alguém"),
    )
    .join(", ");
}

function MonthButton({
  label,
  off,
  onClick,
  children,
}: {
  label: string;
  off: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={off}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-md border border-border disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Board({ kind, data, meId }: { kind: Kind; data: Data; meId: string }) {
  const [all, setAll] = useState(false);
  const list = data.boards[kind];
  const Icon = KIND_ICON[kind];
  // Your own line always shows, even far from the top.
  const shown = all ? list : list.filter((s, i) => i < 5 || s.id === meId);
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 font-bold">
        <Icon className="h-4 w-4 text-primary" /> {TITLE[kind]}
      </h2>
      {list.length === 0 && <p className="mt-3 text-sm text-muted-foreground">{EMPTY[kind]}</p>}
      <ol className="mt-3 space-y-1">
        {shown.map((s) => {
          const p = data.people.find((x) => x.id === s.id);
          if (!p) return null;
          const place = placeOf(list, s.n);
          return (
            <li
              key={s.id}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm",
                s.id === meId && "bg-accent font-semibold",
              )}
            >
              {place <= 3 ? (
                <span className="relative h-9 w-8 shrink-0">
                  <MedalIcon
                    medal={{ kind, genre: null, place: place as Place }}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-[0.55]"
                  />
                </span>
              ) : (
                <span className="w-8 shrink-0 text-center text-muted-foreground">{place}º</span>
              )}
              <Avatar name={p.display_name} hue={p.avatar_hue} size={28} src={p.avatar_url} />
              <Link
                to="/u/$username"
                params={{ username: p.username }}
                className="min-w-0 flex-1 truncate hover:underline"
              >
                {s.id === meId ? "Você" : p.display_name}
              </Link>
              <span className="shrink-0 tabular-nums" aria-label={countLabel(kind, s.n)}>
                {s.n}
              </span>
            </li>
          );
        })}
      </ol>
      {list.length > shown.length && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-2 text-sm font-semibold text-primary"
        >
          Ver todos
        </button>
      )}
    </section>
  );
}

/** Feed card: your position in each ranking, linking to the competition. */
export function CompetitionCard({ meId }: { meId: string }) {
  const { data } = useQuery(competitionQuery(null));
  if (!data) return null;
  return (
    <Link
      to="/competicao"
      className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 hover:border-primary"
    >
      <Trophy className="h-8 w-8 shrink-0 text-primary" />
      <span className="min-w-0 text-sm">
        <b className="block text-base">Competição do mês</b>
        <span className="text-muted-foreground">
          {data.friends === 0
            ? "Siga amigos que seguem você para competir."
            : COMPETITION_KINDS.map((k) => {
                const mine = data.boards[k].find((s) => s.id === meId);
                return `${kindPlural[k]}: ${mine ? `${placeOf(data.boards[k], mine.n)}º lugar` : "sem pontos"}`;
              }).join(" · ")}
        </span>
      </span>
    </Link>
  );
}
