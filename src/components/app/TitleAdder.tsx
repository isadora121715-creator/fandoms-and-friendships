import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { kindLabel, titlesQuery, type Kind } from "@/lib/db";
import { matchByName, useImportTitle, useNewTitles } from "./useTitleFinder";

/** Adds titles to a list by name; ones outside the catalog are found and brought in on tap. */
export function TitleAdder({
  inList,
  busy,
  onAdd,
}: {
  inList: string[];
  busy: boolean;
  onAdd: (titleId: string) => void;
}) {
  const [q, setQ] = useState("");
  const { data: titles } = useQuery(titlesQuery);
  const typing = q.trim().length >= 2;
  const matches = typing ? matchByName(titles ?? [], q) : [];
  const results = matches.filter((t) => !inList.includes(t.id)).slice(0, 8);
  const { found, searching, failed } = useNewTitles(q);
  const { add, adding } = useImportTitle((t) => {
    onAdd(t.id);
    setQ("");
  });
  const off = busy || !!adding;
  const row =
    "flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-muted disabled:opacity-60";
  return (
    <div className="mt-6 max-w-xl">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Adicionar título à lista"
          placeholder="Adicionar jogo, série ou filme à lista"
          className="w-full rounded-lg border border-input bg-card py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary"
        />
      </div>
      {typing && titles && (
        <ul className="mt-1 divide-y divide-border rounded-lg border border-border bg-card">
          {results.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                disabled={off}
                onClick={() => {
                  onAdd(t.id);
                  setQ("");
                }}
                className={row}
              >
                <Plus className="h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                <span className="text-xs text-muted-foreground">{kindLabel[t.kind as Kind]}</span>
              </button>
            </li>
          ))}
          {found.map((r) => (
            <li key={r.pageTitle}>
              <button type="button" disabled={off} onClick={() => add(r)} className={row}>
                {adding === r.pageTitle ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 shrink-0 text-primary" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{r.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {r.description}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">{kindLabel[r.kind]}</span>
              </button>
            </li>
          ))}
          {searching && (
            <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Procurando mais títulos…
            </li>
          )}
          {!searching && results.length === 0 && found.length === 0 && (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">
              {matches.length > 0
                ? "Este título já está na lista."
                : failed
                  ? "A busca não está disponível agora. Tente de novo em instantes."
                  : "Nenhum título com esse nome. Confira se está escrito certo."}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
