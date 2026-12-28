import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Competition } from "@/components/app/Competition";
import { Shell } from "@/components/app/Shell";
import { meQuery } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/competicao")({
  head: () => ({
    meta: [
      { title: "Competição do mês — Lorebox" },
      { name: "description", content: "Quem assistiu e jogou mais entre os seus amigos." },
      { property: "og:title", content: "Competição do mês — Lorebox" },
      { property: "og:description", content: "Quem assistiu e jogou mais entre os seus amigos." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Page,
});

function Page() {
  const { data: me } = useSuspenseQuery(meQuery);
  return (
    <Shell>
      <Competition meId={me.id} />
    </Shell>
  );
}
