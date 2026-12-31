import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpDown,
  Bell,
  BellRing,
  BookOpen,
  Globe,
  Heart,
  ImagePlus,
  Loader2,
  Lock,
  MessageCircle,
  Pencil,
  Plus,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { titlesQuery, type Kind } from "@/lib/db";
import {
  chapterName,
  chaptersLabel,
  datesProblem,
  dayLabel,
  DIARY_STATUS,
  DIARY_STATUS_IDS,
  EMPTY_DIARY,
  factsOf,
  filledFacts,
  MAX_CHAPTERS,
  MAX_IMAGES,
  type Chapter,
  type Diary,
  type DiaryCard as Card,
  type DiaryStatus,
  type DiaryTitle,
  type DiaryValues,
  type Shot,
} from "@/lib/diaries";
import {
  createDiary,
  deleteChapter,
  deleteDiary,
  followDiary,
  listDiaries,
  saveChapter,
  updateDiary,
  uploadShot,
} from "@/lib/diaries.functions";
import { resizeImage } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { Avatar, CoverArt, CoverImage } from "./bits";
import { Action, Cover } from "./Club";
import { ReportButton } from "./Safety";
import { TitleAdder } from "./TitleAdder";

const FIELD =
  "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:border-primary";

/** Runs a change and refreshes everything that shows diaries. */
function useDiaryAction<T, R>(fn: (v: T) => Promise<R>, done?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (done) toast.success(done);
      void qc.invalidateQueries({ queryKey: ["feed"] });
      return Promise.all([
        qc.invalidateQueries({ queryKey: ["diary"] }),
        qc.invalidateQueries({ queryKey: ["diaries"] }),
      ]);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

function StatusChip({ status }: { status: DiaryStatus }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold",
        status === "andamento"
          ? "bg-emerald-500/15 text-emerald-700 [html:not(.light)_&]:text-emerald-400"
          : status === "concluido"
            ? "bg-primary/15 text-primary"
            : "bg-muted text-muted-foreground",
      )}
    >
      {DIARY_STATUS[status]}
    </span>
  );
}

export function DiaryCard({ d, showOwner = false }: { d: Card; showOwner?: boolean }) {
  return (
    <Link
      to="/diarios/$id"
      params={{ id: d.id }}
      className="flex gap-3 rounded-xl border border-border bg-card p-3 transition hover:border-primary"
    >
      <span className="relative block aspect-[2/3] w-16 shrink-0 self-start overflow-hidden rounded-lg">
        <CoverArt id={d.title.id} kind={d.title.kind as Kind} hue={d.title.hue} />
        <CoverImage id={d.title.id} alt="" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words font-bold leading-tight">{d.name}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-2">
          <StatusChip status={d.status} />
          {d.fresh > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
              {d.fresh === 1 ? "1 novo" : `${d.fresh} novos`}
            </span>
          )}
        </span>
        <span className="mt-1.5 block truncate text-xs text-muted-foreground">
          {d.title.name}
          {d.subtitle && ` · ${d.subtitle}`}
        </span>
        <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
          {chaptersLabel(d.chapters)}
          {showOwner ? (
            <> · por {d.owner.display_name}</>
          ) : d.is_public ? (
            <>
              {" "}
              · <Globe className="h-3 w-3" /> Público
            </>
          ) : (
            <>
              {" "}
              · <Lock className="h-3 w-3" /> Privado
            </>
          )}
        </span>
      </span>
    </Link>
  );
}

export function DiaryGrid({ list, showOwner }: { list: Card[]; showOwner?: boolean }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {list.map((d) => (
        <li key={d.id} className="min-w-0">
          <DiaryCard d={d} showOwner={showOwner ?? false} />
        </li>
      ))}
    </ul>
  );
}

/** Everything about the experience as a whole. New diaries start private: sharing is a choice. */
export function DiaryForm({
  kind,
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  kind: string;
  initial: DiaryValues;
  submitLabel: string;
  pending: boolean;
  onSubmit: (v: DiaryValues) => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState(initial);
  const set = (patch: Partial<DiaryValues>) => setV((old) => ({ ...old, ...patch }));
  const problem = datesProblem(v);
  const game = kind === "jogo";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.name.trim() && !problem) onSubmit(v);
      }}
      className="space-y-4 rounded-xl border border-border bg-card p-4 text-sm"
    >
      <label className="block">
        <span className="mb-1.5 block font-semibold">Nome do diário</span>
        <input
          autoFocus
          value={v.name}
          onChange={(e) => set({ name: e.target.value })}
          maxLength={100}
          placeholder={game ? "Ex.: Minha carreira — Deportivo Alavés" : "Ex.: Minha maratona"}
          className={FIELD}
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block font-semibold">
          {game ? "Modo ou campanha" : "Do que se trata"}
        </span>
        <input
          value={v.subtitle}
          onChange={(e) => set({ subtitle: e.target.value })}
          maxLength={100}
          placeholder={game ? "Ex.: Modo carreira feminino" : "Ex.: Revendo tudo com a família"}
          className={FIELD}
        />
      </label>
      <fieldset>
        <legend className="mb-1.5 font-semibold">Situação</legend>
        <div className="flex flex-wrap gap-2">
          {DIARY_STATUS_IDS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={v.status === s}
              onClick={() => set({ status: s })}
              className={cn(
                "rounded-full border px-3 py-1",
                v.status === s
                  ? "border-transparent bg-brand font-semibold text-primary-foreground"
                  : "border-border text-muted-foreground",
              )}
            >
              {DIARY_STATUS[s]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        {factsOf(kind).map(([key, label]) => {
          const text = key === "difficulty" || key === "favorite_character";
          const date = key === "started_on" || key === "finished_on";
          return (
            <label key={key} className="block min-w-0">
              <span className="mb-1.5 block font-semibold">{label}</span>
              <input
                type={text ? "text" : date ? "date" : "number"}
                value={v[key] ?? ""}
                onChange={(e) => {
                  const x = e.target.value;
                  set({ [key]: text ? x : x === "" ? null : date ? x : Number(x) });
                }}
                {...(text ? { maxLength: key === "difficulty" ? 60 : 80 } : {})}
                {...(text || date
                  ? {}
                  : {
                      min: 0,
                      max: { hours: 99999, percent: 100, runs: 999 }[
                        key as "hours" | "percent" | "runs"
                      ],
                      step: key === "hours" ? 0.5 : 1,
                      inputMode: key === "hours" ? "decimal" : "numeric",
                    })}
                className={cn(FIELD, "min-w-0")}
              />
            </label>
          );
        })}
      </div>
      {problem && <p className="text-destructive">{problem}</p>}
      <label className="block">
        <span className="mb-1.5 block font-semibold">Anotações pessoais</span>
        <textarea
          value={v.notes}
          onChange={(e) => set({ notes: e.target.value })}
          maxLength={5000}
          rows={3}
          className={FIELD}
        />
        <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <Lock className="h-3 w-3 shrink-0" /> Só você vê, mesmo em um diário público.
        </span>
      </label>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Quem pode ver">
        {(
          [
            [false, "Privado", "Só você vê", Lock],
            [true, "Público", "Outras pessoas podem acompanhar", Globe],
          ] as const
        ).map(([on, label, hint, Icon]) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={v.is_public === on}
            onClick={() => set({ is_public: on })}
            className={cn(
              "rounded-lg border p-2.5 text-left",
              v.is_public === on ? "border-primary bg-accent" : "border-border",
            )}
          >
            <span className="flex items-center gap-1.5 font-semibold">
              <Icon className="h-3.5 w-3.5" /> {label}
            </span>
            <span className="text-xs text-muted-foreground">{hint}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Action type="submit" disabled={!v.name.trim() || !!problem || pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : submitLabel}
        </Action>
        <Action plain onClick={onCancel}>
          Cancelar
        </Action>
      </div>
    </form>
  );
}

/** Starts a diary, about a given title or one chosen here, and opens it. */
export function NewDiary({ title, onCancel }: { title?: DiaryTitle; onCancel: () => void }) {
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string | null>(null);
  const { data: titles } = useQuery({ ...titlesQuery, enabled: !title });
  const t = title ?? titles?.find((x) => x.id === picked);
  const create = useDiaryAction(
    (values: DiaryValues) => createDiary({ data: { titleId: t!.id, values } }),
    "Diário criado",
  );
  if (!t)
    return (
      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        <p className="text-sm font-semibold">Sobre qual jogo, série ou filme?</p>
        <TitleAdder inList={[]} busy={false} label="Título do diário" onAdd={setPicked} />
        {picked && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Abrindo…
          </p>
        )}
        <Action plain onClick={onCancel}>
          Cancelar
        </Action>
      </div>
    );
  return (
    <div className="space-y-3">
      {!title && (
        <div className="flex items-center gap-3 text-sm">
          <Cover t={t} className="w-10" />
          <b className="min-w-0 flex-1 truncate">{t.name}</b>
          <button
            type="button"
            onClick={() => setPicked(null)}
            className="text-muted-foreground hover:text-foreground"
          >
            Trocar
          </button>
        </div>
      )}
      <DiaryForm
        key={t.id}
        kind={t.kind}
        initial={EMPTY_DIARY}
        submitLabel="Criar diário"
        pending={create.isPending}
        onCancel={onCancel}
        onSubmit={(v) =>
          create.mutate(v, {
            onSuccess: ({ id }) => navigate({ to: "/diarios/$id", params: { id } }),
          })
        }
      />
    </div>
  );
}

/** Text and captures of one chapter. Pictures go up as they are chosen. */
function ChapterForm({
  diaryId,
  chapter,
  number,
  onDone,
}: {
  diaryId: string;
  chapter?: Chapter;
  number: number;
  onDone: () => void;
}) {
  const [name, setName] = useState(chapter?.name ?? "");
  const [body, setBody] = useState(chapter?.body ?? "");
  const [day, setDay] = useState(chapter?.happened_on ?? "");
  const [shots, setShots] = useState<Shot[]>(chapter?.images ?? []);
  const [sending, setSending] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const save = useDiaryAction(
    () =>
      saveChapter({
        data: {
          diaryId,
          id: chapter?.id ?? null,
          name,
          body,
          happened_on: day || null,
          images: shots.map((s) => s.path),
        },
      }),
    chapter ? "Capítulo atualizado" : "Capítulo publicado",
  );
  async function pick(files: File[]) {
    const room = MAX_IMAGES - shots.length;
    if (files.length > room) toast(`Cada capítulo guarda até ${MAX_IMAGES} capturas.`);
    const list = files.slice(0, room);
    setSending(list.length);
    for (const f of list) {
      try {
        const dataUrl = await resizeImage(f, 1600, 0.82);
        const shot = await uploadShot({ data: { diaryId, dataUrl } });
        setShots((old) => [...old, shot]);
      } catch (e) {
        toast.error((e as Error).message);
      }
      setSending((n) => n - 1);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && !sending) save.mutate(undefined, { onSuccess: onDone });
      }}
      className="space-y-3 rounded-xl border border-border bg-card p-4 text-sm"
    >
      <label className="block">
        <span className="mb-1.5 block font-semibold">Capítulo {number}</span>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="Título, ex.: O início da carreira"
          className={FIELD}
        />
      </label>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={10000}
        rows={6}
        aria-label="Texto do capítulo"
        placeholder="O que aconteceu? Partidas, decisões, momentos que marcaram…"
        className={FIELD}
      />
      <label className="block max-w-56">
        <span className="mb-1.5 block font-semibold">Quando foi (opcional)</span>
        <input
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          className={cn(FIELD, "min-w-0")}
        />
      </label>
      <div>
        <span className="mb-1.5 block font-semibold">Capturas de tela</span>
        {(shots.length > 0 || sending > 0) && (
          <ul className="mb-2 flex flex-wrap gap-2">
            {shots.map((s, i) => (
              <li key={s.path} className="relative">
                <img src={s.url} alt={`Captura ${i + 1}`} className="h-20 rounded-lg" />
                <button
                  type="button"
                  aria-label={`Tirar captura ${i + 1}`}
                  onClick={() => setShots(shots.filter((x) => x !== s))}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/75 text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
            {sending > 0 && (
              <li className="grid h-20 w-28 place-items-center rounded-lg bg-muted">
                <Loader2 aria-label="Enviando captura" className="h-5 w-5 animate-spin" />
              </li>
            )}
          </ul>
        )}
        <input
          ref={file}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            void pick(files);
          }}
        />
        <Action
          plain
          disabled={sending > 0 || shots.length >= MAX_IMAGES}
          onClick={() => file.current?.click()}
        >
          <span className="flex items-center gap-1.5">
            <ImagePlus className="h-4 w-4" /> Adicionar imagens
          </span>
        </Action>
      </div>
      <div className="flex gap-2">
        <Action type="submit" disabled={!name.trim() || sending > 0 || save.isPending}>
          {save.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : chapter ? (
            "Salvar"
          ) : (
            "Publicar capítulo"
          )}
        </Action>
        <Action plain onClick={onDone}>
          Cancelar
        </Action>
      </div>
    </form>
  );
}

function Shots({ shots, chapter }: { shots: Shot[]; chapter: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!shots.length) return null;
  return (
    <>
      <ul className={cn("mt-3 grid gap-2", shots.length > 1 && "grid-cols-2 sm:grid-cols-3")}>
        {shots.map((s, i) => (
          <li key={s.path}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Ampliar captura ${i + 1}`}
              className={cn(
                "block overflow-hidden rounded-lg border border-border",
                shots.length > 1 ? "aspect-video w-full" : "max-w-md",
              )}
            >
              <img
                src={s.url}
                alt={`Captura ${i + 1} de ${chapter}`}
                loading="lazy"
                className={shots.length > 1 ? "h-full w-full object-cover" : "max-h-80"}
              />
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={open !== null} onOpenChange={() => setOpen(null)}>
        <DialogContent className="max-w-5xl p-2 pt-10">
          <DialogTitle className="sr-only">{chapter}</DialogTitle>
          {open !== null && (
            <img
              src={shots[open]?.url}
              alt={`Captura ${open + 1} de ${chapter}`}
              className="mx-auto max-h-[80vh] rounded-md"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

const LONG = 700;
function ChapterItem({
  c,
  number,
  last,
  diary,
  isMine,
}: {
  c: Chapter;
  number: number;
  last: boolean;
  diary: Diary;
  isMine: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [all, setAll] = useState(false);
  const title = chapterName(number, c.name);
  const remove = useDiaryAction(
    () => deleteChapter({ data: { diaryId: diary.id, id: c.id } }),
    "Capítulo apagado",
  );
  const long = c.body.length > LONG;
  return (
    <li id={`capitulo-${number}`} className="flex scroll-mt-20 gap-3 sm:gap-4">
      <div aria-hidden className="flex w-6 shrink-0 flex-col items-center gap-2">
        <span className="tabular-nums leading-6">{number}</span>
        {!last && <span className="w-px flex-1 bg-border" />}
      </div>
      <div className="min-w-0 flex-1 pb-7">
        {editing ? (
          <ChapterForm
            diaryId={diary.id}
            chapter={c}
            number={number}
            onDone={() => setEditing(false)}
          />
        ) : (
          <>
            <div className="flex items-start gap-2">
              <h3 className="min-w-0 flex-1 break-words font-bold leading-6">{title}</h3>
              {isMine ? (
                <span className="flex shrink-0 gap-3 pt-1 text-muted-foreground">
                  <button
                    type="button"
                    aria-label={`Editar ${title}`}
                    onClick={() => setEditing(true)}
                    className="hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Apagar ${title}`}
                    disabled={remove.isPending}
                    onClick={() =>
                      confirm(`Apagar “${title}” e suas capturas? Não dá para desfazer.`) &&
                      remove.mutate(undefined)
                    }
                    className="hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </span>
              ) : (
                <ReportButton kind="capitulo" id={c.id} className="pt-1" />
              )}
            </div>
            {c.happened_on && (
              <p className="text-xs text-muted-foreground">{dayLabel(c.happened_on)}</p>
            )}
            {c.body && (
              <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">
                {long && !all ? `${c.body.slice(0, LONG).trimEnd()}… ` : c.body}{" "}
                {long && (
                  <button
                    type="button"
                    onClick={() => setAll(!all)}
                    className="text-sm font-semibold text-primary"
                  >
                    {all ? "Mostrar menos" : "Ler mais"}
                  </button>
                )}
              </p>
            )}
            <Shots shots={c.images} chapter={title} />
            {c.activity && (
              <Link
                to="/atividade/$id"
                params={{ id: c.activity.id }}
                className="mt-3 inline-flex items-center gap-4 text-sm text-muted-foreground hover:text-foreground"
              >
                <span className="flex items-center gap-1.5">
                  <Heart className="h-4 w-4" />
                  {c.activity.likes || "Curtir"}
                </span>
                <span className="flex items-center gap-1.5">
                  <MessageCircle className="h-4 w-4" />
                  {c.activity.comments || "Comentar"}
                </span>
              </Link>
            )}
          </>
        )}
      </div>
    </li>
  );
}

/** A diary read like a series: the header, the facts, and the chapters in order. */
export function DiaryView({
  diary,
  meId,
  onDeleted,
}: {
  diary: Diary;
  meId: string;
  onDeleted: () => void;
}) {
  const isMine = diary.user_id === meId;
  const [editing, setEditing] = useState(false);
  const [writing, setWriting] = useState(false);
  const [newestFirst, setNewestFirst] = useState(false);
  const save = useDiaryAction(
    (values: DiaryValues) => updateDiary({ data: { id: diary.id, values } }),
    "Diário atualizado",
  );
  const remove = useDiaryAction(() => deleteDiary({ data: { id: diary.id } }), "Diário apagado");
  const follow = useDiaryAction(
    (on: boolean) => followDiary({ data: { id: diary.id, on } }),
    diary.following ? "Você deixou de acompanhar" : "Você vai ver os capítulos novos em Diários",
  );
  const facts = filledFacts(diary, diary.title.kind);
  const numbered = diary.chapters.map((c, i) => ({ c, number: i + 1 }));
  const shown = newestFirst ? [...numbered].reverse() : numbered;
  const pill =
    "flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-semibold hover:border-primary disabled:opacity-50";

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: diary.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copiado para compartilhar");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error("Não deu para compartilhar.");
    }
  }

  return (
    <article>
      <header className="flex gap-4">
        <Cover t={diary.title} className="w-20 self-start sm:w-24" />
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-xl font-bold leading-tight sm:text-2xl">{diary.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <StatusChip status={diary.status} />
            <span className="flex items-center gap-1">
              {diary.is_public ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              {diary.is_public ? "Público" : "Privado"}
            </span>
          </p>
          {diary.subtitle && <p className="mt-1.5 break-words">{diary.subtitle}</p>}
          <Link
            to="/u/$username"
            params={{ username: diary.owner.username }}
            className="mt-2 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <Avatar
              name={diary.owner.display_name}
              hue={diary.owner.avatar_hue}
              src={diary.owner.avatar_url}
              size={22}
            />
            <span className="min-w-0 truncate">
              {diary.owner.display_name}
              {diary.followers > 0 &&
                ` · ${diary.followers} ${diary.followers === 1 ? "pessoa acompanha" : "pessoas acompanham"}`}
            </span>
          </Link>
        </div>
      </header>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {isMine ? (
          <>
            <button
              type="button"
              aria-expanded={editing}
              onClick={() => setEditing(!editing)}
              className={pill}
            >
              <Pencil className="h-4 w-4" /> Editar diário
            </button>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() =>
                confirm(
                  `Apagar “${diary.name}”, com todos os capítulos e capturas? Não dá para desfazer.`,
                ) && remove.mutate(undefined, { onSuccess: onDeleted })
              }
              className={cn(pill, "hover:border-destructive hover:text-destructive")}
            >
              <Trash2 className="h-4 w-4" /> Apagar
            </button>
          </>
        ) : (
          <button
            type="button"
            aria-pressed={diary.following}
            disabled={follow.isPending}
            onClick={() => follow.mutate(!diary.following)}
            className={cn(
              pill,
              !diary.following && "border-transparent bg-brand text-primary-foreground",
            )}
          >
            {diary.following ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            {diary.following ? "Acompanhando" : "Acompanhar"}
          </button>
        )}
        {diary.is_public && (
          <button type="button" onClick={() => void share()} className={pill}>
            <Share2 className="h-4 w-4" /> Compartilhar
          </button>
        )}
        {!isMine && <ReportButton kind="diario" id={diary.id} className="ml-1" />}
      </div>

      {editing ? (
        <div className="mt-4">
          <DiaryForm
            kind={diary.title.kind}
            initial={{
              name: diary.name,
              subtitle: diary.subtitle,
              status: diary.status,
              is_public: diary.is_public,
              started_on: diary.started_on,
              finished_on: diary.finished_on,
              hours: diary.hours,
              percent: diary.percent,
              runs: diary.runs,
              difficulty: diary.difficulty,
              favorite_character: diary.favorite_character,
              notes: diary.notes,
            }}
            submitLabel="Salvar"
            pending={save.isPending}
            onCancel={() => setEditing(false)}
            onSubmit={(v) => save.mutate(v, { onSuccess: () => setEditing(false) })}
          />
        </div>
      ) : (
        <>
          {facts.length > 0 && (
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-5 text-sm sm:grid-cols-4">
              {facts.map((f) => (
                <div key={f.label} className="min-w-0">
                  <dt className="text-muted-foreground">{f.label}</dt>
                  <dd className="break-words font-semibold">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {isMine && diary.notes && (
            <div className="mt-5 rounded-xl bg-muted p-4 text-sm">
              <h2 className="flex items-center gap-1.5 font-semibold">
                <Lock className="h-3.5 w-3.5" /> Anotações pessoais
              </h2>
              <p className="mt-1 whitespace-pre-wrap break-words">{diary.notes}</p>
            </div>
          )}
        </>
      )}

      <section className="mt-5 border-t border-border pt-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{chaptersLabel(diary.chapters.length)}</h2>
          {diary.chapters.length > 3 && (
            <button
              type="button"
              onClick={() => setNewestFirst(!newestFirst)}
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowUpDown className="h-4 w-4" />
              {newestFirst ? "Do mais novo" : "Do primeiro"}
            </button>
          )}
        </div>
        {diary.chapters.length === 0 && !writing && (
          <p className="mb-4 text-sm text-muted-foreground">
            {isMine
              ? "Conte como tudo começou. Cada capítulo pode ter texto, data e capturas de tela."
              : "Acompanhe para saber quando o primeiro sair."}
          </p>
        )}
        <ol>
          {shown.map(({ c, number }, i) => (
            <ChapterItem
              key={c.id}
              c={c}
              number={number}
              last={i === shown.length - 1}
              diary={diary}
              isMine={isMine}
            />
          ))}
        </ol>
        {isMine &&
          (writing ? (
            <ChapterForm
              diaryId={diary.id}
              number={diary.chapters.length + 1}
              onDone={() => setWriting(false)}
            />
          ) : (
            diary.chapters.length < MAX_CHAPTERS && (
              <Action onClick={() => setWriting(true)}>
                <span className="flex items-center gap-1.5">
                  <Plus className="h-4 w-4" /> Escrever capítulo {diary.chapters.length + 1}
                </span>
              </Action>
            )
          ))}
      </section>
    </article>
  );
}

const diariesOf = (what: { userId: string } | { titleId: string }) => ({
  queryKey: ["diaries", what],
  queryFn: () => listDiaries({ data: what }),
});
/** True once the diary tables exist, and there is something to show or it's your own profile. */
export function useHasDiaries(userId: string, isMe: boolean) {
  const { data } = useQuery({ ...diariesOf({ userId }), enabled: !!userId });
  return !!data?.supported && (isMe || data.diaries.length > 0);
}
export function useDiarySupport(titleId: string) {
  return useQuery(diariesOf({ titleId })).data?.supported === true;
}

export function ProfileDiaries({ userId, isMe }: { userId: string; isMe: boolean }) {
  const { data } = useQuery(diariesOf({ userId }));
  const [creating, setCreating] = useState(false);
  return (
    <div className="mt-4 max-w-3xl space-y-4">
      {isMe &&
        (creating ? (
          <NewDiary onCancel={() => setCreating(false)} />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Action onClick={() => setCreating(true)}>Novo diário</Action>
            <Link to="/diarios" className="text-sm font-semibold text-primary hover:underline">
              Diários que você acompanha
            </Link>
          </div>
        ))}
      {data?.diaries.length === 0 && !creating && (
        <p className="text-sm text-muted-foreground">
          Registre como foi viver um jogo, uma série ou um filme, capítulo por capítulo.
        </p>
      )}
      <DiaryGrid list={data?.diaries ?? []} />
    </div>
  );
}

export function TitleDiaries({ title, meId }: { title: DiaryTitle; meId: string }) {
  const { data } = useQuery(diariesOf({ titleId: title.id }));
  const [creating, setCreating] = useState(false);
  const mine = data?.diaries.filter((d) => d.user_id === meId) ?? [];
  const others = data?.diaries.filter((d) => d.user_id !== meId) ?? [];
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="font-bold">Seu diário</h2>
        {mine.length === 0 && !creating && (
          <p className="text-sm text-muted-foreground">
            Registre como foi viver {title.name}, capítulo por capítulo. Só você vê, até decidir
            publicar.
          </p>
        )}
        <DiaryGrid list={mine} />
        {creating ? (
          <NewDiary title={title} onCancel={() => setCreating(false)} />
        ) : (
          <Action onClick={() => setCreating(true)}>
            {mine.length ? "Novo diário" : "Começar um diário"}
          </Action>
        )}
      </section>
      {others.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold">Diários de outras pessoas</h2>
          <DiaryGrid list={others} showOwner />
        </section>
      )}
    </div>
  );
}

/** The way in from the games page. */
export function DiaryLink() {
  return (
    <Link
      to="/diarios"
      className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:border-primary"
    >
      <BookOpen className="h-5 w-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <b className="block">Diário de Gameplay</b>
        <span className="block text-sm text-muted-foreground">
          Conte sua carreira ou campanha em capítulos e acompanhe a de outras pessoas.
        </span>
      </span>
    </Link>
  );
}
