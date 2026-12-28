import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ActivityCard } from "@/components/app/ActivityCard";
import { Shell } from "@/components/app/Shell";
import { activityDetail } from "@/lib/activity.functions";
import { meQuery } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/atividade/$id")({
  head: () => ({
    meta: [
      { title: "Atividade — Lorebox" },
      { name: "description", content: "O que alguém andou jogando ou assistindo no Lorebox." },
      { property: "og:title", content: "Atividade — Lorebox" },
      {
        property: "og:description",
        content: "O que alguém andou jogando ou assistindo no Lorebox.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: ActivityPage,
});

function ActivityPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["feed", "activity", id],
    queryFn: () => activityDetail({ data: { id } }),
  });
  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : data ? (
          <ActivityCard a={data} meId={me.id} open onRemoved={() => navigate({ to: "/feed" })} />
        ) : (
          <p className="py-16 text-center text-muted-foreground">
            {isError
              ? "Não deu para abrir esta atividade. Atualize a página para tentar de novo."
              : "Esta atividade não está disponível para você."}
          </p>
        )}
        <Link to="/feed" className="mt-5 inline-block text-sm font-semibold underline">
          Ir para o feed
        </Link>
      </div>
    </Shell>
  );
}
