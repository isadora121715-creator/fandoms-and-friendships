import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { currentMonth, type Place } from "@/lib/competition";
import {
  categoryOf,
  eventMedal,
  isSeason,
  metricAmount,
  METRICS,
  METRIC_IDS,
  periodName,
  type Metric,
  type Occurrence,
} from "@/lib/rankings";
import {
  addGoal,
  challenges,
  champions,
  fandomRanking,
  myGoals,
  removeGoal,
  type ChampionPeriod,
  type Goal,
} from "@/lib/rankings.functions";
import { cn } from "@/lib/utils";
import { Avatar, CoverImage } from "./bits";
import { MedalIcon } from "./Medals";
import { Note, PeriodPicker } from "./PeriodPicker";

const FAILED = "Não deu para carregar. Atualize a página para tentar de novo.";
const SOON = "Esta parte da competição ainda não está disponível.";

export const fandomsQuery = (period: string) => ({
  queryKey: ["fandoms", period],
  queryFn: () => fandomRanking({ data: { period } }),
  staleTime: 30_000,
});
export const challengesQuery = { queryKey: ["challenges"], queryFn: () => challenges() };
export const goalsQuery = { queryKey: ["goals"], queryFn: () => myGoals() };
export const championsQuery = {
  queryKey: ["champions"],
  queryFn: () => champions(),
  staleTime: 60_000,
};

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className="h-2.5 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-brand transition-[width]"
        style={{ width: `${Math.min(100, (value / max) * 100)}%` }}
      />
    </div>
  );
}

/* ---------- Fandoms ---------- */
export function Fandoms() {
  const [period, setPeriod] = useState(currentMonth);
  const { data, isLoading, isError, isPlaceholderData } = useQuery({
    ...fandomsQuery(period),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">
          Cada marcação sobre o título vale 1 ponto, cada publicação 3 e cada resenha 5. Só conta
          quem colocou o fandom no próprio perfil, e cada pessoa soma até 20 pontos por fandom.
        </p>
        <PeriodPicker period={period} limits={data ?? null} onChange={setPeriod} />
      </div>
      {isLoading ? (
        <Note>Contando os pontos…</Note>
      ) : isError ? (
        <Note>{FAILED}</Note>
      ) : !data ? (
        <Note>{SOON}</Note>
      ) : (
        <div className={cn(isPlaceholderData && "opacity-50")} aria-busy={isPlaceholderData}>
          {data.mine.length === 0 && (
            <p className="mt-4 text-sm">
              Você ainda não escolheu os seus fandoms.{" "}
              <Link to="/perfil" className="font-semibold text-primary">
                Escolher no perfil
              </Link>
            </p>
          )}
          {data.list.length === 0 ? (
            <Note>Ninguém colocou fandoms no perfil ainda.</Note>
          ) : (
            <ol className="mt-5 divide-y divide-border rounded-xl border border-border bg-card">
              {data.list.map((f) => (
                <li key={f.id} className="flex items-center gap-3 p-3 text-sm">
                  <span className="w-7 shrink-0 text-center text-base font-bold tabular-nums">
                    {f.points > 0 ? `${f.place}º` : "–"}
                  </span>
                  <span className="relative h-14 w-10 shrink-0 overflow-hidden rounded bg-muted">
                    <CoverImage id={f.id} alt={`Capa de ${f.title.name}`} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link
                      to="/titulo/$id"
                      params={{ id: f.id }}
                      className="block truncate font-semibold hover:underline"
                    >
                      {f.title.name}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {f.fans} {f.fans === 1 ? "fã" : "fãs"}
                      {data.mine.includes(f.id) && " · seu fandom"}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {f.points} {f.points === 1 ? "ponto" : "pontos"}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </>
  );
}

/* ---------- Collective challenges and events ---------- */
const DAY = 86_400_000;
const shortDay = (day: string, back = 0) =>
  new Date(Date.parse(`${day}T12:00:00Z`) - back * DAY).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
const eventDays = (o: Occurrence) => `De ${shortDay(o.start)} a ${shortDay(o.end, 1)}`;

function EventIcon({ o, off }: { o: Occurrence; off?: boolean }) {
  const medal = eventMedal({ event: o.event.id, year: o.year });
  return medal && <MedalIcon medal={medal} className={off ? "opacity-40 grayscale" : ""} />;
}

export function Challenges() {
  const { data, isLoading, isError } = useQuery(challengesQuery);
  if (isLoading) return <Note>Somando a parte de cada um…</Note>;
  if (isError) return <Note>{FAILED}</Note>;
  if (!data?.supported) return <Note>{SOON}</Note>;
  return (
    <>
      <h2 className="text-xl font-bold">Desafios coletivos do mês</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        O Lorebox inteiro soma para o mesmo número. Se a meta for cumprida até o fim do mês, todo
        mundo que ajudou ganha a medalha.
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {data.collective.map((c) => (
          <li key={c.id} className="flex flex-col rounded-xl border border-border bg-card p-4">
            <b>{c.name}</b>
            <span className="text-sm text-muted-foreground">{c.text}</span>
            <span className="mt-auto pt-4 text-sm">
              <b className="tabular-nums">{c.total}</b> de {metricAmount(c.metric, c.target)}
            </span>
            <span className="mt-2">
              <Bar value={c.total} max={c.target} label={c.name} />
            </span>
            <span className="mt-2 text-xs text-muted-foreground">
              {c.total >= c.target && "Meta cumprida! "}
              {c.mine > 0
                ? `Sua parte: ${metricAmount(c.metric, c.mine)}.`
                : "Você ainda não ajudou."}{" "}
              {c.people} {c.people === 1 ? "pessoa participando" : "pessoas participando"}
            </span>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-bold">Eventos</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Cada evento acontece uma vez por ano e tem uma medalha que só dá para ganhar nele.
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.events.map((o) => (
          <li
            key={`${o.event.id}-${o.year}`}
            className="flex gap-4 rounded-xl border border-border bg-card p-4"
          >
            <EventIcon o={o} off={!o.earned} />
            <div className="min-w-0 flex-1 text-sm">
              <b className="block text-base leading-tight">{o.event.name}</b>
              <span className="block text-muted-foreground">{o.event.text}</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {o.end > data.today ? eventDays(o) : `Terminou em ${shortDay(o.end, 1)}`}
              </span>
              <ul className="mt-3 space-y-3">
                {o.event.tasks.map((t, i) => (
                  <li key={t.text}>
                    <span className="mb-1 flex justify-between gap-3">
                      <span>{t.text}</span>
                      <span className="shrink-0 tabular-nums">
                        {Math.min(o.done[i] ?? 0, t.target)}/{t.target}
                      </span>
                    </span>
                    <Bar value={o.done[i] ?? 0} max={t.target} label={t.text} />
                  </li>
                ))}
              </ul>
              {o.earned && (
                <p className="mt-3 flex items-center gap-1.5 font-semibold">
                  <Check className="h-4 w-4 text-primary" /> A medalha já está no seu perfil
                </p>
              )}
            </div>
          </li>
        ))}
        <li className="flex gap-4 rounded-xl border border-dashed border-border p-4 text-sm">
          <EventIcon o={data.next} off />
          <div className="min-w-0">
            <span className="text-xs text-muted-foreground">Próximo evento</span>
            <b className="block text-base leading-tight">{data.next.event.name}</b>
            <span className="block text-muted-foreground">{data.next.event.text}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{eventDays(data.next)}</span>
          </div>
        </li>
      </ul>
    </>
  );
}

/* ---------- Personal goals ---------- */
export function Goals() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery(goalsQuery);
  const [metric, setMetric] = useState<Metric>("generos");
  const [target, setTarget] = useState("5");
  const [season, setSeason] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: goalsQuery.queryKey });
  const onError = (e: Error) => toast.error(e.message);
  const add = useMutation({
    mutationFn: () => addGoal({ data: { metric, target: Number(target), season } }),
    onSuccess: () => {
      toast.success("Meta criada");
      return refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (id: string) => removeGoal({ data: { id } }),
    onSuccess: refresh,
    onError,
  });
  if (isLoading) return <Note>Abrindo suas metas…</Note>;
  if (isError) return <Note>{FAILED}</Note>;
  if (!data) return <Note>{SOON}</Note>;

  const n = Number(target);
  const valid = Number.isInteger(n) && n >= 1 && n <= 1000;
  const open = data.filter((g) => g.running);
  const past = data.filter((g) => !g.running);
  const field = "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm";
  const card = (g: Goal) => (
    <GoalCard
      key={g.id}
      g={g}
      busy={remove.isPending}
      onRemove={() => confirm("Apagar esta meta?") && remove.mutate(g.id)}
    />
  );
  return (
    <>
      <p className="max-w-2xl text-sm text-muted-foreground">
        Só você vê esta parte. Aqui não tem posição nem outras pessoas: é você no seu ritmo.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) add.mutate();
        }}
        className="mt-4 grid grid-cols-2 items-end gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-[1fr_6rem_11rem_auto]"
      >
        <label className="col-span-2 sm:col-span-1">
          <span className="mb-1 block font-semibold">Quero</span>
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as Metric)}
            className={field}
          >
            {METRIC_IDS.map((m) => (
              <option key={m} value={m}>
                {METRICS[m].name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block font-semibold">Quantos</span>
          <input
            type="number"
            min={1}
            max={1000}
            required
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className={field}
          />
        </label>
        <label>
          <span className="mb-1 block font-semibold">Até</span>
          <select
            value={season ? "t" : "m"}
            onChange={(e) => setSeason(e.target.value === "t")}
            className={field}
          >
            <option value="m">Fim do mês</option>
            <option value="t">Fim da temporada</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={!valid || add.isPending}
          className="col-span-2 rounded-lg bg-brand px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50 sm:col-span-1"
        >
          Criar meta
        </button>
      </form>
      {open.length === 0 ? (
        <Note>Nenhuma meta aberta. Que tal começar por algo pequeno?</Note>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">{open.map(card)}</ul>
      )}
      {past.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-bold">Metas anteriores</h2>
          <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">{past.map(card)}</ul>
        </>
      )}
    </>
  );
}

function GoalCard({ g, busy, onRemove }: { g: Goal; busy: boolean; onRemove: () => void }) {
  const name = METRICS[g.metric].name;
  return (
    <li className="rounded-xl border border-border bg-card p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <b className="block">{name}</b>
          <span className="block text-xs text-muted-foreground first-letter:uppercase">
            {periodName(g.period)}
          </span>
        </div>
        <button
          type="button"
          aria-label={`Apagar meta: ${name}`}
          disabled={busy}
          onClick={onRemove}
          className="p-1 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <p className="mb-2 mt-3">
        <b className="tabular-nums">{g.done}</b> de {metricAmount(g.metric, g.target)}
      </p>
      <Bar value={g.done} max={g.target} label={name} />
      {g.done >= g.target && (
        <p className="mt-2 flex items-center gap-1.5 font-semibold">
          <Check className="h-4 w-4 text-primary" /> Você conseguiu!
        </p>
      )}
    </li>
  );
}

/* ---------- Champions ---------- */
export function Champions({ meId }: { meId: string }) {
  const { data, isLoading, isError } = useQuery(championsQuery);
  if (isLoading) return <Note>Abrindo a galeria…</Note>;
  if (isError) return <Note>{FAILED}</Note>;
  if (!data) return <Note>{SOON}</Note>;
  return (
    <>
      <p className="max-w-2xl text-sm text-muted-foreground">
        Quem venceu cada categoria do ranking geral, mês a mês e temporada a temporada.
      </p>
      {data.length === 0 ? (
        <Note>A galeria abre quando o primeiro mês da competição terminar.</Note>
      ) : (
        <div className="mt-5 space-y-6">
          {data.map((p) => (
            <Period key={p.period} p={p} meId={meId} />
          ))}
        </div>
      )}
    </>
  );
}

function Period({ p, meId }: { p: ChampionPeriod; meId: string }) {
  const [all, setAll] = useState(false);
  const shown = p.winners.filter((w) => all || w.place === 1);
  return (
    <section
      className={cn(
        "rounded-xl border bg-card p-4",
        isSeason(p.period) ? "border-primary" : "border-border",
      )}
    >
      <h2 className="text-lg font-bold first-letter:uppercase">{periodName(p.period)}</h2>
      {p.fandom && (
        <p className="text-sm text-muted-foreground">
          Fandom campeão:{" "}
          <Link
            to="/titulo/$id"
            params={{ id: p.fandom.title.id }}
            className="font-semibold text-primary"
          >
            {p.fandom.title.name}
          </Link>{" "}
          ({p.fandom.points} pontos)
        </p>
      )}
      {p.winners.length === 0 ? (
        <p className="mt-3 text-sm">Ninguém subiu ao pódio neste período.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          {shown.map((w) => (
            <li
              key={`${w.category}-${w.person.id}`}
              className="flex min-w-0 items-center gap-3 text-sm"
            >
              <MedalIcon
                medal={{
                  kind: "filme",
                  genre: null,
                  place: w.place as Place,
                  icon: w.category,
                }}
              />
              <div className="min-w-0">
                <b className="block leading-tight">{categoryOf(w.category)?.name}</b>
                <Link
                  to="/u/$username"
                  params={{ username: w.person.username }}
                  className="mt-1 flex items-center gap-1.5 hover:underline"
                >
                  <Avatar
                    name={w.person.display_name}
                    hue={w.person.avatar_hue}
                    size={20}
                    src={w.person.avatar_url}
                  />
                  <span className="truncate">
                    {w.person.id === meId ? "Você" : w.person.display_name}
                  </span>
                </Link>
                <span className="line-clamp-2 text-xs text-muted-foreground">{w.what}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {p.winners.some((w) => w.place > 1) && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="mt-4 text-sm font-semibold text-primary"
        >
          {all ? "Ver só o primeiro lugar" : "Ver o pódio completo"}
        </button>
      )}
    </section>
  );
}
