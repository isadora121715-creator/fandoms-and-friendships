import { useNavigate } from "@tanstack/react-router";
import { Globe, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { kindLabel, type Kind } from "@/lib/db";
import { useImportTitle, useNewTitles } from "./useTitleFinder";

/**
 * Searches Wikipedia for titles that aren't in the catalog yet; picking one imports it
 * (name, year, genres and synopsis are pulled automatically) and opens its page.
 */
export function WebSearch({ q, kind }: { q: string; kind?: Kind }) {
  const navigate = useNavigate();
  const { found, searching, failed } = useNewTitles(q, kind);
  const { add, adding } = useImportTitle((t) => {
    toast.success(`${t.name} adicionado ao catálogo`);
    void navigate({ to: "/titulo/$id", params: { id: t.id } });
  });

  if (q.trim().length < 2) return null;
  return (
    <section className="mt-8 rounded-xl border border-border bg-card/60 p-4">
      <h2 className="flex items-center gap-2 text-sm font-bold">
        <Globe className="h-4 w-4 text-secondary" />
        Não achou? Buscar “{q.trim()}” na web
        {searching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </h2>
      {failed && (
        <p className="mt-2 text-sm text-muted-foreground">
          A busca na web não está disponível agora. Tente de novo em instantes.
        </p>
      )}
      {!searching && !failed && found.length === 0 && (
        <p className="mt-2 text-sm text-muted-foreground">
          Nenhum resultado novo — o que encontramos já está no catálogo.
        </p>
      )}
      <ul className="mt-3 divide-y divide-border">
        {found.map((r) => (
          <li key={r.pageTitle} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{r.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {kindLabel[r.kind]}
                {r.description ? ` · ${r.description}` : ""}
              </p>
            </div>
            <button
              onClick={() => add(r)}
              disabled={!!adding}
              className="flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground disabled:opacity-60"
            >
              {adding === r.pageTitle ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Plus className="h-3 w-3" />
              )}
              Adicionar
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-muted-foreground">Informações da Wikipédia.</p>
    </section>
  );
}
