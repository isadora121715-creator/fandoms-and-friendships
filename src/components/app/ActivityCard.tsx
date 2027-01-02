import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import {
  Bookmark,
  Flag,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Share2,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { headline, type FeedActivity } from "@/lib/activity";
import {
  activityComments,
  commentActivity,
  deleteActivityComment,
  likeActivity,
  removeActivity,
  saveActivity,
  savedActivities,
} from "@/lib/activity.functions";
import { medalName, monthName } from "@/lib/competition";
import { kindLabel, timeAgo, type Kind } from "@/lib/db";
import { cn } from "@/lib/utils";
import { Avatar, Poster, Stars } from "./bits";
import { MedalIcon, metalOf } from "./Medals";
import { ReportButton, ReportDialog } from "./Safety";

export const savedActivitiesQuery = {
  queryKey: ["saved", "activities"],
  queryFn: () => savedActivities(),
};

const DONE = ["Concluído", "Assistido", "Lido"];

function Details({ a }: { a: FeedActivity }) {
  if (a.kind === "medalha")
    return (
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-3">
        {a.medals.slice(0, 4).map((m) => (
          <li key={`${m.kind}-${m.genre}`} className="flex items-center gap-3 text-sm">
            <MedalIcon medal={m} />
            <span>
              <b className="block leading-tight">{medalName(m)}</b>
              <span className="text-xs text-muted-foreground">
                {metalOf(m)}
                {a.month ? ` · ${monthName(a.month)}` : ""}
              </span>
            </span>
          </li>
        ))}
      </ul>
    );
  if (a.kind === "lista" && a.list)
    return (
      <Link
        to="/listas/$id"
        params={{ id: a.list.id }}
        className="mt-3 block rounded-lg bg-muted px-4 py-3 hover:underline"
      >
        <b className="text-lg leading-tight">{a.list.name}</b>
        <span className="block text-sm text-muted-foreground">
          {a.list.count} {a.list.count === 1 ? "título" : "títulos"}
        </span>
      </Link>
    );
  if (a.kind === "tierlist" && a.tier)
    return (
      <Link
        to="/tierlist/$id"
        params={{ id: a.tier.id }}
        className="mt-3 block rounded-lg bg-muted px-4 py-3 hover:underline"
      >
        <b className="text-lg leading-tight">{a.tier.name}</b>
        {a.title && (
          <span className="block text-sm text-muted-foreground">Personagens de {a.title.name}</span>
        )}
      </Link>
    );
  if (a.kind === "capitulo" && a.chapter)
    return (
      <Link
        to="/diarios/$id"
        params={{ id: a.chapter.diary.id }}
        className="mt-3 block overflow-hidden rounded-lg bg-muted"
      >
        {a.chapter.image && (
          <img
            src={a.chapter.image}
            alt=""
            loading="lazy"
            className="max-h-72 w-full object-cover"
          />
        )}
        <span className="block px-4 py-3">
          <span className="block text-sm text-muted-foreground">
            {a.chapter.diary.name}
            {a.title && ` · ${a.title.name}`}
          </span>
          <b className="block break-words text-lg leading-tight">{a.chapter.name}</b>
          {a.chapter.body && (
            <span className="mt-1 block whitespace-pre-wrap break-words text-sm">
              {a.chapter.body}
            </span>
          )}
        </span>
      </Link>
    );
  const t = a.title;
  if (!t) return null;
  const status = a.entry?.status;
  return (
    <div className="mt-3 flex gap-4">
      <Poster t={t} showName={false} className="w-24 shrink-0 self-start sm:w-28" />
      <div className="min-w-0">
        <Link
          to="/titulo/$id"
          params={{ id: t.id }}
          className="text-lg font-bold leading-tight hover:underline"
        >
          {t.name}
        </Link>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {status && (
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                DONE.includes(status)
                  ? "bg-emerald-500/15 text-emerald-700 [html:not(.light)_&]:text-emerald-400"
                  : "bg-muted",
              )}
            >
              {status}
            </span>
          )}
          <span className="text-muted-foreground">
            {a.kind === "episodio"
              ? `Temporada ${a.season} · Episódio ${a.episode}`
              : (a.entry?.platform ?? kindLabel[t.kind as Kind])}
          </span>
        </p>
        {(a.episodeRating ?? a.entry?.rating) != null && (
          <div className="mt-2">
            <Stars value={Number(a.episodeRating ?? a.entry?.rating)} />
          </div>
        )}
        {a.friend && a.kind !== "comum" && (
          <p className="mt-2 text-sm text-muted-foreground">
            Título em comum com{" "}
            <Link
              to="/u/$username"
              params={{ username: a.friend.username }}
              className="font-semibold text-foreground hover:underline"
            >
              {a.friend.display_name}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

function Comments({ a, meId }: { a: FeedActivity; meId: string }) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["activity-comments", a.id],
    queryFn: () => activityComments({ data: { id: a.id } }),
  });
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["activity-comments", a.id] }),
      qc.invalidateQueries({ queryKey: ["feed"] }),
    ]);
  const add = useMutation({
    mutationFn: () => commentActivity({ data: { id: a.id, body: body.trim() } }),
    onSuccess: () => {
      setBody("");
      return refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteActivityComment({ data: { id } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3">
      {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
      {isError && (
        <p className="text-sm text-muted-foreground">Não deu para carregar os comentários.</p>
      )}
      {data?.map((c) => (
        <div key={c.id} className="flex gap-2 text-sm">
          <Avatar
            name={c.profiles?.display_name ?? "?"}
            hue={c.profiles?.avatar_hue ?? 270}
            src={c.profiles?.avatar_url}
            size={24}
          />
          <p className="min-w-0 flex-1 break-words">
            <b>{c.profiles?.display_name}</b> {c.body}
          </p>
          {c.user_id !== meId && <ReportButton kind="ativcoment" id={c.id} />}
          {(c.user_id === meId || a.user.id === meId) && (
            <button
              type="button"
              onClick={() => remove.mutate(c.id)}
              aria-label="Apagar comentário"
              className="shrink-0 self-start text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim() && !add.isPending) add.mutate();
        }}
        className="flex gap-2"
      >
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1000}
          aria-label="Seu comentário"
          placeholder="Comente…"
          className="min-w-0 flex-1 rounded-md border border-input bg-muted px-3 py-1.5 text-sm outline-none focus:border-primary"
        />
        <button
          disabled={add.isPending}
          className="rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          Enviar
        </button>
      </form>
    </div>
  );
}

function Action({
  on,
  onClick,
  icon,
  children,
  ...rest
}: {
  on?: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
  "aria-expanded"?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...(on === undefined ? {} : { "aria-pressed": on })}
      {...rest}
      className={cn(
        "flex items-center gap-1.5 whitespace-nowrap py-1 hover:text-foreground",
        on ? "font-semibold text-foreground" : "text-muted-foreground",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** On phones the number takes the place of the word, so the four actions fit in one line. */
function Counted({ name, n }: { name: string; n: number }) {
  if (n === 0) return name;
  return (
    <span>
      <span className="sr-only sm:not-sr-only">{name} · </span>
      {n}
    </span>
  );
}

/** Something a person did on Lorebox, written by the site itself. */
export function ActivityCard({
  a,
  meId,
  open: startOpen = false,
  onRemoved,
}: {
  a: FeedActivity;
  meId: string;
  open?: boolean;
  onRemoved?: () => void;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(startOpen);
  const [reporting, setReporting] = useState(false);
  const { data: saved } = useQuery(savedActivitiesQuery);
  const isSaved = saved?.some((s) => s.id === a.id) ?? false;
  const mine = a.user.id === meId;
  const refresh = () => qc.invalidateQueries({ queryKey: ["feed"] });

  const like = useMutation({
    mutationFn: (on: boolean) => likeActivity({ data: { id: a.id, on } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const save = useMutation({
    mutationFn: (on: boolean) => saveActivity({ data: { id: a.id, on } }),
    onSuccess: (_r, on) => {
      toast(on ? "Atividade salva no seu perfil" : "Removida dos salvos");
      return qc.invalidateQueries({ queryKey: ["saved"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: () => removeActivity({ data: { id: a.id } }),
    onSuccess: () => {
      toast("Atividade tirada do feed");
      onRemoved?.();
      return refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  // The heart answers right away; the server's answer then replaces it.
  const liked = like.isPending ? like.variables : a.liked;
  const likes = a.likes + (like.isPending ? Number(like.variables) - Number(a.liked) : 0);

  async function share() {
    const url = `${window.location.origin}/atividade/${a.id}`;
    const text = `${a.user.display_name}: ${headline(a, "")}`;
    try {
      if (navigator.share) await navigator.share({ title: "Lorebox", text, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copiado para compartilhar");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error("Não deu para compartilhar.");
    }
  }

  const report =
    a.kind === "lista" && a.list
      ? ({ kind: "lista", id: a.list.id } as const)
      : a.kind === "tierlist" && a.tier
        ? ({ kind: "tierlist", id: a.tier.id } as const)
        : a.kind === "capitulo" && a.chapter
          ? ({ kind: "capitulo", id: a.chapter.id } as const)
          : ({ kind: "perfil", id: a.user.id } as const);

  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <Link to="/u/$username" params={{ username: a.user.username }} className="shrink-0">
          <Avatar name={a.user.display_name} hue={a.user.avatar_hue} src={a.user.avatar_url} />
        </Link>
        <div className="min-w-0 flex-1 text-sm">
          <Link
            to="/u/$username"
            params={{ username: a.user.username }}
            className="block truncate font-bold hover:underline"
          >
            {a.user.display_name}
          </Link>
          <p className="truncate text-muted-foreground">
            @{a.user.username} · {timeAgo(a.created_at)}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Mais opções"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal className="h-5 w-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {mine ? (
              <>
                <DropdownMenuItem onSelect={() => remove.mutate()}>
                  <Trash2 className="h-4 w-4" /> Tirar do feed
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/privacidade" hash="atividades">
                    <SlidersHorizontal className="h-4 w-4" /> Escolher o que aparece
                  </Link>
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem onSelect={() => setReporting(true)}>
                <Flag className="h-4 w-4" /> Denunciar
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <p className="mt-3">{headline(a, meId)}</p>
      <Details a={a} />
      {a.more > 0 && (
        <Link
          to="/u/$username"
          params={{ username: a.user.username }}
          className="mt-3 block text-sm font-semibold hover:underline"
        >
          e mais {a.more} no mesmo dia
        </Link>
      )}

      <div className="mt-4 flex justify-between gap-2 border-t border-border pt-3 text-xs sm:text-sm">
        <Action
          on={liked}
          onClick={() => !like.isPending && like.mutate(!a.liked)}
          icon={<Heart className={cn("h-4 w-4", liked && "fill-primary text-primary")} />}
        >
          <Counted name="Curtir" n={likes} />
        </Action>
        <Action
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          icon={<MessageCircle className="h-4 w-4" />}
        >
          <Counted name="Comentar" n={a.comments} />
        </Action>
        <Action
          on={isSaved}
          onClick={() => !save.isPending && save.mutate(!isSaved)}
          icon={<Bookmark className={cn("h-4 w-4", isSaved && "fill-primary text-primary")} />}
        >
          {isSaved ? "Salvo" : "Salvar"}
        </Action>
        <Action onClick={() => void share()} icon={<Share2 className="h-4 w-4" />}>
          Compartilhar
        </Action>
      </div>
      {open && <Comments a={a} meId={meId} />}
      {reporting && <ReportDialog {...report} open onOpenChange={setReporting} />}
    </article>
  );
}
