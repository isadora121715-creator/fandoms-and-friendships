import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { filmCast } from "@/lib/catalog.functions";
import { findFilmCast, type FilmCastMember } from "@/lib/lookup";
import { episodeStats } from "@/lib/profile.functions";
import { cn } from "@/lib/utils";
import { Stars } from "./bits";

/**
 * Films reuse the episode_ratings table for the "best of the cast" vote: one fixed slot,
 * season 1 / episode 1, per person and film. (The film's own stars stay in library_entries.)
 */
const FILM_SLOT = { season: 1, episode: 1 } as const;
const LS_KEY = "lorebox_film_cast";

function readCache(id: string): FilmCastMember[] | undefined {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<
      string,
      FilmCastMember[]
    >;
    return all[id];
  } catch {
    return undefined;
  }
}
function writeCache(id: string, cast: FilmCastMember[]) {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<
      string,
      FilmCastMember[]
    >;
    localStorage.setItem(LS_KEY, JSON.stringify({ ...all, [id]: cast }));
  } catch {
    /* storage unavailable: fetched again next time */
  }
}

export function FilmCast({
  title,
  userId,
  rating,
  onRate,
}: {
  title: { id: string; name: string; year: number };
  userId: string;
  rating: number;
  onRate: (v: number) => void;
}) {
  const titleId = title.id;
  const qc = useQueryClient();
  const cast = useQuery({
    queryKey: ["film-cast", titleId],
    staleTime: Infinity,
    retry: 1,
    queryFn: async () => {
      const hit = readCache(titleId);
      if (hit?.length) return hit;
      // Browser first (no shared-server rate limits), server as a backup.
      let list = await findFilmCast(title).catch(() => [] as FilmCastMember[]);
      if (!list.length) list = await filmCast({ data: { id: titleId } }).catch(() => []);
      if (list.length) writeCache(titleId, list);
      return list;
    },
  });
  const mine = useQuery({
    queryKey: ["film-best", userId, titleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("episode_ratings")
        .select("best_character")
        .match({ user_id: userId, title_id: titleId, ...FILM_SLOT })
        .maybeSingle();
      if (error) throw error;
      return data?.best_character ?? null;
    },
  });
  const stats = useQuery({
    queryKey: ["episode-stats", titleId],
    queryFn: () => episodeStats({ data: { titleId } }),
    staleTime: 60_000,
  });
  const community = stats.data?.find(
    (s) => s.season === FILM_SLOT.season && s.episode === FILM_SLOT.episode,
  );

  const pick = useMutation({
    mutationFn: async (actor: string | null) => {
      const key = { user_id: userId, title_id: titleId, ...FILM_SLOT };
      const { error } = actor
        ? await supabase
            .from("episode_ratings")
            .upsert(
              { ...key, best_character: actor, rating: null, updated_at: new Date().toISOString() },
              { onConflict: "user_id,title_id,season,episode" },
            )
        : await supabase.from("episode_ratings").delete().match(key);
      if (error) throw error;
      return actor;
    },
    onSuccess: (actor) => {
      qc.invalidateQueries({ queryKey: ["film-best", userId, titleId] });
      qc.invalidateQueries({ queryKey: ["episode-stats", titleId] });
      if (actor) toast.success(`${actor} foi o seu destaque do elenco`);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Sua nota para o filme
        </p>
        <div className="mt-2">
          <Stars value={rating} size={28} onChange={onRate} />
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-bold">Quem do elenco foi melhor?</h3>
          {community?.topCharacter && (
            <span className="flex items-center gap-1 text-sm">
              <Crown className="h-4 w-4 text-primary" />
              Comunidade: <b>{community.topCharacter}</b>
              <span className="text-muted-foreground">
                ({community.topCharacterVotes}{" "}
                {community.topCharacterVotes === 1 ? "voto" : "votos"})
              </span>
            </span>
          )}
        </div>

        {cast.isLoading ? (
          <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando elenco…
          </p>
        ) : cast.isError ? (
          <p className="py-6 text-sm text-muted-foreground">
            Não foi possível carregar o elenco agora. Tente de novo em instantes.
          </p>
        ) : !cast.data?.length ? (
          <p className="py-6 text-sm text-muted-foreground">
            Não encontramos o elenco deste filme.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {cast.data.map((c) => {
              const on = mine.data === c.actor;
              return (
                <button
                  key={`${c.actor}-${c.character ?? ""}`}
                  type="button"
                  disabled={pick.isPending}
                  onClick={() => pick.mutate(on ? null : c.actor)}
                  className="group text-center"
                >
                  <div
                    className={cn(
                      "relative mx-auto aspect-square w-full overflow-hidden rounded-full border-2 bg-muted",
                      on ? "border-primary" : "border-transparent group-hover:border-border",
                    )}
                  >
                    {c.image ? (
                      <img
                        src={c.image}
                        alt={c.actor}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <span className="absolute inset-0 grid place-items-center font-display text-2xl font-bold text-muted-foreground">
                        {c.actor[0]}
                      </span>
                    )}
                    {on && (
                      <span className="absolute inset-x-0 bottom-0 grid place-items-center bg-primary py-1 text-primary-foreground">
                        <Crown className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <p className={cn("mt-1.5 truncate text-xs font-semibold", on && "text-primary")}>
                    {c.actor}
                  </p>
                  {c.character && (
                    <p className="truncate text-[11px] text-muted-foreground">{c.character}</p>
                  )}
                </button>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-[11px] text-muted-foreground">
          Elenco e fotos: Wikidata / Wikimedia Commons. Toque de novo para desmarcar.
        </p>
      </section>
    </div>
  );
}
