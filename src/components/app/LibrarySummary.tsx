import { kindPlural, type LibEntry } from "@/lib/db";
import { isDone, stats } from "@/lib/universe";
import { Ring } from "./StoreViews";

/** Overview of a library at the top of the profile; the whole of it is in the Estatísticas tab. */
export function LibrarySummary({
  lib,
  name,
  isMe,
  onMore,
}: {
  lib: LibEntry[];
  name: string;
  isMe: boolean;
  onMore: () => void;
}) {
  if (lib.length === 0) return null;
  const s = stats(lib);
  const total = s.kinds.reduce((n, k) => n + k.total, 0);
  const done = lib.filter((l) => l.titles && isDone(l)).length;
  const favorites = lib.filter((l) => l.favorite).length;
  const facts: [string, string | number][] = [
    ["Em andamento", s.progress],
    ["Quero ver e jogar", s.wishes],
    ["Favoritos", favorites],
    ["Nota média", s.average == null ? "–" : s.average.toFixed(1).replace(".", ",")],
  ];
  return (
    <section
      aria-label="Visão geral da biblioteca"
      className="mt-6 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">{isMe ? "Sua biblioteca" : `Biblioteca de ${name}`}</h2>
        <button
          type="button"
          onClick={onMore}
          className="whitespace-nowrap text-sm font-semibold underline underline-offset-4"
        >
          Ver estatísticas
        </button>
      </div>
      <div className="mt-4 grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <div className="flex items-center gap-4">
          <Ring value={total ? Math.round((done / total) * 100) : 0} label="concluído" />
          <div>
            <p>
              <b className="text-2xl tabular-nums">{done}</b>{" "}
              <span className="text-muted-foreground">
                de {total} {total === 1 ? "título" : "títulos"} até o fim
              </span>
            </p>
            <p className="text-sm text-muted-foreground">
              {s.kinds
                .filter((k) => k.total > 0)
                .map((k) => `${k.total} ${kindPlural[k.kind].toLowerCase()}`)
                .join(" · ")}
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-sm leading-tight text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {s.genres.length > 0 && (
        <p className="mt-4 border-t border-border pt-3 text-sm">
          <span className="text-muted-foreground">Gêneros que mais aparecem: </span>
          {s.genres
            .slice(0, 3)
            .map((g) => `${g.name} (${g.n})`)
            .join(", ")}
        </p>
      )}
    </section>
  );
}
