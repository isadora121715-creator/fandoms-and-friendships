import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Lightbulb, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  gameOf,
  HINT_COST,
  MAX_SCORE,
  openTiles,
  QUESTIONS,
  themeName,
  TILES,
  type Answered,
  type Game,
  type OpenQuestion,
  type Round,
} from "@/lib/arcade";
import {
  answerRound,
  challenge,
  rivals,
  roundPage,
  startRound,
  takeHint,
  type RoundPage,
} from "@/lib/arcade.functions";
import { cn } from "@/lib/utils";
import { duelResult, useOpenRound } from "./Arcade";
import { Avatar } from "./bits";
import { useCover } from "./useCover";

const RIGHT = "border-emerald-500 bg-emerald-500/15";
const WRONG = "border-destructive bg-destructive/15";

/**
 * The poster under 24 squares; `open` null shows it whole. It never falls back to the generated
 * art, which would make the question impossible: a failed image can be loaded again.
 */
function CoveredPoster({ id, open }: { id: string; open: number | null }) {
  const url = useCover(id);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const tiles = open === null ? null : openTiles(id, open);
  if (open === null && (!url || state === "failed")) return null;
  return (
    <div className="relative mx-auto grid aspect-[2/3] w-52 place-items-center overflow-hidden rounded-lg border border-border bg-muted text-center text-sm sm:w-60">
      {state === "loading" && <p className="text-muted-foreground">Carregando o pôster…</p>}
      {state === "failed" && (
        <div className="p-4">
          <p>O pôster não carregou.</p>
          <button
            type="button"
            onClick={() => {
              setState("loading");
              setAttempt(attempt + 1);
            }}
            className="mt-3 rounded-lg border border-border px-3 py-1.5 font-semibold hover:border-primary"
          >
            Tentar de novo
          </button>
        </div>
      )}
      {url && state !== "failed" && (
        <img
          key={attempt}
          // A cached image can be ready before onLoad has a listener.
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0) setState("ready");
          }}
          src={url}
          alt={open === null ? "O pôster inteiro" : "Pôster quase todo coberto"}
          referrerPolicy="no-referrer"
          onLoad={() => setState("ready")}
          onError={() => setState("failed")}
          className={cn(
            "absolute inset-0 h-full w-full object-cover",
            state === "loading" && "opacity-0",
          )}
        />
      )}
      {state === "ready" && (
        <div aria-hidden className="absolute inset-0 grid grid-cols-4 grid-rows-6">
          {Array.from({ length: TILES }, (_, i) => (
            <span
              key={i}
              className={cn(
                "-m-px border border-background/60 bg-muted transition-opacity duration-500 motion-reduce:transition-none",
                (!tiles || tiles.has(i)) && "opacity-0",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Options({
  options,
  picked,
  right,
  disabled,
  onPick,
}: {
  options: string[];
  picked: number | null;
  /** Known only after answering. */
  right: number | null;
  disabled: boolean;
  onPick: (i: number) => void;
}) {
  return (
    <ul className="mt-5 grid gap-2 sm:grid-cols-2">
      {options.map((o, i) => (
        <li key={o}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(i)}
            className={cn(
              "flex min-h-12 w-full items-center justify-between gap-2 rounded-lg border-2 border-border px-4 py-2.5 text-left font-semibold",
              right === null && "enabled:hover:border-primary",
              right === null && picked === i && "border-primary",
              right === i && RIGHT,
              right !== null && picked === i && right !== i && WRONG,
              right !== null && picked !== i && right !== i && "opacity-50",
            )}
          >
            {o}
            {right === i && <Check className="h-5 w-5 shrink-0" aria-label="Resposta certa" />}
            {right !== null && picked === i && right !== i && (
              <X className="h-5 w-5 shrink-0" aria-label="Sua resposta" />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Sorter({
  options,
  disabled,
  onDone,
}: {
  options: string[];
  disabled: boolean;
  onDone: (order: number[]) => void;
}) {
  const [order, setOrder] = useState(() => options.map((_, i) => i));
  const swap = (a: number, b: number) =>
    setOrder(order.map((v, i) => (i === a ? order[b]! : i === b ? order[a]! : v)));
  const arrow =
    "grid h-10 w-10 shrink-0 place-items-center rounded-md border border-border enabled:hover:border-primary disabled:opacity-30";
  return (
    <>
      <ol className="mt-4 space-y-2">
        {order.map((o, i) => (
          <li
            key={o}
            className="flex items-center gap-2 rounded-lg border-2 border-border py-1.5 pl-4 pr-2"
          >
            <span className="w-5 text-muted-foreground">{i + 1}</span>
            <span className="min-w-0 flex-1 font-semibold leading-tight">{options[o]}</span>
            <button
              type="button"
              aria-label={`Subir ${options[o]}`}
              disabled={disabled || i === 0}
              onClick={() => swap(i, i - 1)}
              className={arrow}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Descer ${options[o]}`}
              disabled={disabled || i === order.length - 1}
              onClick={() => swap(i, i + 1)}
              className={arrow}
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onDone(order)}
        className="mt-4 rounded-lg bg-brand px-6 py-2.5 font-bold text-primary-foreground disabled:opacity-60"
      >
        Confirmar ordem
      </button>
    </>
  );
}

function RightOrder({ a }: { a: Answered }) {
  return (
    <ol className="mt-4 space-y-2">
      {a.answer.map((o, i) => (
        <li
          key={o}
          className={cn(
            "flex items-center gap-3 rounded-lg border-2 px-4 py-2.5",
            a.pick[i] === o ? RIGHT : WRONG,
          )}
        >
          <span className="w-12 font-bold">{a.years?.[o]}</span>
          <span className="min-w-0 flex-1 font-semibold leading-tight">{a.options[o]}</span>
          {a.pick[i] === o ? (
            <Check className="h-5 w-5 shrink-0" aria-label="No lugar certo" />
          ) : (
            <X className="h-5 w-5 shrink-0" aria-label="Fora do lugar" />
          )}
        </li>
      ))}
    </ol>
  );
}

const Clues = ({ list }: { list: string[] }) => (
  <ol className="mt-3 space-y-2">
    {list.map((c, i) => (
      <li key={i} className="flex gap-3 text-lg leading-snug">
        <span className="text-muted-foreground">{i + 1}.</span> {c}
      </li>
    ))}
  </ol>
);

function OpenView({
  game,
  q,
  busy,
  picked,
  onPick,
  onHint,
}: {
  game: Game;
  q: OpenQuestion;
  busy: boolean;
  picked: number[] | null;
  onPick: (pick: number[]) => void;
  onHint: () => void;
}) {
  return (
    <>
      <h2 className="text-xl font-bold leading-snug sm:text-2xl">
        {game === "quiz" || game === "duelo" ? q.text : gameOf(game).ask}
      </h2>
      {q.cover && (
        <div className="mt-4">
          <CoveredPoster id={q.cover} open={q.hintsUsed} />
        </div>
      )}
      {game === "sinopse" && <p className="mt-3 text-lg leading-relaxed">{q.text}</p>}
      {game === "personagem" && <Clues list={q.clues} />}
      {game === "sinopse" && q.clues.length > 0 && (
        <ul className="mt-3 space-y-1 text-muted-foreground">
          {q.clues.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      {game === "tempo" ? (
        <Sorter options={q.options} disabled={busy} onDone={onPick} />
      ) : (
        <Options
          options={q.options}
          picked={picked?.[0] ?? null}
          right={null}
          disabled={busy}
          onPick={(i) => onPick([i])}
        />
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span>Vale {q.worth} pontos</span>
        {q.hintsLeft > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={onHint}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-semibold text-foreground hover:border-primary disabled:opacity-60"
          >
            <Lightbulb className="h-4 w-4" />
            {game === "poster" ? "Mostrar mais" : "Mais uma pista"} (−{HINT_COST})
          </button>
        )}
      </div>
    </>
  );
}

function AnsweredView({ game, a }: { game: Game; a: Answered }) {
  const right = a.points > 0;
  return (
    <>
      <p role="status" className="text-xl font-bold sm:text-2xl">
        {game === "tempo"
          ? a.pick.every((p, i) => p === a.answer[i])
            ? "Ordem perfeita!"
            : `${a.pick.filter((p, i) => p === a.answer[i]).length} de ${a.answer.length} no lugar certo`
          : right
            ? "Acertou!"
            : "Não foi desta vez"}{" "}
        <span className="font-normal text-muted-foreground">+{a.points} pontos</span>
      </p>
      {(game === "quiz" || game === "duelo") && <p className="mt-2 text-lg">{a.text}</p>}
      {a.title && (
        <div className="mt-4">
          <CoveredPoster key={a.title} id={a.title} open={null} />
        </div>
      )}
      {game === "tempo" ? (
        <RightOrder a={a} />
      ) : (
        <Options
          options={a.options}
          picked={a.pick[0]!}
          right={a.answer[0]!}
          disabled
          onPick={() => undefined}
        />
      )}
      {a.title && (
        <Link
          to="/titulo/$id"
          params={{ id: a.title }}
          target="_blank"
          className="mt-4 inline-block text-sm font-semibold underline underline-offset-4"
        >
          Abrir a página do título em outra aba
        </Link>
      )}
    </>
  );
}

function ChallengeDialog({
  roundId,
  open,
  onOpenChange,
}: {
  roundId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["arcade-rivals"],
    queryFn: () => rivals(),
    enabled: open,
  });
  const send = useMutation({
    mutationFn: (friendId: string) => challenge({ data: { roundId, friendId } }),
    onSuccess: () => {
      toast.success("Desafio enviado");
      onOpenChange(false);
      void qc.invalidateQueries({ queryKey: ["arcade"] });
      return qc.invalidateQueries({ queryKey: ["arcade-round", roundId] });
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Quem você quer desafiar?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          A pessoa responde às mesmas perguntas e só vê a sua pontuação no fim. Dá para desafiar
          quem segue você.
        </p>
        {isLoading && <p className="text-sm">Carregando…</p>}
        {isError && <p className="text-sm">A lista não carregou. Feche e abra de novo.</p>}
        {data?.length === 0 && <p className="text-sm font-semibold">Ninguém segue você ainda.</p>}
        <ul className="max-h-80 divide-y divide-border overflow-y-auto">
          {data?.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2.5">
              <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={36} />
              <span className="min-w-0 flex-1 text-sm">
                <b className="block truncate">{p.display_name}</b>
                <span className="block truncate text-muted-foreground">@{p.username}</span>
              </span>
              <button
                onClick={() => send.mutate(p.id)}
                disabled={send.isPending}
                aria-label={`Desafiar ${p.display_name}`}
                className="rounded-lg bg-brand px-4 py-1.5 text-sm font-bold text-primary-foreground disabled:opacity-60"
              >
                Desafiar
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function Finished({ round, duels }: RoundPage) {
  const [picking, setPicking] = useState(false);
  const again = useOpenRound(() => startRound({ data: { game: round.game, theme: round.theme } }));
  const n = round.answered.length;
  const hits = round.answered.filter((a) => a.points > 0).length;
  return (
    <>
      <p className="text-muted-foreground">Fim da rodada</p>
      <p className="mt-1 font-display text-5xl font-extrabold">
        {round.score}
        <span className="text-xl font-semibold text-muted-foreground"> de {MAX_SCORE}</span>
      </p>
      <p className="mt-2">
        {round.game === "tempo"
          ? round.score === MAX_SCORE
            ? "Você acertou todas as posições."
            : `Você colocou ${round.score / (MAX_SCORE / (n * 5))} de ${n * 5} títulos no lugar certo.`
          : `Você acertou ${hits} de ${n}.`}
      </p>
      {duels.length > 0 && (
        <ul className="mt-5 divide-y divide-border rounded-lg bg-muted px-4">
          {duels.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-3 text-sm">
              <Avatar
                name={d.rival.display_name}
                hue={d.rival.avatar_hue}
                src={d.rival.avatar_url}
                size={32}
              />
              <span className="min-w-0 flex-1 truncate">
                <b>{d.rival.display_name}</b>
              </span>
              <span className="text-right">
                {d.state === "fim" ? (
                  <>
                    <b>
                      {d.mine} × {d.theirs}
                    </b>{" "}
                    · {duelResult(d)}
                  </>
                ) : d.state === "recusado" ? (
                  "Recusou o desafio"
                ) : (
                  "Ainda não jogou"
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          onClick={() => setPicking(true)}
          className="rounded-lg bg-brand px-5 py-2.5 font-bold text-primary-foreground"
        >
          Desafiar um amigo
        </button>
        <button
          onClick={() => again.mutate()}
          disabled={again.isPending}
          className="rounded-lg border border-border px-5 py-2.5 font-semibold disabled:opacity-60"
        >
          {again.isPending ? "Abrindo…" : "Jogar de novo"}
        </button>
        <Link to="/arcade" className="rounded-lg border border-border px-5 py-2.5 font-semibold">
          Outros jogos
        </Link>
      </div>
      <h2 className="mt-8 font-bold">Suas respostas</h2>
      <ol className="mt-2 divide-y divide-border">
        {round.answered.map((a, i) => (
          <li key={i} className="flex items-start gap-3 py-3 text-sm">
            <span className="text-muted-foreground">{i + 1}</span>
            <span className="min-w-0 flex-1">
              {(round.game === "quiz" || round.game === "duelo") && (
                <span className="block text-muted-foreground">{a.text}</span>
              )}
              <b>
                {round.game === "tempo"
                  ? a.answer.map((o) => `${a.options[o]} (${a.years?.[o]})`).join(", ")
                  : a.options[a.answer[0]!]}
              </b>
            </span>
            <span className={cn("font-semibold", a.points === 0 && "text-muted-foreground")}>
              +{a.points}
            </span>
          </li>
        ))}
      </ol>
      <ChallengeDialog roundId={round.id} open={picking} onOpenChange={setPicking} />
    </>
  );
}

export function ArcadeRound({ id }: { id: string }) {
  const qc = useQueryClient();
  const key = ["arcade-round", id];
  const { data, isLoading, error } = useQuery({
    queryKey: key,
    queryFn: () => roundPage({ data: { id } }),
  });
  /** Which answered question is still on screen; null shows the next one, or the end. */
  const [showing, setShowing] = useState<number | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const keep = (round: Round) =>
    qc.setQueryData<RoundPage>(key, (old) => ({ round, duels: old?.duels ?? [] }));
  const answer = useMutation({
    mutationFn: (v: { step: number; pick: number[] }) => answerRound({ data: { id, ...v } }),
    onSuccess: (round, v) => {
      keep(round);
      setShowing(v.step);
      if (round.finished) {
        // The end of a duel brings the other score, the records and the ranking.
        void qc.invalidateQueries({ queryKey: key });
        void qc.invalidateQueries({ queryKey: ["arcade"] });
        void qc.invalidateQueries({ queryKey: ["arcade-waiting"] });
      }
    },
    onError: (e) => toast.error(e.message),
  });
  const hint = useMutation({
    mutationFn: (step: number) => takeHint({ data: { id, step } }),
    onSuccess: keep,
    onError: (e) => toast.error(e.message),
  });
  useEffect(() => {
    if (showing !== null) next.current?.focus({ preventScroll: true });
  }, [showing]);

  if (isLoading) return <p className="text-sm text-muted-foreground">Abrindo a rodada…</p>;
  if (!data)
    return (
      <div className="py-16 text-center">
        <p className="text-muted-foreground">{error?.message ?? "A rodada não carregou."}</p>
        <Link to="/arcade" className="mt-3 inline-block font-semibold underline">
          Voltar ao Arcade
        </Link>
      </div>
    );
  const { round } = data;
  const seen = showing === null ? undefined : round.answered[showing];
  const busy = answer.isPending || hint.isPending;
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="text-sm font-bold">
          <Link to="/arcade" className="hover:underline">
            Arcade
          </Link>{" "}
          / {gameOf(round.game).name}
        </h1>
        <p className="text-sm text-muted-foreground">
          {round.game === "duelo" ? "Fandom" : "Categoria"}: {themeName(round.game, round.theme)}
        </p>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <ol className="flex flex-1 gap-1.5" aria-label="Andamento da rodada">
          {Array.from({ length: QUESTIONS }, (_, i) => {
            const a = round.answered[i];
            return (
              <li
                key={i}
                aria-label={`Pergunta ${i + 1}: ${a ? `${a.points} pontos` : "sem resposta"}`}
                className={cn(
                  "h-2 flex-1 rounded-full",
                  !a ? "bg-muted" : a.points > 0 ? "bg-emerald-500" : "bg-destructive",
                )}
              />
            );
          })}
        </ol>
        <span className="text-sm font-bold">{round.score} pontos</span>
      </div>
      <section className="mt-4 rounded-xl border border-border bg-card p-5 sm:p-7">
        {seen ? (
          <>
            <AnsweredView game={round.game} a={seen} />
            <button
              ref={next}
              onClick={() => setShowing(null)}
              className="mt-6 block w-full rounded-lg bg-brand px-6 py-3 font-bold text-primary-foreground"
            >
              {round.finished ? "Ver resultado" : "Próxima"}
            </button>
          </>
        ) : round.question ? (
          <OpenView
            key={round.step}
            game={round.game}
            q={round.question}
            busy={busy}
            picked={answer.isPending ? answer.variables.pick : null}
            onPick={(pick) => answer.mutate({ step: round.step, pick })}
            onHint={() => hint.mutate(round.step)}
          />
        ) : (
          <Finished {...data} />
        )}
      </section>
    </div>
  );
}
