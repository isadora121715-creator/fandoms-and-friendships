import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Shell } from "@/components/app/Shell";
import { timeAgo } from "@/lib/db";
import { listReports, resolveReport, type Report } from "@/lib/safety.functions";

export const Route = createFileRoute("/_authenticated/moderacao")({
  head: () => ({
    meta: [
      { title: "Moderação — Lorebox" },
      { name: "description", content: "Denúncias abertas no Lorebox." },
      { property: "og:title", content: "Moderação — Lorebox" },
      { property: "og:description", content: "Denúncias abertas no Lorebox." },
    ],
  }),
  component: Moderation,
});

const KIND: Record<Report["kind"], string> = {
  perfil: "Perfil",
  post: "Publicação",
  comentario: "Comentário",
  episodio: "Comentário de episódio",
  mensagem: "Mensagem direta",
  grupo: "Mensagem de grupo",
  lista: "Lista",
  tierlist: "Tier list",
  tiercoment: "Comentário de tier list",
  ativcoment: "Comentário de atividade",
  diario: "Diário",
  capitulo: "Capítulo de diário",
};

function Moderation() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["reports"],
    queryFn: () => listReports(),
    retry: false,
  });
  const resolve = useMutation({
    mutationFn: (v: { id: string; remove: boolean }) => resolveReport({ data: v }),
    onSuccess: (_r, v) => {
      toast.success(v.remove ? "Conteúdo apagado" : "Denúncia encerrada");
      return qc.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">Moderação</h1>
        {isLoading && <p className="mt-6 text-sm text-muted-foreground">Carregando denúncias…</p>}
        {error && <p className="mt-6 text-sm text-muted-foreground">{error.message}</p>}
        {data?.length === 0 && (
          <p className="mt-6 text-sm text-muted-foreground">Nenhuma denúncia aberta.</p>
        )}
        <ul className="mt-6 space-y-3">
          {data?.map((r) => (
            <li key={r.id} className="rounded-xl border border-border bg-card p-4 text-sm">
              <p className="font-semibold">{r.reason}</p>
              <p className="mt-1 text-muted-foreground">
                {KIND[r.kind]} de{" "}
                {r.reported ? (
                  <Link
                    to="/u/$username"
                    params={{ username: r.reported.username }}
                    className="text-foreground underline"
                  >
                    @{r.reported.username}
                  </Link>
                ) : (
                  "uma conta apagada"
                )}
                , denunciado por @{r.reporter?.username ?? "conta apagada"} ·{" "}
                {timeAgo(r.created_at)}
              </p>
              {r.context && (
                <blockquote className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-muted p-3">
                  {r.context}
                </blockquote>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  disabled={resolve.isPending}
                  onClick={() => resolve.mutate({ id: r.id, remove: false })}
                  className="rounded-lg border border-border px-4 py-2 font-semibold disabled:opacity-60"
                >
                  Encerrar sem apagar
                </button>
                {r.kind !== "perfil" && r.kind !== "lista" && r.kind !== "diario" && (
                  <button
                    disabled={resolve.isPending}
                    onClick={() => {
                      if (confirm("Apagar este conteúdo? Não dá para desfazer."))
                        resolve.mutate({ id: r.id, remove: true });
                    }}
                    className="rounded-lg bg-destructive px-4 py-2 font-semibold text-destructive-foreground disabled:opacity-60"
                  >
                    Apagar conteúdo
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
}
