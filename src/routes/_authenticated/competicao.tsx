import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Competition, COMPETITION_TABS, type CompetitionTab } from "@/components/app/Competition";
import { Shell } from "@/components/app/Shell";
import { meQuery } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/competicao")({
  head: () => ({
    meta: [
      { title: "Competição — Lorebox" },
      {
        name: "description",
        content: "Rankings, temporadas, desafios coletivos e metas pessoais.",
      },
      { property: "og:title", content: "Competição — Lorebox" },
      {
        property: "og:description",
        content: "Rankings, temporadas, desafios coletivos e metas pessoais.",
      },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { aba?: CompetitionTab } =>
    typeof s["aba"] === "string" && Object.hasOwn(COMPETITION_TABS, s["aba"])
      ? { aba: s["aba"] as CompetitionTab }
      : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Page,
});

function Page() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { aba } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <Shell>
      <Competition
        meId={me.id}
        tab={aba ?? "ranking"}
        onTab={(t) => navigate({ search: t === "ranking" ? {} : { aba: t }, replace: true })}
      />
    </Shell>
  );
}
