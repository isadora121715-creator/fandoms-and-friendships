import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Loader2, Plus, Search, X } from "lucide-react";
import { kindLabel, titlesQuery, type Kind, type LibEntry, type Title } from "@/lib/db";
import { inProgress } from "@/lib/universe";
import { matchByName, useImportTitle, useNewTitles } from "./useTitleFinder";
import { Cover } from "./Universe";

const SHOWN = 8;

/** What to offer before anything is typed: what the person is on now, then the rest of theirs. */
export function startingTitles(titles: Title[], lib: LibEntry[], max = SHOWN): Title[] {
  const order = new Map(
    [...lib]
      .sort(
        (a, b) =>
          Number(inProgress(b)) - Number(inProgress(a)) || b.updated_at.localeCompare(a.updated_at),
      )
      .map((l, i) => [l.title_id, i]),
  );
  return titles
    .filter((t) => order.has(t.id))
    .sort((a, b) => order.get(a.id)! - order.get(b.id)!)
    .slice(0, max);
}

/**
 * Search field that suggests titles with their covers as the person types. With `options` only
 * those can be chosen; without it, what the catalog lacks can be added on the spot.
 */
export function TitleSearch({
  lib,
  options,
  onPick,
  onClose,
}: {
  lib: LibEntry[];
  options?: Title[] | undefined;
  onPick: (t: Title) => void;
  onClose: () => void;
}) {
  const { data: all } = useQuery(titlesQuery);
  const titles = useMemo(() => options ?? all ?? [], [options, all]);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => field.current?.focus(), []);
  const typed = q.trim();
  const { shown, total } = useMemo(() => {
    if (!typed) {
      const mine = startingTitles(titles, lib);
      const first = mine.length > 0 || !options ? mine : options.slice(0, SHOWN);
      return { shown: first, total: first.length };
    }
    const found = matchByName(titles, typed);
    return { shown: found.slice(0, SHOWN), total: found.length };
  }, [titles, lib, typed, options]);
  const web = useNewTitles(q, undefined, !options);
  const { add, adding } = useImportTitle(onPick);
  const news = web.found.slice(0, 4);
  const last = shown.length + news.length - 1;
  const active = Math.min(at, Math.max(last, 0));
  const choose = (i: number) => {
    const t = shown[i];
    if (t) onPick(t);
    else if (news[i - shown.length] && !adding) add(news[i - shown.length]!);
  };
  const move = (to: number) => {
    setAt(to);
    list.current?.querySelector(`[data-at="${to}"]`)?.scrollIntoView({ block: "nearest" });
  };
  const row = (i: number) =>
    `flex w-full items-center gap-3 rounded-md p-1.5 text-left ${i === active ? "bg-accent" : ""}`;
  const option = (i: number) => ({
    id: `${id}-${i}`,
    "data-at": i,
    role: "option" as const,
    "aria-selected": i === active,
    onMouseMove: () => setAt(i),
    onClick: () => choose(i),
  });
  return (
    <div className="mt-3 rounded-lg border border-border bg-background p-3">
      <div className="flex items-center gap-2">
        <span className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={field}
            role="combobox"
            aria-expanded={last >= 0}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            {...(last >= 0 ? { "aria-activedescendant": `${id}-${active}` } : {})}
            aria-label="Buscar jogo, série, filme ou livro"
            placeholder="Buscar jogo, série, filme ou livro"
            autoComplete="off"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") move(active >= last ? 0 : active + 1);
              else if (e.key === "ArrowUp") move(active <= 0 ? Math.max(last, 0) : active - 1);
              else if (e.key === "Enter") choose(active);
              else if (e.key === "Escape") onClose();
              else return;
              e.preventDefault();
            }}
            className="w-full rounded-md border border-input bg-card py-2 pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar a busca de títulos"
          className="grid h-9 w-9 shrink-0 place-items-center text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {!typed && shown.length > 0 && (
        <p className="mt-3 px-1.5 text-xs text-muted-foreground">
          {lib.some((l) => l.title_id === shown[0]!.id) ? "Da sua biblioteca" : "Desta comunidade"}
        </p>
      )}
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label="Títulos encontrados"
        className="mt-1 max-h-80 overflow-y-auto"
      >
        {shown.map((t, i) => (
          <li key={t.id} {...option(i)} className={`${row(i)} cursor-pointer`}>
            <Cover t={t} className="w-9 shrink-0 !rounded" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground">{t.name}</span>
              <span className="block text-xs text-muted-foreground">
                {kindLabel[t.kind as Kind]}
                {t.year > 0 && ` · ${t.year}`}
              </span>
            </span>
          </li>
        ))}
        {news.map((r, n) => (
          <li
            key={r.pageTitle}
            {...option(shown.length + n)}
            className={`${row(shown.length + n)} cursor-pointer`}
          >
            <span className="grid aspect-[2/3] w-9 shrink-0 place-items-center rounded border border-dashed border-border">
              {adding === r.pageTitle ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground">{r.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {kindLabel[r.kind]} fora do catálogo · tocar para adicionar
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p role="status" className="px-1.5 text-xs text-muted-foreground">
        {!typed && shown.length === 0 && "Digite o nome do título."}
        {typed && total > shown.length && `Mais ${total - shown.length} no catálogo. Digite mais.`}
        {typed && web.searching && shown.length === 0 && "Procurando…"}
        {typed &&
          last < 0 &&
          !web.searching &&
          (options ? "Nenhum título desta comunidade com esse nome." : "Nada com esse nome.")}
      </p>
    </div>
  );
}
