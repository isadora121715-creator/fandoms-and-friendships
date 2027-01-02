import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  authorsText,
  booksQuery,
  editionsQuery,
  FORMATS,
  percentOf,
  progressText,
  publishedText,
  sourceLink,
  type Book,
  type BookFormat,
  type Edition,
  type Reading,
} from "@/lib/books";
import { moreEditions, myReadings, saveReading } from "@/lib/books.functions";
import { titlesQuery, type Title } from "@/lib/db";
import type { KnownTitle } from "@/lib/same-title";
import { cn } from "@/lib/utils";
import { Poster } from "./bits";

/** Your readings; off for pages without books, and while the tables don't exist. */
export function useReadings(enabled = true) {
  const { data } = useQuery({
    queryKey: ["library", "readings"],
    queryFn: () => myReadings(),
    enabled,
  });
  const of = (titleId: string) => data?.readings.find((r) => r.title_id === titleId) ?? null;
  return {
    supported: data?.supported === true,
    of,
    textOf: (titleId: string) => {
      const r = of(titleId);
      return r && progressText(r);
    },
  };
}

const field =
  "mt-1 block w-full rounded-md border border-input bg-background px-2.5 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 text-xs text-muted-foreground">
      {label}
      {children}
    </label>
  );
}

type Draft = Record<
  | "edition_id"
  | "format"
  | "page"
  | "pages"
  | "hours"
  | "minutes"
  | "hours_total"
  | "minutes_total"
  | "percent"
  | "started_on"
  | "finished_on"
  | "rereads",
  string
>;
const text = (n: number | null | undefined) => (n == null ? "" : String(n));
function draftOf(r: Reading | null, editions: Edition[]): Draft {
  const at = r?.minutes ?? null;
  const of = r?.minutes_total ?? null;
  return {
    edition_id: r?.edition_id ?? "",
    format: r?.format ?? "",
    page: text(r?.page),
    // The first edition is the Brazilian one; its page count is only a suggestion.
    pages: text(r?.pages ?? (r?.edition_id ? null : editions.find((e) => e.pages)?.pages)),
    hours: at == null ? "" : text(Math.floor(at / 60)),
    minutes: at == null ? "" : text(at % 60),
    hours_total: of == null ? "" : text(Math.floor(of / 60)),
    minutes_total: of == null ? "" : text(of % 60),
    percent: text(r?.percent),
    started_on: r?.started_on ?? "",
    finished_on: r?.finished_on ?? "",
    rereads: text(r?.rereads ?? 0),
  };
}
const number = (s: string) => (s.trim() === "" ? null : Number(s));
const time = (h: string, m: string) =>
  h.trim() === "" && m.trim() === "" ? null : Number(h || 0) * 60 + Number(m || 0);
export function readingFrom(titleId: string, d: Draft): Reading {
  const audio = d.format === "audio";
  const page = audio ? null : number(d.page);
  const minutes = audio ? time(d.hours, d.minutes) : null;
  return {
    title_id: titleId,
    edition_id: d.edition_id || null,
    format: (d.format || null) as BookFormat | null,
    page,
    pages: audio ? null : number(d.pages) || null,
    minutes,
    minutes_total: audio ? time(d.hours_total, d.minutes_total) || null : null,
    percent: number(d.percent),
    started_on: d.started_on || null,
    finished_on: d.finished_on || null,
    rereads: number(d.rereads) ?? 0,
  };
}

const editionLabel = (e: Edition) =>
  [
    e.publisher ?? e.name ?? "Edição",
    e.published?.slice(0, 4),
    e.pages && `${e.pages} páginas`,
    e.format && e.format !== "fisico" && FORMATS[e.format],
  ]
    .filter(Boolean)
    .join(" · ");

/** Edition, format, progress and dates of your reading, inside the library card of the title. */
export function ReadingPanel({
  titleId,
  status,
  onStatus,
}: {
  titleId: string;
  status: string | null;
  onStatus: (s: string) => void;
}) {
  const { supported, of } = useReadings();
  const { data: editions } = useQuery(editionsQuery(titleId));
  const r = of(titleId);
  if (!supported || !editions || !status || status === "Quero ler") return null;
  return (
    <ReadingForm
      // Starts over when the status changes the dates on the server.
      key={`${titleId} ${status} ${JSON.stringify(r)}`}
      {...{ titleId, status, onStatus, editions, r }}
    />
  );
}

function ReadingForm({
  titleId,
  status,
  onStatus,
  editions,
  r,
}: {
  titleId: string;
  status: string;
  onStatus: (s: string) => void;
  editions: Edition[];
  r: Reading | null;
}) {
  const qc = useQueryClient();
  const first = useMemo(() => draftOf(r, editions), [r, editions]);
  const [d, setD] = useState(first);
  const set = (patch: Partial<Draft>) => setD((old) => ({ ...old, ...patch }));
  const audio = d.format === "audio";
  const done = status === "Lido";
  const now = readingFrom(titleId, d);
  const percent = done ? 100 : percentOf(now);
  // With a page (or a time) and a total, the percentage is a result, not something to type.
  const counted = audio
    ? now.minutes != null && !!now.minutes_total
    : now.page != null && !!now.pages;
  const save = useMutation({
    mutationFn: () => saveReading({ data: now }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["library"] });
      toast.success("Leitura salva");
    },
    onError: (e) => toast.error(e.message),
  });
  const num = (key: keyof Draft, max: number, label: string) => (
    <Field label={label}>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={d[key]}
        onChange={(e) => set({ [key]: e.target.value })}
        className={field}
      />
    </Field>
  );
  const end = percent === 100 && !done;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      aria-label="Sua leitura"
      className="mt-4 border-t border-border pt-4"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-bold">Sua leitura</h2>
        <span className="text-sm font-semibold tabular-nums">{percent ?? 0}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Quanto você já leu"
        aria-valuenow={percent ?? 0}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full bg-primary" style={{ width: `${percent ?? 0}%` }} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Formato">
          <select
            value={d.format}
            onChange={(e) => set({ format: e.target.value })}
            className={field}
          >
            <option value="">Não informado</option>
            {Object.entries(FORMATS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        {editions.length > 0 && (
          <div className="col-span-2 max-sm:order-first sm:col-span-3">
            <Field label="Edição">
              <select
                value={d.edition_id}
                onChange={(e) => {
                  const ed = editions.find((x) => x.id === e.target.value);
                  set({
                    edition_id: e.target.value,
                    ...(ed?.pages ? { pages: String(ed.pages) } : {}),
                    ...(ed?.format ? { format: ed.format } : {}),
                  });
                }}
                className={field}
              >
                <option value="">Outra edição</option>
                {editions.map((e) => (
                  <option key={e.id} value={e.id}>
                    {editionLabel(e)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        {audio ? (
          <>
            {num("hours", 999, "Horas ouvidas")}
            {num("minutes", 59, "Minutos ouvidos")}
            {num("hours_total", 999, "Duração: horas")}
            {num("minutes_total", 59, "Duração: minutos")}
          </>
        ) : (
          <>
            {num("page", 20000, "Página atual")}
            {num("pages", 20000, "Total de páginas")}
          </>
        )}
        {!counted && !done && num("percent", 100, "Ou a porcentagem")}
        <Field label="Começou em">
          <input
            type="date"
            value={d.started_on}
            onChange={(e) => set({ started_on: e.target.value })}
            className={field}
          />
        </Field>
        {done && (
          <Field label="Terminou em">
            <input
              type="date"
              value={d.finished_on}
              onChange={(e) => set({ finished_on: e.target.value })}
              className={field}
            />
          </Field>
        )}
        {num("rereads", 99, "Releituras")}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button
          disabled={save.isPending || JSON.stringify(d) === JSON.stringify(first)}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          Salvar leitura
        </button>
        {!done && (
          <button
            type="button"
            onClick={() => onStatus("Lido")}
            className={cn(
              "text-sm font-semibold underline underline-offset-4",
              end && "text-brand",
            )}
          >
            {end ? "Chegou ao fim? Marcar como lido" : "Terminei este livro"}
          </button>
        )}
        {done && (
          <button
            type="button"
            onClick={() => onStatus("Relendo")}
            className="text-sm font-semibold underline underline-offset-4"
          >
            Ler de novo
          </button>
        )}
        <span className="text-xs text-muted-foreground">
          Só você vê as páginas, as datas e a porcentagem.
        </span>
      </div>
    </form>
  );
}

const LANGUAGE: Record<string, string> = {
  por: "Português",
  eng: "Inglês",
  spa: "Espanhol",
  fre: "Francês",
  ger: "Alemão",
  ita: "Italiano",
  jpn: "Japonês",
};

/** The literary facts of a title, for the list of details; what the sources don't say is left out. */
export function bookDetails(b: Book, editions: Edition[]): [string, string][] {
  const formats = [...new Set(editions.flatMap((e) => e.format ?? []))].map((f) => FORMATS[f]);
  const rows: [string, string | null][] = [
    [b.authors.length > 1 ? "Autores" : "Autor", authorsText(b.authors) || null],
    ["Título original", b.original_title],
    ["Personagens", b.characters.join(", ") || null],
    ["Formatos disponíveis", formats.join(", ") || null],
  ];
  return rows.filter((x): x is [string, string] => !!x[1]);
}

/** Editions, books of the same saga and where the data comes from. */
export function BookAbout({ title, book }: { title: Title; book: Book }) {
  const qc = useQueryClient();
  const { data: editions = [] } = useQuery(editionsQuery(title.id));
  const { data: titles } = useQuery(titlesQuery);
  const { data: books } = useQuery(booksQuery);
  const [asked, setAsked] = useState(false);
  useEffect(() => setAsked(false), [title.id]);
  const saga = useMemo(() => {
    if (!book.saga || !books) return [];
    return (titles ?? [])
      .filter((t) => t.id !== title.id && books.get(t.id)?.saga === book.saga)
      .sort(
        (a, b) =>
          Number(books.get(a.id)!.saga_order ?? 999) - Number(books.get(b.id)!.saga_order ?? 999) ||
          a.year - b.year,
      );
  }, [titles, books, book.saga, title.id]);
  const more = useMutation({
    mutationFn: () => moreEditions({ data: { titleId: title.id } }),
    onSuccess: async ({ added }) => {
      setAsked(true);
      await qc.invalidateQueries({ queryKey: ["books", "editions", title.id] });
      toast(
        added === 0
          ? "Nenhuma outra edição em português na fonte"
          : added === 1
            ? "Mais uma edição encontrada"
            : `Mais ${added} edições encontradas`,
      );
    },
    onError: () => toast.error("A fonte não respondeu agora. Tente de novo em instantes."),
  });
  // Not in the generated types: the column came with docs/banco/11.
  const item = (title as KnownTitle).external_id;
  const source = book.work_key ?? editions[0]?.source_key;
  const link = "underline underline-offset-2 hover:text-foreground";
  return (
    <>
      {saga.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Mais de {book.saga}</h2>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {saga.map((t) => (
              <Poster key={t.id} t={t} className="w-28 shrink-0" />
            ))}
          </div>
        </section>
      )}
      {(editions.length > 0 || book.work_key) && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Edições</h2>
          {editions.length === 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              Ainda não temos uma edição em português deste livro.
            </p>
          )}
          <ul className="mt-3 divide-y divide-border border-y border-border text-sm empty:hidden">
            {editions.map((e) => {
              const from = sourceLink(e.source_key);
              const facts = [
                e.published && publishedText(e.published),
                e.language && (LANGUAGE[e.language] ?? e.language),
                e.pages && `${e.pages} páginas`,
                e.format && FORMATS[e.format],
              ].filter(Boolean);
              return (
                <li key={e.id} className="py-3">
                  <b>{e.publisher ?? e.name ?? "Editora não informada"}</b>
                  {facts.length > 0 && <span> · {facts.join(" · ")}</span>}
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {[e.isbn13 && `ISBN-13 ${e.isbn13}`, e.isbn10 && `ISBN-10 ${e.isbn10}`]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    <a href={from.url} target="_blank" rel="noreferrer" className={link}>
                      {from.name}
                    </a>
                  </span>
                </li>
              );
            })}
          </ul>
          {book.work_key && !asked && (
            <button
              type="button"
              disabled={more.isPending}
              onClick={() => more.mutate()}
              className="mt-3 flex items-center gap-2 text-sm font-semibold underline underline-offset-4 disabled:opacity-60"
            >
              {more.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Buscar outras edições em português
            </button>
          )}
        </section>
      )}
      <p className="mt-6 text-xs text-muted-foreground">
        {source && (
          <>
            Dados do livro:{" "}
            <a href={sourceLink(source).url} target="_blank" rel="noreferrer" className={link}>
              {sourceLink(source).name}
            </a>
            .{" "}
          </>
        )}
        {item?.startsWith("wikidata:") && (
          <>
            Sinopse da Wikipédia, com dados do{" "}
            <a
              href={`https://www.wikidata.org/wiki/${item.slice(9)}`}
              target="_blank"
              rel="noreferrer"
              className={link}
            >
              Wikidata
            </a>
            .
          </>
        )}
      </p>
    </>
  );
}
