import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  because,
  DEFAULT_CLERK,
  EXTRAS,
  HAIR_COLORS,
  HAIRS,
  LINES,
  pickTip,
  questionsFor,
  recommend,
  SKINS,
  TONES,
  type Answers,
  type ClerkProfile,
  type Extra,
  type Hair,
  type Tip,
  type Tone,
} from "@/lib/clerk";
import { myClerk, saveClerk } from "@/lib/clerk.functions";
import { kindLabel, libraryQuery, meQuery, type Kind, type Title } from "@/lib/db";
import { cn } from "@/lib/utils";
import { CoverArt, CoverImage } from "./bits";
import { ClerkFace } from "./ClerkFace";
import type { useClerk } from "./Locadora";

const KEY = ["clerk"];
export function useMyClerk() {
  const { data } = useQuery({ queryKey: KEY, queryFn: () => myClerk(), staleTime: Infinity });
  return data ?? { supported: false, clerk: DEFAULT_CLERK };
}
function useSaveClerk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (clerk: ClerkProfile) => saveClerk({ data: clerk }),
    onSuccess: (_r, clerk) => qc.setQueryData(KEY, { supported: true, clerk }),
    onError: (e) => toast.error(e.message),
  });
}

const chip = (on: boolean) =>
  cn(
    "shrink-0 rounded-md px-3 py-1.5 text-sm",
    on
      ? "bg-brand font-semibold text-primary-foreground"
      : "border border-border hover:border-primary",
  );
const LINK = "text-left text-sm font-semibold underline underline-offset-4";

/** The counter: talk to the clerk, answer some questions or name a genre, and get a tip. */
export function ClerkTip({ clerk, pool }: { clerk: ReturnType<typeof useClerk>; pool: Title[] }) {
  if (!clerk.open || !clerk.canAsk) return null;
  return <Counter clerk={clerk} pool={pool} />;
}

function Counter({ clerk, pool }: { clerk: ReturnType<typeof useClerk>; pool: Title[] }) {
  const { supported, clerk: who } = useMyClerk();
  const save = useSaveClerk();
  const { data: me } = useQuery(meQuery);
  const { data: lib } = useQuery({ ...libraryQuery(me?.id ?? ""), enabled: !!me });
  const [mode, setMode] = useState<"start" | "genre" | "quiz" | "result">("start");
  const [editing, setEditing] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [picked, setPicked] = useState<string[] | null>(null);
  const [shown, setShown] = useState<Tip[]>([]);
  const [more, setMore] = useState(false);
  const questions = useMemo(() => questionsFor(pool), [pool]);
  const question = questions[Math.min(step, questions.length - 1)]!;
  const lines = LINES[who.tone];
  const tip = shown.at(-1);

  function find(a: Answers, before: Tip[]) {
    const tips = recommend(pool, a, lib ?? []);
    const seen = before.map((t) => t.title.id);
    const next = pickTip(tips, seen);
    setShown(next ? [...before, next] : before);
    setMore(tips.length > seen.length + 1);
    setMode("result");
  }
  function answer(value: string | string[] | undefined) {
    const next = { ...answers, [question.id]: value } as Answers;
    setAnswers(next);
    if (question.many && Array.isArray(value) && supported) {
      // Keep the ones that belong to shelves not in view.
      const here = question.options.map((o) => o.value);
      const services = [...who.services.filter((s) => !here.includes(s)), ...value];
      if (services.join() !== who.services.join()) save.mutate({ ...who, services });
    }
    if (step + 1 < questions.length) setStep(step + 1);
    else find(next, []);
  }
  function startQuiz() {
    setStep(0);
    setShown([]);
    setMode("quiz");
  }

  const speech =
    mode === "quiz"
      ? question.ask
      : mode === "genre"
        ? "Que gênero você quer ver na dica?"
        : mode === "result"
          ? !tip
            ? lines.none
            : shown.length > 1
              ? lines.again
              : lines.tip
          : lines.hello;
  const chosenServices = picked ?? who.services;

  return (
    <section
      aria-label="Balconista"
      className="mt-4 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="w-16 shrink-0 text-center">
          <ClerkFace c={who} size={64} />
          <p className="mt-1 break-words text-xs font-semibold leading-tight">
            {who.name || "Balconista"}
          </p>
        </div>
        <div
          className="min-w-0 flex-1 rounded-xl rounded-tl-none bg-muted px-4 py-3"
          aria-live="polite"
        >
          <h2 className="font-semibold leading-snug">{speech}</h2>
          {mode === "result" && tip && (
            <p className="mt-1 text-sm text-muted-foreground">{because(tip.reasons)}</p>
          )}
        </div>
        <button
          onClick={clerk.dismiss}
          aria-label="Fechar dica"
          className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4">
        {mode === "start" && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              onClick={startQuiz}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Responder {questions.length} perguntas
            </button>
            <button onClick={() => setMode("genre")} className={LINK}>
              Dica rápida por gênero
            </button>
            {supported && (
              <button onClick={() => setEditing(true)} className={LINK}>
                {who.name ? `Mudar ${who.name}` : "Dar nome e rosto"}
              </button>
            )}
          </div>
        )}

        {mode === "genre" && (
          <>
            <div className="no-scrollbar flex gap-2 overflow-x-auto sm:flex-wrap">
              {[null, ...clerk.genres].map((g) => (
                <button
                  key={g ?? "todos"}
                  onClick={() => clerk.ask(g)}
                  aria-pressed={clerk.chosen === g}
                  className={chip(clerk.chosen === g)}
                >
                  {g ?? "Todos"}
                </button>
              ))}
            </div>
            {clerk.tip && (
              <TipCard
                t={clerk.tip}
                label={`${who.name || "O balconista"} indica${clerk.chosen ? ` em ${clerk.chosen}` : ""}`}
              >
                {clerk.hasMore && (
                  <button onClick={() => clerk.ask(clerk.chosen ?? null)} className={LINK}>
                    Pedir outra dica
                  </button>
                )}
              </TipCard>
            )}
            <button onClick={() => setMode("start")} className={cn(LINK, "mt-4")}>
              Voltar
            </button>
          </>
        )}

        {mode === "quiz" && (
          <>
            <div className="flex flex-wrap gap-2">
              {question.options.map((o) => {
                const value = answers[question.id];
                const on = question.many ? chosenServices.includes(o.value) : value === o.value;
                return (
                  <button
                    key={o.value}
                    aria-pressed={on}
                    onClick={() =>
                      question.many
                        ? setPicked(
                            on
                              ? chosenServices.filter((s) => s !== o.value)
                              : [...chosenServices, o.value],
                          )
                        : answer(o.value)
                    }
                    className={cn(chip(on), "py-2")}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              {question.many && (
                <button
                  onClick={() =>
                    answer(
                      question.options
                        .map((o) => o.value)
                        .filter((v) => chosenServices.includes(v)),
                    )
                  }
                  className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  Continuar
                </button>
              )}
              <button onClick={() => answer(undefined)} className={LINK}>
                Tanto faz
              </button>
              <button
                onClick={() => (step === 0 ? setMode("start") : setStep(step - 1))}
                className={LINK}
              >
                Voltar
              </button>
              <span className="ml-auto text-xs text-muted-foreground">
                {Math.min(step + 1, questions.length)} de {questions.length}
              </span>
            </div>
          </>
        )}

        {mode === "result" && (
          <>
            {tip && <TipCard t={tip.title} />}
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {tip && more && (
                <button onClick={() => find(answers, shown)} className={LINK}>
                  Pedir outra dica
                </button>
              )}
              <button onClick={startQuiz} className={LINK}>
                Mudar respostas
              </button>
            </div>
          </>
        )}
      </div>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Seu balconista</DialogTitle>
            <DialogDescription>
              Só você vê. O jeito de falar muda o que essa pessoa diz no balcão.
            </DialogDescription>
          </DialogHeader>
          <ClerkEditor
            start={who}
            saving={save.isPending}
            onSave={(c) =>
              save.mutate(c, {
                onSuccess: () => {
                  setEditing(false);
                  toast.success(c.name ? `${c.name} já está no balcão` : "Balconista salvo");
                },
              })
            }
          />
        </DialogContent>
      </Dialog>
    </section>
  );
}

function TipCard({ t, label, children }: { t: Title; label?: string; children?: ReactNode }) {
  return (
    <div className="mt-4 flex gap-4 border-t border-border pt-4">
      <div className="relative aspect-[2/3] w-20 shrink-0 self-start overflow-hidden rounded-sm sm:w-24">
        <CoverArt id={t.id} kind={t.kind as Kind} hue={t.hue} />
        <CoverImage id={t.id} alt="" />
      </div>
      <div className="min-w-0 flex-1">
        {label && <p className="text-sm text-muted-foreground">{label}</p>}
        <p className="font-display text-lg font-bold leading-tight">{t.name}</p>
        <p className="text-xs text-muted-foreground">
          {[kindLabel[t.kind as Kind], ...t.genres.slice(0, 3)].join(" · ")}
        </p>
        <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{t.synopsis}</p>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          <Link to="/titulo/$id" params={{ id: t.id }} className={LINK}>
            Ver a caixinha
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}

function Swatches({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: string[];
  value: number;
  onChange: (i: number) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {colors.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${i + 1}`}
            aria-pressed={value === i}
            onClick={() => onChange(i)}
            style={{ background: c }}
            className={cn(
              "h-9 w-9 rounded-full border border-border",
              value === i && "ring-2 ring-primary ring-offset-2 ring-offset-background",
            )}
          />
        ))}
      </div>
    </fieldset>
  );
}

function Chips<T extends string>({
  label,
  options,
  selected,
  onPick,
}: {
  label: string;
  options: Record<T, string>;
  selected: (k: T) => boolean;
  onPick: (k: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {(Object.keys(options) as T[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={selected(k)}
            onClick={() => onPick(k)}
            className={chip(selected(k))}
          >
            {options[k]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ClerkEditor({
  start,
  saving,
  onSave,
}: {
  start: ClerkProfile;
  saving: boolean;
  onSave: (c: ClerkProfile) => void;
}) {
  const [c, setC] = useState(start);
  const set = (patch: Partial<ClerkProfile>) => setC({ ...c, ...patch });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...c, name: c.name.trim() });
      }}
      className="min-w-0 space-y-5"
    >
      <div className="flex items-center gap-4">
        <ClerkFace c={c} size={96} />
        <label className="min-w-0 flex-1 text-sm font-semibold">
          Nome
          <input
            value={c.name}
            maxLength={24}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="Como vai se chamar?"
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 font-normal"
          />
        </label>
      </div>
      <Chips<Tone>
        label="Jeito de falar"
        options={TONES}
        selected={(k) => c.tone === k}
        onPick={(tone) => set({ tone })}
      />
      <p className="!mt-2 text-sm text-muted-foreground">“{LINES[c.tone].hello}”</p>
      <Swatches
        label="Tom de pele"
        colors={SKINS}
        value={c.skin}
        onChange={(skin) => set({ skin })}
      />
      <Chips<Hair>
        label="Cabelo"
        options={HAIRS}
        selected={(k) => c.hair === k}
        onPick={(hair) => set({ hair })}
      />
      <Swatches
        label="Cor do cabelo"
        colors={HAIR_COLORS}
        value={c.hairColor}
        onChange={(hairColor) => set({ hairColor })}
      />
      <Chips<Extra>
        label="Acessórios"
        options={EXTRAS}
        selected={(k) => c.extras.includes(k)}
        onPick={(k) =>
          set({ extras: c.extras.includes(k) ? c.extras.filter((x) => x !== k) : [...c.extras, k] })
        }
      />
      <button
        disabled={saving}
        className="w-full rounded-lg bg-brand py-2.5 font-semibold text-primary-foreground disabled:opacity-60"
      >
        {saving ? "Salvando…" : "Salvar"}
      </button>
    </form>
  );
}
