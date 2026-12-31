import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus, Trash2, X } from "lucide-react";
import {
  average,
  compared,
  eventName,
  isOpen,
  isPast,
  leaders,
  MAX_OPTIONS,
  MIN_OPTIONS,
  ratingsOf,
  SORTS,
  spread,
  whenOf,
  type ClubEvent,
  type ClubPoll,
  type ClubTitle,
  type Compared,
  type Sort,
} from "@/lib/clubs";
import {
  addClubList,
  addEvent,
  addPoll,
  clubLibrary,
  closePoll,
  removeFromClub,
  setClubListItem,
  setClubTitle,
  suggestOption,
  votePoll,
} from "@/lib/clubs.functions";
import { titlesQuery } from "@/lib/db";
import type { GroupProfile } from "@/lib/groups.functions";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";
import {
  Action,
  Attendance,
  Cover,
  EventLine,
  Faces,
  Progress,
  useClubAction,
  type ClubProps,
} from "./Club";
import { Chip } from "./PeriodPicker";
import { TitleAdder } from "./TitleAdder";

const FIELD =
  "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:border-primary";
const CARD = "rounded-xl border border-border bg-card p-4";

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

function Remove({
  what,
  id,
  label,
  createdBy,
  group,
  meId,
  onRemoved,
}: {
  what: "sessao" | "votacao" | "lista";
  id: string;
  label: string;
  createdBy: string | null;
  onRemoved?: () => void;
} & Pick<ClubProps, "group" | "meId">) {
  const remove = useClubAction(group.id, () =>
    removeFromClub({ data: { groupId: group.id, what, id } }),
  );
  if (createdBy !== meId && group.owner_id !== meId) return null;
  return (
    <button
      type="button"
      aria-label={label}
      disabled={remove.isPending}
      onClick={() =>
        confirm(`${label}? Não dá para desfazer.`) &&
        remove.mutate(undefined, onRemoved ? { onSuccess: onRemoved } : {})
      }
      className="shrink-0 self-start p-1 text-muted-foreground hover:text-destructive"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

/** Titles picked so far, with their names (they come from the catalog already loaded). */
function usePicked(ids: string[]): ClubTitle[] {
  const { data } = useQuery(titlesQuery);
  return ids.flatMap((id) => data?.find((t) => t.id === id) ?? []);
}

/* ---------- Polls ---------- */
export function ClubPolls(p: ClubProps & { onSchedule: (t: ClubTitle) => void }) {
  const [creating, setCreating] = useState(false);
  const now = Date.now();
  const open = p.club.polls.filter((x) => isOpen(x, now));
  const closed = p.club.polls.filter((x) => !isOpen(x, now));
  return (
    <>
      <Action plain={creating} onClick={() => setCreating(!creating)}>
        {creating ? "Cancelar" : "Nova votação"}
      </Action>
      {creating && <NewPoll groupId={p.group.id} onDone={() => setCreating(false)} />}
      {p.club.polls.length === 0 && !creating && (
        <Empty>Nenhuma votação ainda. Coloque alguns títulos e deixe o clube decidir.</Empty>
      )}
      <div className="mt-5 space-y-4">
        {open.map((x) => (
          <Poll key={x.id} poll={x} open now={now} {...p} />
        ))}
      </div>
      {closed.length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-bold">Encerradas</h2>
          <div className="mt-3 space-y-4">
            {closed.map((x) => (
              <Poll key={x.id} poll={x} open={false} now={now} {...p} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function NewPoll({ groupId, onDone }: { groupId: string; onDone: () => void }) {
  const [question, setQuestion] = useState("Qual vai ser o próximo filme?");
  const [ids, setIds] = useState<string[]>([]);
  const [days, setDays] = useState(3);
  const picked = usePicked(ids);
  const create = useClubAction(
    groupId,
    () => addPoll({ data: { groupId, question, titleIds: ids, days } }),
    "Votação aberta",
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate(undefined, { onSuccess: onDone });
      }}
      className={cn(CARD, "mt-4 space-y-4 text-sm")}
    >
      <label className="block">
        <span className="mb-1 block font-semibold">Pergunta</span>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={120}
          required
          className={FIELD}
        />
      </label>
      <div>
        <span className="mb-1 block font-semibold">
          Opções ({ids.length} de até {MAX_OPTIONS})
        </span>
        {picked.length > 0 && (
          <ul className="mb-2 flex flex-wrap gap-2">
            {picked.map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-1.5 rounded-full border border-border py-1 pl-3 pr-1.5"
              >
                {t.name}
                <button
                  type="button"
                  aria-label={`Tirar ${t.name}`}
                  onClick={() => setIds(ids.filter((x) => x !== t.id))}
                  className="p-0.5 text-muted-foreground hover:text-destructive"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {ids.length < MAX_OPTIONS && (
          <TitleAdder
            inList={ids}
            busy={create.isPending}
            label="Adicionar opção"
            already="Já é uma opção"
            onAdd={(id) => setIds((old) => (old.includes(id) ? old : [...old, id]))}
          />
        )}
      </div>
      <label className="block max-w-48">
        <span className="mb-1 block font-semibold">Fica aberta por</span>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={FIELD}>
          {[1, 2, 3, 5, 7, 14].map((d) => (
            <option key={d} value={d}>
              {d === 1 ? "1 dia" : `${d} dias`}
            </option>
          ))}
        </select>
      </label>
      <Action
        type="submit"
        disabled={ids.length < MIN_OPTIONS || !question.trim() || create.isPending}
      >
        Abrir votação
      </Action>
      {ids.length < MIN_OPTIONS && (
        <p className="text-xs text-muted-foreground">Escolha pelo menos dois títulos.</p>
      )}
    </form>
  );
}

function Poll({
  poll,
  open,
  now,
  group,
  members,
  meId,
  onSchedule,
}: ClubProps & {
  poll: ClubPoll;
  open: boolean;
  now: number;
  onSchedule: (t: ClubTitle) => void;
}) {
  const [adding, setAdding] = useState(false);
  const base = { groupId: group.id, id: poll.id };
  const vote = useClubAction(group.id, (titleId: string | null) =>
    votePoll({ data: { ...base, titleId } }),
  );
  const suggest = useClubAction(
    group.id,
    (titleId: string) => suggestOption({ data: { ...base, titleId } }),
    "Opção adicionada",
  );
  const close = useClubAction(group.id, () => closePoll({ data: base }), "Votação encerrada");
  const total = poll.options.reduce((n, o) => n + o.voters.length, 0);
  const top = leaders(poll);
  const author = poll.created_by === meId || group.owner_id === meId;
  return (
    <section className={CARD}>
      <div className="flex justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-bold">{poll.question}</h3>
          <p className="text-xs text-muted-foreground">
            {total === 1 ? "1 voto" : `${total} votos`} ·{" "}
            {open
              ? `vai até ${whenOf(poll.closes_at, now).toLowerCase()}`
              : top.length > 1
                ? "deu empate"
                : top[0]
                  ? `venceu ${top[0].name}`
                  : "ninguém votou"}
          </p>
        </div>
        <Remove
          what="votacao"
          id={poll.id}
          label="Apagar votação"
          createdBy={poll.created_by}
          group={group}
          meId={meId}
        />
      </div>
      <ul className="mt-3 space-y-2">
        {poll.options.map(({ title, voters }) => {
          const mine = voters.includes(meId);
          const won = !open && top.some((t) => t.id === title.id);
          return (
            <li key={title.id} className="flex items-center gap-3">
              <Cover t={title} className="w-10 rounded" />
              <div className="min-w-0 flex-1 text-sm">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className={cn("truncate", won && "font-bold")}>{title.name}</span>
                  <Faces ids={voters} members={members} />
                </div>
                <Progress value={voters.length} max={total} label={`Votos em ${title.name}`} />
              </div>
              {open ? (
                <button
                  type="button"
                  aria-pressed={mine}
                  aria-label={mine ? `Tirar voto de ${title.name}` : `Votar em ${title.name}`}
                  disabled={vote.isPending}
                  onClick={() => vote.mutate(mine ? null : title.id)}
                  className={cn(
                    "w-20 shrink-0 rounded-full border py-1.5 text-xs font-semibold disabled:opacity-50",
                    mine
                      ? "border-transparent bg-brand text-primary-foreground"
                      : "border-border hover:border-primary",
                  )}
                >
                  {mine ? "Seu voto" : "Votar"}
                </button>
              ) : (
                won && (
                  <button
                    type="button"
                    onClick={() => onSchedule(title)}
                    className="shrink-0 text-xs font-semibold text-primary"
                  >
                    Marcar o dia
                  </button>
                )
              )}
            </li>
          );
        })}
      </ul>
      {open && (
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
          {poll.options.length < MAX_OPTIONS && (
            <button type="button" onClick={() => setAdding(!adding)} className="text-primary">
              {adding ? "Fechar busca" : "Sugerir outro título"}
            </button>
          )}
          {author && (
            <button
              type="button"
              disabled={close.isPending}
              onClick={() => confirm("Encerrar a votação agora?") && close.mutate(undefined)}
              className="text-muted-foreground hover:text-foreground"
            >
              Encerrar agora
            </button>
          )}
        </div>
      )}
      {open && adding && (
        <div className="mt-3">
          <TitleAdder
            inList={poll.options.map((o) => o.title.id)}
            busy={suggest.isPending}
            label="Sugerir título"
            already="Já é uma opção"
            onAdd={(id) => suggest.mutate(id, { onSuccess: () => setAdding(false) })}
          />
        </div>
      )}
    </section>
  );
}

/* ---------- Sessions ---------- */
export function ClubEvents({
  schedule,
  onScheduled,
  ...p
}: ClubProps & {
  /** A title that came from a poll, waiting for a date. */
  schedule: string | null;
  onScheduled: () => void;
}) {
  const [creating, setCreating] = useState(!!schedule);
  const now = Date.now();
  const coming = p.club.events.filter((e) => !isPast(e, now)).reverse();
  const past = p.club.events.filter((e) => isPast(e, now)).slice(0, 10);
  const done = () => {
    setCreating(false);
    onScheduled();
  };
  const card = (e: ClubEvent, old: boolean) => (
    <li key={e.id} className={cn(CARD, "flex gap-4")}>
      {e.title && <Cover t={e.title} className={cn("self-start", old ? "w-12" : "w-20")} />}
      <div className="min-w-0 flex-1">
        <h3 className="break-words font-bold leading-tight">{eventName(e)}</h3>
        <EventLine e={e} now={now} />
        <div className="mt-2">
          {old ? (
            <Faces ids={e.going} members={p.members} />
          ) : (
            <Attendance e={e} group={p.group} members={p.members} meId={p.meId} />
          )}
        </div>
      </div>
      <Remove
        what="sessao"
        id={e.id}
        label={old ? "Apagar sessão" : "Cancelar sessão"}
        createdBy={e.created_by}
        group={p.group}
        meId={p.meId}
      />
    </li>
  );
  return (
    <>
      <Action plain={creating} onClick={() => (creating ? done() : setCreating(true))}>
        {creating ? "Cancelar" : "Marcar sessão"}
      </Action>
      {creating && <NewEvent groupId={p.group.id} first={schedule} onDone={done} />}
      {coming.length === 0 && !creating && (
        <Empty>Nada marcado. Combine um filme, uma maratona ou uma partida.</Empty>
      )}
      <ul className="mt-5 space-y-3">{coming.map((e) => card(e, false))}</ul>
      {past.length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-bold">Já aconteceram</h2>
          <ul className="mt-3 space-y-3">{past.map((e) => card(e, true))}</ul>
        </>
      )}
    </>
  );
}

function NewEvent({
  groupId,
  first,
  onDone,
}: {
  groupId: string;
  first: string | null;
  onDone: () => void;
}) {
  const [titleId, setTitleId] = useState(first);
  const [name, setName] = useState("");
  const [place, setPlace] = useState("");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("20:00");
  const [title] = usePicked(titleId ? [titleId] : []);
  // Read in the person's own time zone.
  const at = new Date(`${day}T${time}`);
  const create = useClubAction(
    groupId,
    () => addEvent({ data: { groupId, titleId, name, place, startsAt: at.toISOString() } }),
    "Sessão marcada",
  );
  const ready = !Number.isNaN(at.getTime()) && (titleId || name.trim());
  const today = new Date();
  const min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) create.mutate(undefined, { onSuccess: onDone });
      }}
      className={cn(CARD, "mt-4 space-y-4 text-sm")}
    >
      <div>
        <span className="mb-1 block font-semibold">O que vocês vão ver ou jogar</span>
        {titleId ? (
          <p className="flex items-center gap-2">
            <b>{title?.name ?? "Título escolhido"}</b>
            <button
              type="button"
              onClick={() => setTitleId(null)}
              className="font-semibold text-primary"
            >
              Trocar
            </button>
          </p>
        ) : (
          <TitleAdder
            inList={[]}
            busy={create.isPending}
            label="Título da sessão"
            onAdd={setTitleId}
          />
        )}
      </div>
      <label className="block">
        <span className="mb-1 block font-semibold">
          Nome do encontro {titleId && <span className="font-normal">(opcional)</span>}
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="Ex.: Noite de co-op"
          className={FIELD}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          <span className="mb-1 block font-semibold">Dia</span>
          <input
            type="date"
            required
            min={min}
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className={FIELD}
          />
        </label>
        <label>
          <span className="mb-1 block font-semibold">Hora</span>
          <input
            type="time"
            required
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className={FIELD}
          />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block font-semibold">
          Onde <span className="font-normal">(opcional)</span>
        </span>
        <input
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          maxLength={120}
          placeholder="Ex.: Discord, casa da Bia, servidor do jogo"
          className={FIELD}
        />
      </label>
      <Action type="submit" disabled={!ready || create.isPending}>
        Marcar sessão
      </Action>
    </form>
  );
}

/* ---------- Library ---------- */
export const clubLibraryQuery = (groupId: string) => ({
  queryKey: ["club-library", groupId],
  queryFn: () => clubLibrary({ data: { groupId } }),
});
const stars = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export function ClubLibrary({ group, members, meId }: ClubProps) {
  const { data, isLoading, isError } = useQuery(clubLibraryQuery(group.id));
  const [view, setView] = useState<"titulos" | "notas">("titulos");
  const [sort, setSort] = useState<Sort>("notas");
  const set = useClubAction(group.id, (v: { titleId: string; on: boolean }) =>
    setClubTitle({ data: { groupId: group.id, ...v } }),
  );
  if (isLoading)
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Abrindo a biblioteca…
      </p>
    );
  if (isError || !data)
    return <Empty>Não deu para abrir a biblioteca agora. Tente de novo em instantes.</Empty>;
  const library = data.filter((c) => c.inLibrary);
  const rated = compared(data, sort);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Chip on={view === "titulos"} onClick={() => setView("titulos")}>
          Títulos do clube
        </Chip>
        <Chip on={view === "notas"} onClick={() => setView("notas")}>
          Comparar avaliações
        </Chip>
      </div>
      {view === "titulos" ? (
        <>
          <div className="mt-4">
            <TitleAdder
              inList={library.map((c) => c.title.id)}
              busy={set.isPending}
              label="Adicionar título à biblioteca"
              already="Já está na biblioteca"
              onAdd={(titleId) => set.mutate({ titleId, on: true })}
            />
          </div>
          {library.length === 0 ? (
            <Empty>A biblioteca está vazia. Adicione o que o clube viu, jogou ou quer ver.</Empty>
          ) : (
            <ul className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {library.map((c) => (
                <LibraryTitle
                  key={c.title.id}
                  c={c}
                  busy={set.isPending}
                  onRemove={() => set.mutate({ titleId: c.title.id, on: false })}
                />
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <label htmlFor="ordem" className="text-muted-foreground">
              Mostrar primeiro
            </label>
            <select
              id="ordem"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="rounded-md border border-input bg-muted px-2 py-1.5"
            >
              {(Object.keys(SORTS) as Sort[]).map((s) => (
                <option key={s} value={s}>
                  {SORTS[s]}
                </option>
              ))}
            </select>
          </div>
          {rated.length === 0 ? (
            <Empty>
              {sort === "divide"
                ? "Por enquanto o clube concorda em tudo."
                : "A comparação aparece quando duas pessoas do clube derem nota ao mesmo título."}
            </Empty>
          ) : (
            <ul className="mt-4 space-y-3">
              {rated.slice(0, 50).map((c) => (
                <Comparison key={c.title.id} c={c} members={members} meId={meId} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function LibraryTitle({ c, busy, onRemove }: { c: Compared; busy: boolean; onRemove: () => void }) {
  const avg = average(c);
  const n = ratingsOf(c).length;
  return (
    <li className="min-w-0">
      <div className="relative">
        <Cover t={c.title} />
        <button
          type="button"
          disabled={busy}
          aria-label={`Tirar ${c.title.name} da biblioteca`}
          onClick={() => confirm(`Tirar “${c.title.name}” da biblioteca do clube?`) && onRemove()}
          className="absolute left-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-background/80 hover:bg-destructive hover:text-destructive-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-1.5 truncate text-sm font-semibold">{c.title.name}</p>
      <p className="text-xs text-muted-foreground">
        {avg ? `★ ${stars(avg)} · ${n === 1 ? "1 nota" : `${n} notas`}` : "Sem notas"}
      </p>
    </li>
  );
}

function Comparison({ c, members, meId }: { c: Compared; members: GroupProfile[]; meId: string }) {
  const people = c.entries
    .filter((e) => e.rating)
    .sort((a, b) => b.rating! - a.rating!)
    .flatMap((e) => {
      const p = members.find((m) => m.id === e.user_id);
      return p ? [{ p, rating: e.rating! }] : [];
    });
  return (
    <li className={cn(CARD, "flex gap-4")}>
      <Cover t={c.title} className="w-16 self-start" />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-bold">{c.title.name}</h3>
        <p className="text-xs text-muted-foreground">
          Média do clube: ★ {stars(average(c)!)}
          {spread(c) >= 2 && " · o clube discorda"}
        </p>
        <ul className="mt-2 space-y-1.5 text-sm">
          {people.map(({ p, rating }) => (
            <li key={p.id} className="flex items-center gap-2">
              <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={22} />
              <span className={cn("w-24 shrink-0 truncate sm:w-36", p.id === meId && "font-bold")}>
                {p.id === meId ? "Você" : p.display_name}
              </span>
              <span className="min-w-0 flex-1">
                <Progress value={rating} max={5} label={`Nota de ${p.display_name}`} />
              </span>
              <span className="w-7 shrink-0 text-right tabular-nums">{stars(rating)}</span>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

/* ---------- Lists made together ---------- */
export function ClubLists({ group, club, members, meId }: ClubProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const create = useClubAction(group.id, () => addClubList({ data: { groupId: group.id, name } }));
  const item = useClubAction(group.id, (v: { titleId: string; on: boolean }) =>
    setClubListItem({ data: { groupId: group.id, id: openId!, ...v } }),
  );
  const list = club.lists.find((l) => l.id === openId);
  if (list)
    return (
      <>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Voltar às listas"
            onClick={() => setOpenId(null)}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h2 className="min-w-0 flex-1 break-words text-lg font-bold">{list.name}</h2>
          <Remove
            what="lista"
            id={list.id}
            label="Apagar lista"
            createdBy={list.created_by}
            group={group}
            meId={meId}
            onRemoved={() => setOpenId(null)}
          />
        </div>
        <div className="mt-4">
          <TitleAdder
            inList={list.items.map((i) => i.title.id)}
            busy={item.isPending}
            onAdd={(titleId) => item.mutate({ titleId, on: true })}
          />
        </div>
        {list.items.length === 0 ? (
          <Empty>Lista vazia. Qualquer pessoa do clube pode adicionar títulos.</Empty>
        ) : (
          <ul className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {list.items.map(({ title, added_by }) => {
              const by = members.find((m) => m.id === added_by);
              return (
                <li key={title.id} className="min-w-0">
                  <div className="relative">
                    <Cover t={title} />
                    <button
                      type="button"
                      disabled={item.isPending}
                      aria-label={`Tirar ${title.name} da lista`}
                      onClick={() => item.mutate({ titleId: title.id, on: false })}
                      className="absolute left-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-background/80 hover:bg-destructive hover:text-destructive-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1.5 truncate text-sm font-semibold">{title.name}</p>
                  {by && (
                    <p className="truncate text-xs text-muted-foreground">
                      por {by.id === meId ? "você" : by.display_name}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim())
            create.mutate(undefined, {
              onSuccess: ({ id }) => {
                setName("");
                setOpenId(id);
              },
            });
        }}
        className="flex max-w-xl gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          aria-label="Nome da nova lista"
          placeholder="Nome da nova lista"
          className={cn(FIELD, "min-w-0 flex-1")}
        />
        <Action type="submit" disabled={!name.trim() || create.isPending}>
          <span className="flex items-center gap-1">
            <Plus className="h-4 w-4" /> Criar
          </span>
        </Action>
      </form>
      {club.lists.length === 0 ? (
        <Empty>Nenhuma lista ainda. Criem a primeira: todo mundo do clube pode montar junto.</Empty>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {club.lists.map((l) => (
            <li key={l.id} className={cn(CARD, "relative hover:border-primary")}>
              <button
                type="button"
                onClick={() => setOpenId(l.id)}
                className="block w-full truncate text-left font-bold after:absolute after:inset-0"
              >
                {l.name}
              </button>
              <p className="text-xs text-muted-foreground">
                {l.items.length} {l.items.length === 1 ? "título" : "títulos"}
              </p>
              <div className="mt-3 flex h-20 gap-1.5 overflow-hidden">
                {l.items.slice(0, 5).map((i) => (
                  <Cover key={i.title.id} t={i.title} className="h-20 w-auto rounded" />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
