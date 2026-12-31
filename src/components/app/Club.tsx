import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  Check,
  ImagePlus,
  Library,
  List,
  Loader2,
  MapPin,
  MessagesSquare,
  Settings2,
  Trophy,
  Vote,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  CLUB_TYPE_IDS,
  CLUB_TYPES,
  eventName,
  headline,
  highlightOf,
  isOpen,
  isPast,
  whenOf,
  type ClubEvent,
  type ClubTitle,
  type ClubType,
} from "@/lib/clubs";
import { answerEvent, clubDetail, updateClub, type Club } from "@/lib/clubs.functions";
import type { Kind } from "@/lib/db";
import type { GroupProfile } from "@/lib/groups.functions";
import { resizeImage } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { Avatar, CoverArt, CoverImage } from "./bits";

export const clubQuery = (groupId: string) => ({
  queryKey: ["club", groupId],
  queryFn: () => clubDetail({ data: { groupId } }),
  refetchInterval: 30_000,
});

export const CLUB_AREAS = {
  conversas: { name: "Conversas", icon: MessagesSquare },
  votacoes: { name: "Votações", icon: Vote },
  eventos: { name: "Eventos", icon: CalendarDays },
  biblioteca: { name: "Biblioteca", icon: Library },
  competicao: { name: "Competição", icon: Trophy },
  listas: { name: "Listas coletivas", icon: List },
} as const satisfies Record<string, { name: string; icon: LucideIcon }>;
export type ClubArea = keyof typeof CLUB_AREAS;

export type Group = { id: string; name: string; hue: number; owner_id: string };
/** What every area of the club needs to know. */
export type ClubProps = { group: Group; club: Club; members: GroupProfile[]; meId: string };

/** Runs a change in the club and refreshes its page. */
export function useClubAction<T, R>(groupId: string, fn: (v: T) => Promise<R>, done?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (done) toast.success(done);
      return Promise.all([
        qc.invalidateQueries({ queryKey: ["club", groupId] }),
        qc.invalidateQueries({ queryKey: ["club-library", groupId] }),
      ]);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function Cover({ t, className }: { t: ClubTitle; className?: string }) {
  return (
    <Link
      to="/titulo/$id"
      params={{ id: t.id }}
      aria-label={t.name}
      className={cn(
        "relative block aspect-[2/3] shrink-0 overflow-hidden rounded-lg border border-border",
        className,
      )}
    >
      <CoverArt id={t.id} kind={t.kind as Kind} hue={t.hue} />
      <CoverImage id={t.id} alt={`Capa de ${t.name}`} />
    </Link>
  );
}

/** Small faces of members, with their names for screen readers. */
export function Faces({ ids, members }: { ids: string[]; members: GroupProfile[] }) {
  const people = ids.flatMap((id) => members.find((m) => m.id === id) ?? []);
  if (!people.length) return null;
  return (
    <span className="flex items-center -space-x-1.5">
      {people.slice(0, 6).map((p) => (
        <span key={p.id} title={p.display_name}>
          <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={22} />
          <span className="sr-only">{p.display_name}</span>
        </span>
      ))}
      {people.length > 6 && (
        <span className="pl-3 text-xs text-muted-foreground">+{people.length - 6}</span>
      )}
    </span>
  );
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="h-2 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-brand transition-[width]"
        style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }}
      />
    </div>
  );
}

/** Who confirmed, and your own answer. */
export function Attendance({
  e,
  group,
  members,
  meId,
}: { e: ClubEvent } & Omit<ClubProps, "club">) {
  const answer = useClubAction(group.id, (going: boolean) =>
    answerEvent({ data: { groupId: group.id, id: e.id, going } }),
  );
  const mine = e.going.includes(meId) ? true : e.notGoing.includes(meId) ? false : null;
  const button = (going: boolean, label: string) => (
    <button
      type="button"
      aria-pressed={mine === going}
      disabled={answer.isPending}
      onClick={() => answer.mutate(going)}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold disabled:opacity-50",
        mine === going
          ? "border-transparent bg-brand text-primary-foreground"
          : "border-border hover:border-primary",
      )}
    >
      {going ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
      {label}
    </button>
  );
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {e.going.length} de {members.length}{" "}
        {members.length === 1 ? "membro confirmado" : "membros confirmados"}
      </p>
      <Progress value={e.going.length} max={members.length} label="Membros confirmados" />
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {button(true, "Vou")}
        {button(false, "Não vou")}
        <Faces ids={e.going} members={members} />
      </div>
    </div>
  );
}

function ClubCover({ group, club }: { group: Group; club: Club }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className="relative aspect-[5/2] w-full overflow-hidden rounded-2xl sm:aspect-[3/1]"
      style={{
        background: `linear-gradient(120deg, oklch(0.42 0.14 ${group.hue}), oklch(0.2 0.07 ${group.hue + 50}))`,
      }}
    >
      {club.cover_url && !failed ? (
        <img
          src={club.cover_url}
          alt=""
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : club.shelf.length > 0 ? (
        // Without a picture, the cover is the club's own shelf.
        <div aria-hidden className="absolute inset-0 flex justify-center gap-2 p-3 opacity-80">
          {club.shelf.map((t) => (
            <span
              key={t.id}
              className="relative aspect-[2/3] h-full shrink-0 overflow-hidden rounded-md"
            >
              <CoverArt id={t.id} kind={t.kind as Kind} hue={t.hue} />
              <CoverImage id={t.id} alt="" />
            </span>
          ))}
        </div>
      ) : (
        <span
          aria-hidden
          className="absolute -bottom-8 right-6 font-display text-[10rem] font-extrabold leading-none text-white/15"
        >
          {group.name.trim()[0]?.toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function ClubHome({
  group,
  club,
  members,
  meId,
  title,
  onMembers,
  onArea,
  onSchedule,
}: ClubProps & {
  /** The club's name, which members can edit in place. */
  title: React.ReactNode;
  onMembers: () => void;
  onArea: (a: ClubArea) => void;
  onSchedule: (t: ClubTitle) => void;
}) {
  const [editing, setEditing] = useState(false);
  const now = Date.now();
  const h = highlightOf(club.events, club.polls, now);
  const openPolls = club.polls.filter((p) => isOpen(p, now)).length;
  const coming = club.events.filter((e) => !isPast(e, now)).length;
  const hint: Partial<Record<ClubArea, string>> = {
    ...(openPolls ? { votacoes: openPolls === 1 ? "1 aberta" : `${openPolls} abertas` } : {}),
    ...(coming ? { eventos: coming === 1 ? "1 marcado" : `${coming} marcados` } : {}),
    ...(club.lists.length ? { listas: String(club.lists.length) } : {}),
  };
  return (
    <div>
      <ClubCover group={group} club={club} />
      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          {title}
          <p className="text-sm text-muted-foreground">
            <button type="button" onClick={onMembers} className="hover:text-foreground">
              {members.length} {members.length === 1 ? "membro" : "membros"}
            </button>{" "}
            · Grupo privado
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
            {CLUB_TYPES[club.type]}
          </span>
          {group.owner_id === meId && (
            <button
              type="button"
              aria-expanded={editing}
              onClick={() => setEditing(!editing)}
              className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold hover:border-primary"
            >
              <Settings2 className="h-3.5 w-3.5" /> Editar clube
            </button>
          )}
        </div>
      </div>
      {club.about && !editing && (
        <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm">{club.about}</p>
      )}
      {editing && <EditClub group={group} club={club} onDone={() => setEditing(false)} />}

      <section className="mt-5 border-t border-border pt-5">
        <h2 className="text-lg font-bold">{h ? headline(h, now) : "Próxima sessão"}</h2>
        {!h ? (
          <div className="mt-2 text-sm text-muted-foreground">
            <p>Nada marcado ainda. Escolham juntos o que ver ou jogar.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Action onClick={() => onArea("votacoes")}>
                {openPolls ? "Votar no próximo" : "Abrir uma votação"}
              </Action>
              <Action plain onClick={() => onArea("eventos")}>
                Marcar uma sessão
              </Action>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex gap-4">
            {(h.type === "sessao" ? h.event.title : h.title) && (
              <Cover
                t={(h.type === "sessao" ? h.event.title : h.title)!}
                className="w-24 self-start sm:w-28"
              />
            )}
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-bold leading-tight">
                {h.type === "sessao" ? eventName(h.event) : h.title.name}
              </h3>
              {h.type === "sessao" ? (
                <>
                  <EventLine e={h.event} now={now} />
                  <div className="mt-2">
                    <Attendance e={h.event} group={group} members={members} meId={meId} />
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Venceu a votação “{h.poll.question}”. Falta combinar o dia.
                  </p>
                  <div className="mt-3">
                    <Action onClick={() => onSchedule(h.title)}>Marcar o dia</Action>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="mt-6 border-t border-border pt-5">
        <h2 className="text-lg font-bold">Área do clube</h2>
        <ul className="mt-2 grid grid-cols-1 gap-x-6 min-[420px]:grid-cols-2">
          {(Object.keys(CLUB_AREAS) as ClubArea[]).map((a) => {
            const { name, icon: Icon } = CLUB_AREAS[a];
            return (
              <li key={a}>
                <button
                  type="button"
                  onClick={() => onArea(a)}
                  className="-mx-2 flex w-full items-center gap-2.5 rounded-lg px-2 py-3 text-left hover:bg-muted"
                >
                  <Icon className="h-5 w-5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  {hint[a] && <span className="text-xs text-muted-foreground">{hint[a]}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function EventLine({ e, now }: { e: ClubEvent; now: number }) {
  return (
    <p className="mt-1 text-sm text-muted-foreground">
      {whenOf(e.starts_at, now)}
      {e.name && e.title && ` · ${e.title.name}`}
      {e.place && (
        <span className="flex items-center gap-1 break-words">
          <MapPin className="h-3.5 w-3.5 shrink-0" /> <span className="min-w-0">{e.place}</span>
        </span>
      )}
    </p>
  );
}

export function Action({
  plain,
  ...props
}: { plain?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50",
        plain
          ? "border border-border text-foreground hover:border-primary"
          : "bg-brand text-primary-foreground",
      )}
    />
  );
}

function EditClub({ group, club, onDone }: { group: Group; club: Club; onDone: () => void }) {
  const [type, setType] = useState<ClubType>(club.type);
  const [about, setAbout] = useState(club.about);
  const [cover, setCover] = useState<string | null | undefined>(undefined);
  const file = useRef<HTMLInputElement>(null);
  const save = useClubAction(
    group.id,
    () =>
      updateClub({
        data: { groupId: group.id, type, about, ...(cover === undefined ? {} : { cover }) },
      }),
    "Clube atualizado",
  );
  async function pick(f: File | undefined) {
    if (!f) return;
    try {
      setCover(await resizeImage(f, 1600, 0.8));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  const shown = cover === undefined ? club.cover_url : cover;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(undefined, { onSuccess: onDone });
      }}
      className="mt-4 space-y-4 rounded-xl border border-border bg-card p-4 text-sm"
    >
      <fieldset>
        <legend className="mb-1.5 font-semibold">Tipo de clube</legend>
        <div className="flex flex-wrap gap-2">
          {CLUB_TYPE_IDS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className={cn(
                "rounded-full border px-3 py-1",
                type === t
                  ? "border-transparent bg-brand font-semibold text-primary-foreground"
                  : "border-border text-muted-foreground",
              )}
            >
              {CLUB_TYPES[t]}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-1.5 block font-semibold">Sobre o clube</span>
        <textarea
          value={about}
          onChange={(e) => setAbout(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="O que vocês gostam de ver e jogar juntos?"
          className="w-full rounded-md border border-input bg-muted px-3 py-2 outline-none focus:border-primary"
        />
      </label>
      <div>
        <span className="mb-1.5 block font-semibold">Capa</span>
        {shown && <img src={shown} alt="" className="mb-2 h-24 rounded-lg object-cover" />}
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <div className="flex flex-wrap gap-2">
          <Action plain onClick={() => file.current?.click()}>
            <span className="flex items-center gap-1.5">
              <ImagePlus className="h-4 w-4" /> Escolher imagem
            </span>
          </Action>
          {shown && (
            <Action plain onClick={() => setCover(null)}>
              Tirar imagem
            </Action>
          )}
        </div>
      </div>
      <div className="flex gap-2">
        <Action type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}
        </Action>
        <Action plain onClick={onDone}>
          Cancelar
        </Action>
      </div>
    </form>
  );
}
