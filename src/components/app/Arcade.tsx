import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { HelpCircle, Swords, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  gameOf,
  GAMES,
  MAX_SCORE,
  themeName,
  themesOf,
  type DuelView,
  type Game,
  type Ranked,
  type Round,
} from "@/lib/arcade";
import { acceptDuel, arcadeHome, declineDuel, startRound } from "@/lib/arcade.functions";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";

export const arcadeQuery = { queryKey: ["arcade"], queryFn: () => arcadeHome() };

/** Opens a round just created or accepted, without loading it again. */
export function useOpenRound(run: () => Promise<Round>) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: run,
    onSuccess: (round) => {
      qc.setQueryData(["arcade-round", round.id], { round, duels: [] });
      return navigate({ to: "/arcade/$id", params: { id: round.id } });
    },
    onError: (e) => toast.error(e.message),
  });
}

const HUE: Record<Game, number> = {
  poster: 25,
  quiz: 285,
  duelo: 350,
  personagem: 155,
  tempo: 230,
  sinopse: 60,
};

/** Little marquee of each machine: it shows how the game is played. */
function Marquee({ game }: { game: Game }) {
  const h = HUE[game];
  const light = `oklch(0.86 0.12 ${h})`;
  const icon = { className: "h-16 w-16", strokeWidth: 1.5, color: light };
  return (
    <div
      aria-hidden
      className="grid h-32 place-items-center"
      style={{ background: `oklch(0.3 0.09 ${h})` }}
    >
      {game === "poster" && (
        <span className="grid grid-cols-4 gap-0.5">
          {Array.from({ length: 24 }, (_, i) => (
            <span
              key={i}
              className="h-3.5 w-3.5"
              style={{
                background: [2, 9, 13, 14, 20].includes(i) ? light : `oklch(0.42 0.09 ${h})`,
              }}
            />
          ))}
        </span>
      )}
      {game === "quiz" && <HelpCircle {...icon} />}
      {game === "duelo" && <Swords {...icon} />}
      {game === "personagem" && <UserRound {...icon} fill={light} />}
      {game === "tempo" && (
        <span className="flex items-end gap-1.5">
          {[24, 36, 48, 60, 72].map((v) => (
            <span key={v} className="w-5" style={{ height: v, background: light }} />
          ))}
        </span>
      )}
      {game === "sinopse" && (
        <span className="grid w-36 gap-2">
          {["100%", "82%", "94%", "55%"].map((w) => (
            <span key={w} className="h-2.5" style={{ width: w, background: light }} />
          ))}
        </span>
      )}
    </div>
  );
}

function Machine({ game, best }: { game: (typeof GAMES)[number]; best: number | undefined }) {
  const themes = themesOf(game.id);
  const [theme, setTheme] = useState(themes[0]!.id);
  const start = useOpenRound(() => startRound({ data: { game: game.id, theme } }));
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <Marquee game={game.id} />
      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-lg font-bold leading-tight">{game.name}</h2>
        <p className="mt-1 flex-1 text-sm text-muted-foreground">{game.help}</p>
        <p className="mt-3 text-sm">
          {best === undefined ? (
            <span className="text-muted-foreground">Você ainda não jogou</span>
          ) : (
            <>
              Seu recorde: <b>{best}</b>
              <span className="text-muted-foreground"> de {MAX_SCORE}</span>
            </>
          )}
        </p>
        <div className="mt-3 flex gap-2">
          {themes.length > 1 && (
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              aria-label={`${game.id === "duelo" ? "Fandom" : "Categoria"} de ${game.name}`}
              className="min-w-0 flex-1 rounded-lg border border-input bg-muted px-2 text-sm"
            >
              {themes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => start.mutate()}
            disabled={start.isPending}
            aria-label={`Jogar ${game.name}`}
            className={cn(
              "rounded-lg bg-brand px-5 py-2 text-sm font-bold text-primary-foreground disabled:opacity-60",
              themes.length === 1 && "flex-1",
            )}
          >
            {start.isPending ? "Abrindo…" : "Jogar"}
          </button>
        </div>
      </div>
    </li>
  );
}

export function duelResult(d: DuelView): string {
  if (d.mine === null || d.theirs === null) return "";
  if (d.mine === d.theirs) return "Empate";
  return d.mine > d.theirs ? "Você venceu" : `${d.rival.display_name} venceu`;
}

function Duel({ d }: { d: DuelView }) {
  const qc = useQueryClient();
  const open = useOpenRound(() => acceptDuel({ data: { id: d.id } }));
  const decline = useMutation({
    mutationFn: () => declineDuel({ data: { id: d.id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["arcade"] }),
    onError: (e) => toast.error(e.message),
  });
  const theme = themeName(d.game, d.theme);
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <Avatar name={d.rival.display_name} hue={d.rival.avatar_hue} src={d.rival.avatar_url} />
      <div className="min-w-0 flex-1 basis-36 text-sm">
        <Link
          to="/u/$username"
          params={{ username: d.rival.username }}
          className="block truncate font-bold hover:underline"
        >
          {d.rival.display_name}
        </Link>
        <p className="text-muted-foreground">
          {gameOf(d.game).name}
          {d.game !== "quiz" && ` · ${theme}`}
        </p>
      </div>
      {d.state === "sua-vez" && (
        <div className="flex gap-2">
          {!d.round && (
            <button
              onClick={() => decline.mutate()}
              disabled={decline.isPending || open.isPending}
              className="rounded-lg border border-border px-3 py-1.5 text-sm"
            >
              Recusar
            </button>
          )}
          <button
            onClick={() => open.mutate()}
            disabled={decline.isPending || open.isPending}
            className="rounded-lg bg-brand px-4 py-1.5 text-sm font-bold text-primary-foreground disabled:opacity-60"
          >
            {d.round ? "Continuar" : "Aceitar"}
          </button>
        </div>
      )}
      {d.state === "esperando" && (
        <p className="text-sm text-muted-foreground">Esperando a vez da outra pessoa</p>
      )}
      {d.state === "recusado" && <p className="text-sm text-muted-foreground">Recusou o desafio</p>}
      {d.state === "fim" && d.round && (
        <Link
          to="/arcade/$id"
          params={{ id: d.round }}
          className="text-right text-sm hover:underline"
        >
          <b className="block">
            {d.mine} × {d.theirs}
          </b>
          <span className="text-muted-foreground">{duelResult(d)}</span>
        </Link>
      )}
    </li>
  );
}

function Ranking({ list, meId }: { list: Ranked[]; meId: string }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-lg font-bold">Ranking da semana</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Entre você e quem você segue. Vale a sua melhor rodada de cada jogo, e tudo recomeça na
        segunda-feira.
      </p>
      {list.length === 0 ? (
        <p className="mt-4 text-sm">Ninguém pontuou nesta semana. Jogue e saia na frente.</p>
      ) : (
        <ol className="mt-2 divide-y divide-border">
          {list.slice(0, 10).map((r) => (
            <li key={r.person.id} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="w-5 text-center font-bold">
                {1 + list.filter((x) => x.points > r.points).length}
              </span>
              <Avatar
                name={r.person.display_name}
                hue={r.person.avatar_hue}
                src={r.person.avatar_url}
                size={32}
              />
              <span className="min-w-0 flex-1 truncate font-semibold">
                {r.person.id === meId ? "Você" : r.person.display_name}
              </span>
              <span className="text-right">
                <b className="block leading-tight">{r.points}</b>
                <span className="text-xs text-muted-foreground">
                  {r.games} {r.games === 1 ? "jogo" : "jogos"}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function Arcade({ meId }: { meId: string }) {
  const { data, isLoading, isError } = useQuery(arcadeQuery);
  const waiting = data?.duels.filter((d) => d.state === "sua-vez") ?? [];
  const others = data?.duels.filter((d) => d.state !== "sua-vez").slice(0, 8) ?? [];
  return (
    <>
      <h1 className="text-3xl font-extrabold">Lorebox Arcade</h1>
      <p className="mt-1 max-w-2xl text-muted-foreground">
        Minijogos sobre jogos, séries e filmes. Cada rodada tem cinco perguntas e vale até{" "}
        {MAX_SCORE} pontos.
      </p>
      {isLoading ? (
        <p className="mt-8 text-sm text-muted-foreground">Ligando as máquinas…</p>
      ) : isError ? (
        <p className="mt-8 text-sm text-muted-foreground">
          O Arcade não carregou. Atualize a página para tentar de novo.
        </p>
      ) : !data?.supported ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-6 text-sm">
          O Arcade ainda está sendo montado. Volte daqui a pouco.
        </p>
      ) : (
        <>
          {waiting.length > 0 && (
            <section className="mt-6 rounded-xl border-2 border-primary bg-card p-4">
              <h2 className="text-lg font-bold">
                {waiting.length === 1
                  ? "Você recebeu um desafio"
                  : `Você recebeu ${waiting.length} desafios`}
              </h2>
              <ul className="divide-y divide-border">
                {waiting.map((d) => (
                  <Duel key={d.id} d={d} />
                ))}
              </ul>
            </section>
          )}
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GAMES.map((g) => (
              <Machine key={g.id} game={g} best={data.best[g.id]} />
            ))}
          </ul>
          <div className="mt-8 grid items-start gap-4 lg:grid-cols-2">
            <Ranking list={data.ranking} meId={meId} />
            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="text-lg font-bold">Seus desafios</h2>
              {others.length === 0 ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  Termine uma rodada de qualquer jogo e toque em “Desafiar um amigo”. A outra pessoa
                  responde às mesmas perguntas.
                </p>
              ) : (
                <ul className="mt-1 divide-y divide-border">
                  {others.map((d) => (
                    <Duel key={d.id} d={d} />
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
