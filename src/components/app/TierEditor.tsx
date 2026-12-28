import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { kindLabel, libraryQuery, titlesQuery, type Kind, type Title } from "@/lib/db";
import { findCharacters } from "@/lib/lookup";
import {
  allItems,
  convertRows,
  emptyRows,
  nudgeItem,
  placeItem,
  removeItem,
} from "@/lib/tier-edit";
import {
  saveTierList,
  TIER_FORMATS,
  TIER_KINDS,
  topSize,
  type TierFormat,
  type TierItem,
  type TierKind,
  type TierRow,
} from "@/lib/tier.functions";
import { cn } from "@/lib/utils";
import { matchByName, useImportTitle, useNewTitles } from "./useTitleFinder";
import { FORMAT_LABEL, KIND_LABEL, TierBoard, TierPicture } from "./TierLists";

export type TierDraft = {
  id?: string;
  name: string;
  kind: TierKind;
  titleId: string | null;
  format: TierFormat;
  rows: TierRow[];
  /** Items offered first, e.g. the ones of the list you are answering with your own. */
  suggested?: TierItem[];
};

const field =
  "w-full rounded-md border border-input bg-card px-3 py-2.5 text-sm outline-none focus:border-primary";
const asItem = (t: Pick<Title, "id" | "name">): TierItem => ({
  id: t.id,
  name: t.name,
  image: null,
});
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Builds a tier list, top 5 or top 10: tap an option, then where it goes (or drag it). */
export function TierEditor({ meId, draft }: { meId: string; draft: TierDraft }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState(draft.name);
  const [kind, setKind] = useState(draft.kind);
  const [titleId, setTitleId] = useState(draft.titleId);
  const [format, setFormat] = useState(draft.format);
  const [rows, setRows] = useState(draft.rows);
  const [picked, setPicked] = useState<TierItem | null>(null);
  const [custom, setCustom] = useState<TierItem[]>([]);
  const { data: titles } = useQuery(titlesQuery);
  const title = titles?.find((t) => t.id === titleId) ?? null;
  const max = topSize(format);
  const placed = new Set(allItems(rows).map((i) => i.id));
  const isPlaced = !!picked && placed.has(picked.id);
  const locked = !!draft.id; // an existing list keeps its subject

  const save = useMutation({
    mutationFn: () =>
      saveTierList({
        data: { ...(draft.id ? { id: draft.id } : {}), name, kind, titleId, format, rows },
      }),
    onSuccess: ({ id }) => {
      void qc.invalidateQueries({ queryKey: ["tier-lists"] });
      void qc.invalidateQueries({ queryKey: ["tier-list", id] });
      toast.success("Tier list salva");
      void navigate({ to: "/tierlist/$id", params: { id }, replace: true });
    },
    onError: (e) => toast.error(e.message),
  });

  function restart(k: TierKind, t: string | null) {
    if (placed.size && !confirm("Trocar isso esvazia a tier list. Continuar?")) return;
    setKind(k);
    setTitleId(t);
    setRows(emptyRows(format));
    setPicked(null);
    setCustom([]);
  }
  function put(item: TierItem, row: number, index?: number) {
    const next = placeItem(rows, item, row, index, max);
    if (next === rows) toast(`O top ${max} já está cheio. Tire um item primeiro.`);
    else setRows(next);
    setPicked(null);
  }
  const suggested = [...custom, ...(draft.suggested ?? [])];
  const pickOption = (item: TierItem) =>
    max ? put(item, 0) : setPicked(picked?.id === item.id ? null : item);

  const chip = (on: boolean) =>
    cn(
      "rounded-md px-3 py-1.5 text-sm",
      on ? "bg-brand font-semibold text-primary-foreground" : "border border-border",
    );
  const ready = name.trim() && placed.size > 0;
  return (
    <div className="pb-24">
      <h1 className="text-2xl font-bold">{draft.id ? "Editar tier list" : "Montar tier list"}</h1>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {!locked && (
          <div>
            <p className="text-sm font-semibold">Sobre o quê</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TIER_KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => k !== kind && restart(k, null)}
                  className={chip(kind === k)}
                >
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <p className="text-sm font-semibold">Formato</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {TIER_FORMATS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={format === f}
                onClick={() => {
                  setFormat(f);
                  setRows(convertRows(rows, f));
                  setPicked(null);
                }}
                className={chip(format === f)}
              >
                {FORMAT_LABEL[f]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {kind === "personagem" && !titleId ? (
        <TitleChooser titles={titles ?? []} onPick={(t) => restart("personagem", t.id)} />
      ) : (
        <>
          {kind === "personagem" && title && (
            <p className="mt-5 text-sm">
              Personagens de <b>{title.name}</b>
              {!locked && (
                <button
                  type="button"
                  onClick={() => restart("personagem", null)}
                  className="ml-2 underline underline-offset-4"
                >
                  Trocar
                </button>
              )}
            </p>
          )}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            aria-label="Nome da tier list"
            placeholder="Dê um nome para a sua tier list"
            className={cn(field, "mt-5")}
          />
          <div className="mt-4">
            <TierBoard
              rows={rows}
              kind={kind}
              format={format}
              edit={{
                selected: picked?.id ?? null,
                onItem: (i) => setPicked(picked?.id === i.id ? null : i),
                onLabel: (n, label) => setRows(rows.map((r, i) => (i === n ? { ...r, label } : r))),
                onDrop: (id, row, index) => {
                  const item =
                    allItems(rows).find((i) => i.id === id) ??
                    suggested.find((i) => i.id === id) ??
                    dragged.get(id);
                  if (item) put(item, row, index);
                },
              }}
            />
          </div>

          <Options
            meId={meId}
            kind={kind}
            title={title}
            titles={titles ?? []}
            placed={allItems(rows)}
            suggested={suggested}
            selected={picked?.id ?? null}
            onPick={pickOption}
            onCustom={(i) => {
              setCustom([i, ...custom]);
              pickOption(i);
            }}
          />

          <div className="sticky bottom-20 z-10 mt-6 rounded-xl border border-border bg-card p-3 shadow-lg md:bottom-4">
            {picked ? (
              <div className="flex flex-wrap items-center gap-2">
                <b className="mr-1 max-w-full truncate text-sm">{picked.name}</b>
                {!max &&
                  rows.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => put(picked, i)}
                      aria-label={`Colocar na faixa ${r.label || i + 1}`}
                      className="min-w-10 rounded-md border border-border px-2 py-2 text-sm font-bold hover:border-primary"
                    >
                      {r.label || i + 1}
                    </button>
                  ))}
                {isPlaced && (
                  <>
                    <IconButton
                      label={max ? "Subir" : "Mover para a esquerda"}
                      onClick={() => setRows(nudgeItem(rows, picked.id, -1))}
                    >
                      <ArrowUp className={cn("h-4 w-4", !max && "-rotate-90")} />
                    </IconButton>
                    <IconButton
                      label={max ? "Descer" : "Mover para a direita"}
                      onClick={() => setRows(nudgeItem(rows, picked.id, 1))}
                    >
                      <ArrowDown className={cn("h-4 w-4", !max && "-rotate-90")} />
                    </IconButton>
                    <IconButton
                      label="Tirar da tier list"
                      onClick={() => {
                        setRows(removeItem(rows, picked.id));
                        setPicked(null);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </>
                )}
                <IconButton label="Cancelar seleção" onClick={() => setPicked(null)}>
                  <X className="h-4 w-4" />
                </IconButton>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <p className="min-w-0 flex-1 text-sm text-muted-foreground">
                  {!placed.size
                    ? max
                      ? "Toque nas opções na ordem do seu top."
                      : "Toque numa opção e escolha a faixa."
                    : !name.trim()
                      ? "Falta dar um nome."
                      : "Toque num item para mudar de lugar."}
                </p>
                <button
                  type="button"
                  disabled={!ready || save.isPending}
                  onClick={() => save.mutate()}
                  className="flex shrink-0 items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                >
                  {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Options being dragged, since a drop event only carries the id. */
const dragged = new Map<string, TierItem>();

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-10 w-10 place-items-center rounded-md border border-border hover:border-primary"
    >
      {children}
    </button>
  );
}

function SearchBox({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={label}
        className={cn(field, "pl-9")}
      />
    </div>
  );
}

function TitleChooser({ titles, onPick }: { titles: Title[]; onPick: (t: Title) => void }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind>("serie");
  const list = (
    q.trim() ? matchByName(titles, q, kind) : titles.filter((t) => t.kind === kind)
  ).slice(0, 36);
  return (
    <section className="mt-6">
      <h2 className="font-bold">De onde são os personagens?</h2>
      <div className="mb-3 mt-3 flex gap-2">
        {(["serie", "filme", "jogo"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm",
              kind === k
                ? "bg-brand font-semibold text-primary-foreground"
                : "border border-border",
            )}
          >
            {kindLabel[k]}
          </button>
        ))}
      </div>
      <SearchBox value={q} onChange={setQ} label={`Buscar ${kindLabel[kind].toLowerCase()}`} />
      <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-9">
        {list.map((t) => (
          <button key={t.id} type="button" onClick={() => onPick(t)} className="text-left">
            <TierPicture item={asItem(t)} kind={kind} />
            <span className="mt-1 line-clamp-2 text-xs leading-tight">{t.name}</span>
          </button>
        ))}
      </div>
      <NewTitles q={q} kind={kind} empty={list.length === 0} onReady={onPick} />
    </section>
  );
}

/** Titles outside the catalog that match the search; tapping one brings it in and uses it. */
function NewTitles({
  q,
  kind,
  empty,
  onReady,
}: {
  q: string;
  kind: Kind;
  empty: boolean;
  onReady: (t: Title) => void;
}) {
  const { found, searching, failed } = useNewTitles(q, kind);
  const { add, adding } = useImportTitle(onReady);
  if (q.trim().length < 2) return null;
  return (
    <div className="mt-4">
      <ul className="space-y-2">
        {found.map((r) => (
          <li key={r.pageTitle}>
            <button
              type="button"
              disabled={!!adding}
              onClick={() => add(r)}
              className="flex w-full max-w-xl items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-left text-sm hover:border-primary disabled:opacity-60"
            >
              {adding === r.pageTitle ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 shrink-0" />
              )}
              <span className="min-w-0 flex-1">
                <b className="block truncate">{r.name}</b>
                <span className="block truncate text-xs text-muted-foreground">
                  {r.description || kindLabel[r.kind]}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {searching ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Procurando mais títulos…
        </p>
      ) : (
        empty &&
        found.length === 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            {failed
              ? "A busca não está disponível agora. Tente de novo em instantes."
              : "Nenhum título novo com esse nome. Confira se está escrito certo."}
          </p>
        )
      )}
    </div>
  );
}

/** What can still be placed: titles (your library first) or the characters of a title. */
function Options({
  meId,
  kind,
  title,
  titles,
  placed,
  suggested,
  selected,
  onPick,
  onCustom,
}: {
  meId: string;
  kind: TierKind;
  title: Title | null;
  titles: Title[];
  placed: TierItem[];
  suggested: TierItem[];
  selected: string | null;
  onPick: (i: TierItem) => void;
  onCustom: (i: TierItem) => void;
}) {
  const [q, setQ] = useState("");
  const isPeople = kind === "personagem";
  const { data: library } = useQuery({ ...libraryQuery(meId), enabled: !isPeople });
  const characters = useQuery({
    queryKey: ["characters", title?.id],
    enabled: isPeople && !!title,
    staleTime: Infinity,
    retry: 1,
    queryFn: () =>
      findCharacters({ name: title!.name, kind: title!.kind as Kind, year: title!.year }),
  });
  const options = useMemo(() => {
    const mine = new Set((library ?? []).map((l) => l.title_id));
    const pool = isPeople
      ? (characters.data ?? [])
      : titles
          .filter((t) => t.kind === kind)
          .sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)))
          .map(asItem);
    const ids = new Set(placed.map((i) => i.id));
    // The same character may come with another id from someone else's list, or typed by hand.
    const seen = new Set(isPeople ? placed.map((i) => norm(i.name)) : []);
    return [...suggested, ...pool].filter((i) => {
      const key = isPeople ? norm(i.name) : i.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return !ids.has(i.id) && norm(i.name).includes(norm(q));
    });
  }, [library, characters.data, titles, kind, isPeople, suggested, placed, q]);
  const typed = q.trim();
  const exact = [...options, ...placed].some((i) => norm(i.name) === norm(typed));

  return (
    <section className="mt-6">
      <h2 className="mb-3 font-bold">Opções</h2>
      <SearchBox
        value={q}
        onChange={setQ}
        label={isPeople ? "Buscar ou digitar um personagem" : "Buscar pelo nome"}
      />
      {isPeople && typed.length > 1 && !exact && (
        <button
          type="button"
          onClick={() => {
            onCustom({ id: `nome-${norm(typed)}`.slice(0, 200), name: typed, image: null });
            setQ("");
          }}
          className="mt-3 flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm font-semibold hover:border-primary"
        >
          <Plus className="h-4 w-4" /> Adicionar “{typed}”
        </button>
      )}
      {isPeople && characters.isLoading && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Buscando personagens…
        </p>
      )}
      {isPeople && !characters.isLoading && !characters.data?.length && (
        <p className="mt-4 text-sm text-muted-foreground">
          Não achamos os personagens sozinhos. Digite os nomes no campo acima para adicionar.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {options.slice(0, 60).map((i) => (
          <button
            key={i.id}
            type="button"
            draggable
            onDragStart={(e) => {
              dragged.set(i.id, i);
              e.dataTransfer.setData("text/plain", i.id);
            }}
            onClick={() => onPick(i)}
            aria-pressed={selected === i.id}
            className={cn(
              "w-16 cursor-grab rounded-md text-center sm:w-20",
              selected === i.id && "outline outline-2 outline-offset-2 outline-primary",
            )}
          >
            <TierPicture item={i} kind={kind} />
            <span className="mt-1 line-clamp-2 text-[11px] leading-tight">{i.name}</span>
          </button>
        ))}
      </div>
      {!isPeople && (
        <NewTitles
          q={q}
          kind={kind as Kind}
          empty={options.length === 0}
          onReady={(t) => {
            onPick(asItem(t));
            setQ("");
          }}
        />
      )}
      {options.length > 60 && (
        <p className="mt-3 text-sm text-muted-foreground">
          Mostrando 60 de {options.length}. Use a busca para achar os outros.
        </p>
      )}
      {isPeople && !!characters.data?.length && (
        <p className="mt-4 text-xs text-muted-foreground">
          Personagens e fotos: TVMaze, Wikidata e Wikipédia.
        </p>
      )}
    </section>
  );
}
