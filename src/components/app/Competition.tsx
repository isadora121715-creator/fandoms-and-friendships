import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { toast } from "sonner";
import {
  COMPETITION_KINDS,
  countLabel,
  currentMonth,
  medalName,
  placeOf,
  type Place,
  type Score,
} from "@/lib/competition";
import { competition, type Competition as Data } from "@/lib/competition.functions";
import { kindPlural, type Kind } from "@/lib/db";
import { myGroups } from "@/lib/groups.functions";
import type { Person } from "@/lib/people-db";
import { amount, CATEGORIES, isSeason, type Category, type Entry } from "@/lib/rankings";
import { rankings, setPublicRanking, type Rankings, type Scope } from "@/lib/rankings.functions";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";
import { Challenges, Champions, Fandoms, Goals } from "./CompetitionMore";
import { CATEGORY_ICON, MedalCard, MedalIcon } from "./Medals";
import { Chip, Note, PeriodPicker } from "./PeriodPicker";

export const competitionQuery = (month: string | null) => ({
  queryKey: ["competition", month],
  queryFn: () => competition({ data: { month } }),
  staleTime: 30_000,
});
export const rankingsQuery = (scope: Scope, period: string) => ({
  queryKey: ["rankings", scope, period],
  queryFn: () => rankings({ data: { scope, period } }),
  staleTime: 30_000,
});

export const COMPETITION_TABS = {
  ranking: "Ranking",
  fandoms: "Fandoms",
  desafios: "Desafios",
  metas: "Metas",
  campeoes: "Campeões",
} as const;
export type CompetitionTab = keyof typeof COMPETITION_TABS;

export function Competition({
  meId,
  tab,
  onTab,
}: {
  meId: string;
  tab: CompetitionTab;
  onTab: (t: CompetitionTab) => void;
}) {
  return (
    <div>
      <h1 className="text-3xl font-extrabold">Competição</h1>
      <div
        role="tablist"
        aria-label="Competição"
        className="mt-4 flex overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none]"
      >
        {(Object.keys(COMPETITION_TABS) as CompetitionTab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => onTab(t)}
            className={cn(
              "shrink-0 border-b-2 px-1.5 py-2.5 text-sm sm:px-4",
              tab === t
                ? "border-primary font-semibold"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {COMPETITION_TABS[t]}
          </button>
        ))}
      </div>
      <div className="mt-5">
        {tab === "ranking" && <Ranking meId={meId} />}
        {tab === "fandoms" && <Fandoms />}
        {tab === "desafios" && <Challenges />}
        {tab === "metas" && <Goals />}
        {tab === "campeoes" && <Champions meId={meId} />}
      </div>
    </div>
  );
}

const SCOPE_TEXT: Record<Scope["type"], string> = {
  amigos: "Entre você e quem você segue e segue você de volta.",
  geral: "Todo mundo do Lorebox com perfil aberto.",
  grupo: "Só quem participa do clube.",
};
const QUALITY: Category[] = ["resenha", "lista", "generos", "comunidade", "quiz"];

/** With `clubId`, only the ranking of that club. */
export function Ranking({ meId, clubId }: { meId: string; clubId?: string }) {
  const [type, setType] = useState<Scope["type"]>(clubId ? "grupo" : "amigos");
  const [groupId, setGroupId] = useState("");
  const [period, setPeriod] = useState(currentMonth);
  const { data: mine, isLoading: loadingGroups } = useQuery({
    queryKey: ["groups"],
    queryFn: () => myGroups(),
    enabled: type === "grupo" && !clubId,
  });
  const group = mine?.groups.find((g) => g.id === groupId) ?? mine?.groups[0];
  const inClub = clubId ?? group?.id;
  const scope: Scope = type === "grupo" ? { type, id: inClub ?? "" } : { type };
  const { data, isLoading, isError, isPlaceholderData } = useQuery({
    ...rankingsQuery(scope, period),
    enabled: type !== "grupo" || !!inClub,
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className={cn("flex flex-wrap items-center gap-2", clubId && "hidden")}>
          <Chip on={type === "amigos"} onClick={() => setType("amigos")}>
            Amigos
          </Chip>
          <Chip on={type === "geral"} onClick={() => setType("geral")}>
            Geral
          </Chip>
          <Chip on={type === "grupo"} onClick={() => setType("grupo")}>
            Clube
          </Chip>
          {type === "grupo" && group && (
            <select
              aria-label="Clube"
              value={group.id}
              onChange={(e) => setGroupId(e.target.value)}
              className="max-w-48 rounded-md border border-input bg-muted px-2 py-1.5 text-sm"
            >
              {mine!.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <PeriodPicker period={period} limits={data ?? null} onChange={setPeriod} />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {SCOPE_TEXT[type]}{" "}
        {type === "geral" && "Quando o prazo acaba, o pódio de cada categoria ganha medalha."}
      </p>

      {type === "grupo" && !inClub ? (
        loadingGroups ? (
          <Note>Procurando seus clubes…</Note>
        ) : (
          <Empty title="Você ainda não está em nenhum clube" to="/grupos" action="Ver clubes">
            Crie um clube com quem você segue para ter um ranking só de vocês.
          </Empty>
        )
      ) : isLoading ? (
        <Note>Contando os pontos…</Note>
      ) : isError ? (
        <Note>Não deu para carregar a competição. Atualize a página para tentar de novo.</Note>
      ) : !data ? (
        <Note>A competição ainda não está disponível.</Note>
      ) : (
        <div className={cn(isPlaceholderData && "opacity-50")} aria-busy={isPlaceholderData}>
          {type === "geral" && <PublicChoice out={data.out} />}
          {data.size === 1 ? (
            type === "amigos" ? (
              <Empty
                title="Falta alguém para competir com você"
                to="/descobrir"
                action="Encontrar pessoas"
              >
                A competição é entre pessoas que se seguem: você segue e a pessoa segue você de
                volta.
              </Empty>
            ) : (
              <Note>Por enquanto só dá para comparar você com você neste clube.</Note>
            )
          ) : (
            <Boards data={data} meId={meId} />
          )}
          {type === "amigos" && data.size !== 1 && !isSeason(period) && (
            <FriendMedals month={period === data.current ? null : period} meId={meId} />
          )}
        </div>
      )}
    </>
  );
}

function Empty({
  title,
  to,
  action,
  children,
}: {
  title: string;
  to: "/grupos" | "/descobrir";
  action: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-8 rounded-xl border border-dashed border-border p-8 text-center">
      <p className="font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{children}</p>
      <Link
        to={to}
        className="mt-4 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        {action}
      </Link>
    </div>
  );
}

/** Whether you take part in the general ranking. */
function PublicChoice({ out }: { out: Rankings["out"] }) {
  const qc = useQueryClient();
  const change = useMutation({
    mutationFn: (on: boolean) => setPublicRanking({ data: { on } }),
    onSuccess: (_r, on) => {
      toast.success(on ? "Você voltou ao ranking geral" : "Você saiu do ranking geral");
      return Promise.all(
        ["rankings", "fandoms", "champions"].map((k) => qc.invalidateQueries({ queryKey: [k] })),
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <p className="mt-2 text-sm text-muted-foreground">
      {out === "privacidade" ? (
        <>
          Você não aparece aqui por causa das suas escolhas de privacidade.{" "}
          <Link to="/privacidade" className="font-semibold text-primary">
            Ver privacidade
          </Link>
        </>
      ) : (
        <>
          {out === "escolha" ? "Você saiu do ranking geral." : "Você aparece neste ranking."}{" "}
          <button
            type="button"
            disabled={change.isPending}
            onClick={() => change.mutate(out === "escolha")}
            className="font-semibold text-primary disabled:opacity-50"
          >
            {out === "escolha" ? "Voltar a participar" : "Não quero aparecer"}
          </button>
        </>
      )}
    </p>
  );
}

function Boards({ data, meId }: { data: Rankings; meId: string }) {
  const board = (c: Category) => <Board key={c} category={c} data={data} meId={meId} />;
  return (
    <>
      <div className="mt-6">{board("total")}</div>
      <h2 className="mt-8 text-xl font-bold">Qualidade e variedade</h2>
      <div className="mt-3 gap-4 md:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
        {QUALITY.map(board)}
      </div>
      <h2 className="mt-4 text-xl font-bold">Quantidade</h2>
      <div className="mt-3 grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        {COMPETITION_KINDS.map(board)}
      </div>
    </>
  );
}

function Board({ category, data, meId }: { category: Category; data: Rankings; meId: string }) {
  const [all, setAll] = useState(false);
  const { name, help } = CATEGORIES.find((c) => c.id === category)!;
  const list = data.boards[category];
  const Icon = CATEGORY_ICON[category]!;
  // Your own line always shows, even far from the top.
  const shown = all ? list : list.filter((e, i) => i < 5 || e.id === meId);
  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4">
      <h3 className="flex items-center gap-2 font-bold">
        <Icon className="h-4 w-4 shrink-0 text-primary" /> {name}
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">{help}</p>
      {list.length === 0 ? (
        <p className="mt-3 text-sm">Ninguém pontuou ainda.</p>
      ) : (
        <ol className="mt-3 space-y-1">
          {shown.map((e) => {
            const p = data.people.find((x) => x.id === e.id);
            return p && <Line key={e.id} category={category} e={e} p={p} me={e.id === meId} />;
          })}
        </ol>
      )}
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

function Line({ category, e, p, me }: { category: Category; e: Entry; p: Person; me: boolean }) {
  return (
    <li
      className={cn(
        "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm",
        me && "bg-accent text-accent-foreground",
      )}
    >
      {e.place <= 3 ? (
        <span className="relative h-9 w-8 shrink-0">
          <MedalIcon
            medal={{ kind: "filme", genre: null, place: e.place as Place, icon: category }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-[0.55]"
          />
          <span className="sr-only">{e.place}º lugar</span>
        </span>
      ) : (
        <span className="w-8 shrink-0 text-center">{e.place}º</span>
      )}
      <Avatar name={p.display_name} hue={p.avatar_hue} size={28} src={p.avatar_url} />
      <span className="min-w-0 flex-1">
        <Link
          to="/u/$username"
          params={{ username: p.username }}
          className={cn("block truncate hover:underline", me && "font-semibold")}
        >
          {me ? "Você" : p.display_name}
        </Link>
        {e.ref?.type === "lista" && (
          <Link
            to="/listas/$id"
            params={{ id: e.ref.id }}
            className="block truncate text-xs text-primary hover:underline"
          >
            {e.ref.name}
          </Link>
        )}
        {e.ref?.type === "resenha" && (
          <span className="block text-xs">
            {e.ref.titleId ? (
              <Link
                to="/titulo/$id"
                params={{ id: e.ref.titleId }}
                className="text-primary hover:underline"
              >
                {e.ref.title}
              </Link>
            ) : (
              e.ref.title
            )}
            <span className="line-clamp-2 opacity-80">
              {e.ref.excerpt ? `“${e.ref.excerpt}”` : "Resenha com spoiler"}
            </span>
          </span>
        )}
      </span>
      <span className="shrink-0 whitespace-nowrap tabular-nums">{amount(category, e.n)}</span>
    </li>
  );
}

/** Medals of the month among friends, the ones that go to the profile. */
function FriendMedals({ month, meId }: { month: string | null; meId: string }) {
  const { data } = useQuery({ ...competitionQuery(month), placeholderData: keepPreviousData });
  const [genreKind, setGenreKind] = useState<Kind>("filme");
  if (!data || data.friends === 0) return null;
  const running = data.month === data.current;
  const genres = data.genres.filter((g) => g.kind === genreKind);
  return (
    <>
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
            <MedalCard key={medalName(m)} medal={m} />
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-xl font-bold">Medalhas de ouro por gênero</h2>
      <div className="mt-3 flex gap-2">
        {COMPETITION_KINDS.map((k) => (
          <Chip key={k} on={genreKind === k} onClick={() => setGenreKind(k)}>
            {kindPlural[k]}
          </Chip>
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
  );
}

function namesOf(top: Score[], data: Data, meId: string) {
  return top
    .map((s) =>
      s.id === meId ? "Você" : (data.people.find((p) => p.id === s.id)?.display_name ?? "Alguém"),
    )
    .join(", ");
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
