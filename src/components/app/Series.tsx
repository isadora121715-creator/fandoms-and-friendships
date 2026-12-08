import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCheck,
  ChevronDown,
  Crown,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Tv,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { episodeStats, type EpisodeStat } from "@/lib/profile.functions";
import { useCast, useEpisodes, useShowId, type CastMember, type Episode } from "@/lib/tvmaze";
import { saveWatchCount, timesLabel, useWatchSupport } from "@/lib/watch";
import { useCommentActions, useEpisodeComments } from "@/lib/episodeComments";
import { Stars } from "./bits";
import { EpisodeComments } from "./EpisodeComments";

type MyRating = { rating: number | null; best_character: string | null };
type ShowTitle = { id: string; name: string; year: number };

/** Two taps on an episode within this window remove the "watched" mark. */
const DOUBLE_TAP_MS = 320;

/** "Vezes assistido: 2x  [−] [+]" — shared by episodes and films. */
export function TimesWatched({
  times,
  onMore,
  onLess,
  label = "Vezes assistido",
}: {
  times: number;
  onMore: () => void;
  onLess: (() => void) | null;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <span className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onLess?.()}
          disabled={!onLess}
          aria-label="Uma vez a menos"
          className="grid h-7 w-7 place-items-center rounded-full border border-border disabled:opacity-40"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <b className="min-w-10 text-center text-sm">{times === 0 ? "—" : `${times}x`}</b>
        <button
          type="button"
          onClick={onMore}
          aria-label="Assisti mais uma vez"
          className="grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </span>
    </div>
  );
}

/** Expanded episode row: your stars, your best character, and what the community thinks. */
function EpisodePanel({
  times,
  onMore,
  onLess,
  my,
  stat,
  cast,
  saving,
  onRate,
  onBest,
}: {
  /** Times watched; null while the watch counter isn't available. */
  times: number | null;
  onMore: () => void;
  onLess: (() => void) | null;
  my: MyRating | undefined;
  stat: EpisodeStat | undefined;
  cast: CastMember[];
  saving: boolean;
  onRate: (rating: number | null) => void;
  onBest: (name: string | null) => void;
}) {
  const current = my?.rating != null ? Number(my.rating) : 0;
  return (
    <div className="space-y-4 border-t border-border bg-muted/40 px-3 py-4 sm:pl-[7.75rem]">
      {times !== null && <TimesWatched times={times} onMore={onMore} onLess={onLess} />}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Sua nota
        </span>
        <Stars value={current} size={22} onChange={(v) => onRate(v === current ? null : v)} />
        {saving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Melhor personagem do episódio
        </p>
        {cast.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">Personagens indisponíveis.</p>
        ) : (
          <div className="mt-2 flex gap-3 overflow-x-auto pb-1">
            {cast.slice(0, 16).map((c) => {
              const on = my?.best_character === c.character.name;
              return (
                <button
                  key={`${c.character.id}-${c.person.id}`}
                  type="button"
                  disabled={saving}
                  onClick={() => onBest(on ? null : c.character.name)}
                  className="w-16 shrink-0 text-center"
                  title={c.character.name}
                >
                  <div
                    className={cn(
                      "relative mx-auto h-14 w-14 overflow-hidden rounded-full border-2",
                      on ? "border-primary" : "border-transparent",
                    )}
                  >
                    <img
                      src={(c.character.image ?? c.person.image)!.medium}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover object-top"
                    />
                    {on && (
                      <span className="absolute inset-x-0 bottom-0 grid place-items-center bg-primary py-0.5 text-primary-foreground">
                        <Crown className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <p className={cn("mt-1 truncate text-[11px]", on && "font-bold text-primary")}>
                    {c.character.name}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-lg bg-card px-3 py-2 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Comunidade
        </p>
        {stat && (stat.avg != null || stat.topCharacter) ? (
          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
            {stat.avg != null && (
              <span className="flex items-center gap-2">
                <Stars value={stat.avg} size={13} />
                <b>{stat.avg.toFixed(1)}</b>
                <span className="text-muted-foreground">
                  {stat.votes} {stat.votes === 1 ? "nota" : "notas"}
                </span>
              </span>
            )}
            {stat.topCharacter && (
              <span className="flex items-center gap-1">
                <Crown className="h-3.5 w-3.5 text-primary" />
                {stat.topCharacter}
                <span className="text-muted-foreground">
                  ({stat.topCharacterVotes} {stat.topCharacterVotes === 1 ? "voto" : "votos"})
                </span>
              </span>
            )}
          </div>
        ) : (
          <p className="mt-1 text-muted-foreground">Seja a primeira pessoa a avaliar.</p>
        )}
      </div>
    </div>
  );
}

type Progress = { season: number | null; episode: number | null };

const watched = (e: Episode, p: Progress) =>
  !!p.season &&
  !!p.episode &&
  (e.season < p.season || (e.season === p.season && (e.number ?? 0) <= p.episode));

function formatDate(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * "Episódios" tab: pick a season, see every episode and tick off how far you got.
 * Progress is the season/episode already stored in the library entry.
 */
export function SeriesEpisodes({
  title,
  userId,
  progress,
  onProgress,
  saving,
}: {
  title: ShowTitle;
  userId: string;
  progress: Progress;
  onProgress: (season: number, episode: number | null) => void;
  saving: boolean;
}) {
  const titleId = title.id;
  const show = useShowId(title);
  const { data: episodes, isLoading, isError } = useEpisodes(show.data);
  const seasons = useMemo(
    () => [...new Set((episodes ?? []).map((e) => e.season))].sort((a, b) => a - b),
    [episodes],
  );
  const [season, setSeason] = useState<number | null>(null);
  useEffect(() => {
    if (season === null && seasons.length) setSeason(progress.season ?? seasons[0]!);
  }, [seasons, season, progress.season]);

  // Per-episode stars and "best character": yours (private) + community aggregates.
  const qc = useQueryClient();
  const [open, setOpen] = useState<number | null>(null);
  // Pending single tap on an episode's check (see tap()).
  const tapRef = useRef<{
    id: number;
    run: () => void;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  useEffect(
    () => () => {
      if (tapRef.current) clearTimeout(tapRef.current.timer);
    },
    [],
  );
  const { data: cast } = useCast(show.data);
  const characters = (cast ?? []).filter((c) => c.character.image || c.person.image);
  const canCount = useWatchSupport();
  const comments = useEpisodeComments(titleId);
  const commentActions = useCommentActions(titleId, userId);
  const { data: myRows } = useQuery({
    queryKey: ["episode-ratings", userId, titleId, canCount],
    queryFn: async () => {
      const cols = `season, episode, rating, best_character${canCount ? ", watch_count" : ""}`;
      const { data, error } = await supabase
        .from("episode_ratings")
        .select(cols)
        .eq("user_id", userId)
        .eq("title_id", titleId);
      if (error) throw error;
      return data as unknown as (MyRating & {
        season: number;
        episode: number;
        watch_count?: number;
      })[];
    },
  });
  const { data: statRows } = useQuery({
    queryKey: ["episode-stats", titleId],
    queryFn: () => episodeStats({ data: { titleId } }),
    staleTime: 60_000,
  });
  const mine = useMemo(
    () => new Map((myRows ?? []).map((r) => [`${r.season}:${r.episode}`, r])),
    [myRows],
  );
  const stats = useMemo(
    () => new Map((statRows ?? []).map((r) => [`${r.season}:${r.episode}`, r])),
    [statRows],
  );
  const rate = useMutation({
    mutationFn: async ({
      e,
      rating,
      best,
    }: {
      e: Episode;
      rating: number | null;
      best: string | null;
    }) => {
      const key = { user_id: userId, title_id: titleId, season: e.season, episode: e.number! };
      // With the watch counter the row also holds how many times it was watched: keep it.
      if (rating == null && !best && !canCount) {
        const { error } = await supabase.from("episode_ratings").delete().match(key);
        if (error) throw error;
        return;
      }
      const { error } = await supabase
        .from("episode_ratings")
        .upsert(
          { ...key, rating, best_character: best, updated_at: new Date().toISOString() },
          { onConflict: "user_id,title_id,season,episode" },
        );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["episode-ratings", userId, titleId] });
      qc.invalidateQueries({ queryKey: ["episode-stats", titleId] });
    },
    onError: (err) => toast.error(err.message),
  });
  const resetCounts = useMutation({
    mutationFn: (eps: Episode[]) =>
      Promise.all(eps.map((x) => saveWatchCount(userId, titleId, x.season, x.number!, 0))),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["episode-ratings", userId, titleId] }),
    onError: (err) => toast.error(err.message),
  });
  const rewatch = useMutation({
    mutationFn: async ({ e, n }: { e: Episode; n: number }) => {
      await saveWatchCount(userId, titleId, e.season, e.number!, n);
      return { e, n };
    },
    onSuccess: ({ e, n }) => {
      qc.invalidateQueries({ queryKey: ["episode-ratings", userId, titleId] });
      toast.success(`T${e.season} · E${e.number}: assistido ${n === 1 ? "1 vez" : `${n}x`}`);
    },
    onError: (err) => toast.error(err.message),
  });

  if (show.isLoading || (show.data && isLoading))
    return (
      <p className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Carregando episódios…
      </p>
    );
  if (!show.data || isError || !episodes?.length)
    return (
      <p className="py-8 text-sm text-muted-foreground">
        Não encontramos a lista de episódios desta série. Você ainda pode marcar temporada e
        episódio na sua biblioteca, no topo da página.
      </p>
    );

  const total = episodes.length;
  const done = episodes.filter((e) => watched(e, progress)).length;
  const list = episodes.filter((e) => e.season === season);
  const seasonDone = list.length > 0 && list.every((e) => watched(e, progress));

  /** Times watched: 0 if not watched yet, else the saved count (at least 1). */
  const timesOf = (e: Episode) =>
    watched(e, progress) ? Math.max(mine.get(`${e.season}:${e.number}`)?.watch_count ?? 0, 1) : 0;
  const isLast = (e: Episode) => progress.season === e.season && progress.episode === e.number;

  function stepBack(e: Episode) {
    // unticking the last watched episode steps the progress back one
    const i = episodes!.findIndex((x) => x.id === e.id);
    const prev = episodes![i - 1];
    onProgress(prev?.season ?? e.season, prev ? prev.number : null);
  }

  function toggle(e: Episode) {
    if (!canCount) {
      if (watched(e, progress) && isLast(e)) stepBack(e);
      else onProgress(e.season, e.number);
      return;
    }
    const n = timesOf(e);
    if (n === 0) onProgress(e.season, e.number);
    // already watched: ticking again counts another viewing (2x, 3x…)
    else rewatch.mutate({ e, n: n + 1 });
  }

  function less(e: Episode) {
    const n = timesOf(e);
    if (n >= 2) rewatch.mutate({ e, n: n - 1 });
    else if (n === 1 && isLast(e)) stepBack(e);
  }

  /** Double tap: this episode (and any watched after it) goes back to "not watched". */
  function unwatch(e: Episode) {
    if (!watched(e, progress)) return;
    const i = episodes!.findIndex((x) => x.id === e.id);
    const undone = episodes!.slice(i).filter((x) => watched(x, progress));
    const counted = undone.filter(
      (x) => (mine.get(`${x.season}:${x.number}`)?.watch_count ?? 0) > 0,
    );
    if (canCount && counted.length) resetCounts.mutate(counted);
    stepBack(e);
    toast(
      undone.length > 1
        ? `T${e.season} · E${e.number} e os seguintes desmarcados`
        : `T${e.season} · E${e.number} desmarcado`,
    );
  }

  /** One tap acts after a short pause, so a second tap can turn it into "unwatch". */
  function tap(e: Episode) {
    const pending = tapRef.current;
    if (pending?.id === e.id) {
      clearTimeout(pending.timer);
      tapRef.current = null;
      unwatch(e);
      return;
    }
    if (pending) {
      clearTimeout(pending.timer);
      pending.run();
    }
    const run = () => toggle(e);
    tapRef.current = {
      id: e.id,
      run,
      timer: setTimeout(() => {
        tapRef.current = null;
        run();
      }, DOUBLE_TAP_MS),
    };
  }

  return (
    <div>
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold">
            {progress.season && progress.episode
              ? `Você está em T${progress.season} · E${progress.episode}`
              : "Você ainda não começou"}
          </span>
          <span className="text-muted-foreground">
            {done} de {total} episódios
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {seasons.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSeason(s)}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5 text-sm",
              season === s
                ? "bg-primary font-semibold text-primary-foreground"
                : "border border-border text-muted-foreground",
            )}
          >
            Temporada {s}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {list.length} episódios
          <span className="hidden sm:inline"> · toque duas vezes no ✓ para desmarcar</span>
        </p>
        {!seasonDone && list.length > 0 && (
          <button
            type="button"
            disabled={saving}
            onClick={() => onProgress(season!, list[list.length - 1]!.number)}
            className="flex items-center gap-1 text-xs font-semibold text-primary disabled:opacity-60"
          >
            <CheckCheck className="h-4 w-4" />
            Marcar temporada inteira
          </button>
        )}
      </div>

      <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {list.map((e) => {
          const on = watched(e, progress);
          const times = timesOf(e);
          const k = `${e.season}:${e.number}`;
          const my = mine.get(k);
          const st = stats.get(k);
          const isOpen = open === e.id;
          return (
            <li key={e.id}>
              <div className="flex items-center gap-3 p-3">
                <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                  {e.image ? (
                    <img
                      src={e.image.medium}
                      alt=""
                      loading="lazy"
                      className={cn("h-full w-full object-cover", on && "opacity-60")}
                    />
                  ) : (
                    <Tv className="absolute inset-0 m-auto h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn("truncate text-sm font-semibold", on && "text-muted-foreground")}
                  >
                    <span className="text-primary">E{e.number}</span> · {e.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(e.airdate)}
                    {e.runtime ? ` · ${e.runtime} min` : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : e.id)}
                    className="mt-1 flex items-center gap-2 text-xs"
                    aria-expanded={isOpen}
                  >
                    {my?.rating ? (
                      <Stars value={Number(my.rating)} size={12} />
                    ) : (
                      <span className="text-primary">Avaliar episódio</span>
                    )}
                    {st?.avg != null && (
                      <span className="text-muted-foreground">
                        · comunidade ★ {st.avg.toFixed(1)}
                      </span>
                    )}
                    {comments.of(e.season, e.number!).length > 0 && (
                      <span className="flex items-center gap-0.5 text-muted-foreground">
                        · <MessageCircle className="h-3 w-3" />
                        {comments.of(e.season, e.number!).length}
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 text-muted-foreground transition",
                        isOpen && "rotate-180",
                      )}
                    />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={saving || rewatch.isPending}
                  onClick={() => tap(e)}
                  aria-label={
                    !on
                      ? `Marcar episódio ${e.number} como assistido`
                      : canCount
                        ? `Episódio ${e.number} assistido ${times}x. Marcar mais uma vez`
                        : `Desmarcar episódio ${e.number}`
                  }
                  title={
                    !on
                      ? "Toque para marcar como assistido"
                      : canCount
                        ? "Toque para somar mais uma vez · toque duas vezes para desmarcar"
                        : "Toque duas vezes para desmarcar"
                  }
                  className={cn(
                    "grid h-9 w-9 shrink-0 touch-manipulation select-none place-items-center rounded-full border-2 transition",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:border-primary",
                  )}
                >
                  {times >= 2 ? (
                    <span className="text-xs font-extrabold">{timesLabel(times)}</span>
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                </button>
              </div>
              {isOpen && (
                <EpisodePanel
                  times={canCount ? times : null}
                  onMore={() => toggle(e)}
                  onLess={times >= 2 || (times === 1 && isLast(e)) ? () => less(e) : null}
                  my={my}
                  stat={st}
                  cast={characters}
                  saving={rate.isPending}
                  onRate={(rating) => rate.mutate({ e, rating, best: my?.best_character ?? null })}
                  onBest={(best) =>
                    rate.mutate({ e, rating: my?.rating != null ? Number(my.rating) : null, best })
                  }
                />
              )}
              {isOpen && comments.supported && (
                <EpisodeComments
                  season={e.season}
                  episode={e.number!}
                  watched={on}
                  userId={userId}
                  comments={comments.of(e.season, e.number!)}
                  actions={commentActions}
                />
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-muted-foreground">Episódios: TVMaze.</p>
    </div>
  );
}

/** Main characters of a series, with their pictures (TVMaze). */
export function SeriesCharacters({ title }: { title: ShowTitle }) {
  const show = useShowId(title);
  const { data: cast } = useCast(show.data);
  const people = (cast ?? []).filter((c) => c.character.image || c.person.image).slice(0, 12);
  if (!people.length) return null;
  return (
    <section className="mt-8">
      <h3 className="font-bold">Personagens</h3>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {people.map((c) => (
          <div key={`${c.character.id}-${c.person.id}`} className="text-center">
            <div className="mx-auto aspect-square w-full overflow-hidden rounded-full border-2 border-border bg-muted">
              <img
                src={(c.character.image ?? c.person.image)!.medium}
                alt={c.character.name}
                loading="lazy"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <p className="mt-1.5 truncate text-xs font-semibold" title={c.character.name}>
              {c.character.name}
            </p>
            <p className="truncate text-[11px] text-muted-foreground" title={c.person.name}>
              {c.person.name}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
