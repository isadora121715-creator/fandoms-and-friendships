import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Shell } from "@/components/app/Shell";
import { DiaryView } from "@/components/app/Diary";
import { meQuery } from "@/lib/db";
import { diaryDetail } from "@/lib/diaries.functions";

export const Route = createFileRoute("/_authenticated/diarios/$id")({
  head: () => ({
    meta: [
      { title: "Diário — Lorebox" },
      { name: "description", content: "Uma jornada contada em capítulos no Lorebox." },
      { property: "og:title", content: "Diário — Lorebox" },
      { property: "og:description", content: "Uma jornada contada em capítulos no Lorebox." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: DiaryPage,
});

function DiaryPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["diary", id],
    queryFn: () => diaryDetail({ data: { id } }),
  });
  return (
    <Shell>
      <div className="mx-auto max-w-3xl">
        <Link
          to="/diarios"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Diários
        </Link>
        {isLoading ? (
          <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Abrindo diário…
          </p>
        ) : data ? (
          <DiaryView
            key={id}
            diary={data}
            meId={me.id}
            onDeleted={() => navigate({ to: "/diarios", replace: true })}
          />
        ) : (
          <p className="py-16 text-center text-muted-foreground">
            {isError
              ? "Não foi possível abrir o diário agora. Tente de novo em instantes."
              : "Este diário não existe ou é privado."}
          </p>
        )}
      </div>
    </Shell>
  );
}
