import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Shell } from "@/components/app/Shell";
import { TierEditor, type TierDraft } from "@/components/app/TierEditor";
import { meQuery } from "@/lib/db";
import { allItems, emptyRows } from "@/lib/tier-edit";
import { TIER_KINDS, tierListDetail } from "@/lib/tier.functions";

/** `editar`: one of your lists. `de`: make your own version of someone's list. */
const search = z.object({
  tipo: z.enum(TIER_KINDS).optional().catch(undefined),
  titulo: z.string().optional().catch(undefined),
  editar: z.string().uuid().optional().catch(undefined),
  de: z.string().uuid().optional().catch(undefined),
});

export const Route = createFileRoute("/_authenticated/tierlist/nova")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: "Montar tier list — Lorebox" },
      { name: "description", content: "Monte sua tier list, top 5 ou top 10." },
      { property: "og:title", content: "Montar tier list — Lorebox" },
      { property: "og:description", content: "Monte sua tier list, top 5 ou top 10." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: NewTierList,
});

function NewTierList() {
  const s = Route.useSearch();
  const { data: me } = useSuspenseQuery(meQuery);
  const source = s.editar ?? s.de;
  const { data, isLoading } = useQuery({
    queryKey: ["tier-list", source],
    enabled: !!source,
    queryFn: () => tierListDetail({ data: { id: source! } }),
  });
  const base = data?.list;
  let draft: TierDraft | null = null;
  if (!source)
    draft = {
      name: "",
      kind: s.titulo ? "personagem" : (s.tipo ?? "serie"),
      titleId: s.titulo ?? null,
      format: "tier",
      rows: emptyRows("tier"),
    };
  else if (base && s.editar && base.user_id === me.id)
    draft = { ...base, titleId: base.title?.id ?? null };
  else if (base && s.de)
    draft = {
      name: base.name,
      kind: base.kind,
      titleId: base.title?.id ?? null,
      format: base.format,
      rows: emptyRows(base.format).map((r, i) => ({ ...r, label: base.rows[i]?.label ?? r.label })),
      suggested: [...allItems(base.rows)].sort((a, b) => a.name.localeCompare(b.name)),
    };
  return (
    <Shell>
      {draft ? (
        <TierEditor key={JSON.stringify(s)} meId={me.id} draft={draft} />
      ) : (
        <p className="py-16 text-center text-muted-foreground">
          {isLoading ? "Abrindo…" : "Esta tier list não está disponível."}
        </p>
      )}
    </Shell>
  );
}
