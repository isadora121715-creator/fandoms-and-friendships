import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { Shell } from "@/components/app/Shell";
import { DiaryGrid, NewDiary } from "@/components/app/Diary";
import { meQuery } from "@/lib/db";
import { diaryHome } from "@/lib/diaries.functions";

const ABOUT = "Carreiras, campanhas e maratonas contadas em capítulos.";
export const Route = createFileRoute("/_authenticated/diarios/")({
  head: () => ({
    meta: [
      { title: "Diário de Gameplay — Lorebox" },
      { name: "description", content: ABOUT },
      { property: "og:title", content: "Diário de Gameplay — Lorebox" },
      { property: "og:description", content: ABOUT },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Diaries,
});

function Diaries() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["diaries", "home"],
    queryFn: () => diaryHome(),
  });
  const [creating, setCreating] = useState(false);
  const note = "mt-6 text-sm text-muted-foreground";
  return (
    <Shell>
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Diário de Gameplay</h1>
            <p className="text-sm text-muted-foreground">{ABOUT}</p>
          </div>
          {data?.supported && (
            <button
              type="button"
              onClick={() => setCreating(!creating)}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              {creating ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {creating ? "Cancelar" : "Novo diário"}
            </button>
          )}
        </div>
        {isLoading ? (
          <p className={`${note} flex items-center gap-2`}>
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando diários…
          </p>
        ) : isError && !data ? (
          <p className={note}>
            Não deu para carregar os diários agora. Atualize a página para tentar de novo.
          </p>
        ) : !data?.supported ? (
          <p className={note}>
            Os diários ainda não estão ativos neste site. Assim que o banco de dados for atualizado,
            eles aparecem aqui.
          </p>
        ) : (
          <div className="mt-6 space-y-8">
            {creating && <NewDiary onCancel={() => setCreating(false)} />}
            <section>
              <h2 className="mb-3 font-bold">Seus diários</h2>
              {data.mine.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Você ainda não tem um. Comece pela sua carreira, campanha ou maratona atual.
                </p>
              )}
              <DiaryGrid list={data.mine} />
            </section>
            {data.following.length > 0 && (
              <section>
                <h2 className="mb-3 font-bold">Acompanhando</h2>
                <DiaryGrid list={data.following} showOwner />
              </section>
            )}
            {data.discover.length > 0 && (
              <section>
                <h2 className="mb-3 font-bold">Para acompanhar</h2>
                <DiaryGrid list={data.discover} showOwner />
              </section>
            )}
          </div>
        )}
      </div>
    </Shell>
  );
}
