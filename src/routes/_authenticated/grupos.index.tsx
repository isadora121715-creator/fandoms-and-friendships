import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, MessagesSquare, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/app/Shell";
import { Avatar } from "@/components/app/bits";
import { GroupAvatar, PeoplePicker } from "@/components/app/PeoplePicker";
import { meQuery, timeAgo } from "@/lib/db";
import { createGroup, myGroups } from "@/lib/groups.functions";

export const Route = createFileRoute("/_authenticated/grupos/")({
  head: () => ({
    meta: [
      { title: "Clubes — Lorebox" },
      {
        name: "description",
        content: "Clubes para ver, jogar e conversar com as pessoas que você segue.",
      },
      { property: "og:title", content: "Clubes — Lorebox" },
      {
        property: "og:description",
        content: "Clubes para ver, jogar e conversar com as pessoas que você segue.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Groups,
});

function Groups() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["groups"],
    queryFn: () => myGroups(),
    refetchInterval: 15_000,
  });
  const [creating, setCreating] = useState(false);

  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Clubes</h1>
            <p className="text-sm text-muted-foreground">
              Conversem, votem no próximo filme e marquem sessões com quem você segue.
            </p>
          </div>
          {data?.supported && (
            <button
              type="button"
              onClick={() => setCreating(!creating)}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              {creating ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {creating ? "Cancelar" : "Novo clube"}
            </button>
          )}
        </div>

        {isLoading ? (
          <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando clubes…
          </p>
        ) : isError && !data ? (
          <p className="mt-8 text-sm text-muted-foreground">
            Não deu para carregar seus clubes agora. Atualize a página para tentar de novo.
          </p>
        ) : !data?.supported ? (
          <div className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Os clubes ainda não estão ativos neste site. Assim que o banco de dados for atualizado,
            eles aparecem aqui.
          </div>
        ) : (
          <>
            {creating && <CreateGroup meId={me.id} onDone={() => setCreating(false)} />}
            {data.groups.length === 0 && !creating && (
              <div className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                <MessagesSquare className="mx-auto mb-2 h-6 w-6 text-primary" />
                Você ainda não está em nenhum clube.{" "}
                <button onClick={() => setCreating(true)} className="font-semibold text-primary">
                  Criar o primeiro
                </button>
              </div>
            )}
            <ul className="mt-6 space-y-2">
              {data.groups.map((g) => (
                <li key={g.id}>
                  <Link
                    to="/grupos/$id"
                    params={{ id: g.id }}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition hover:border-primary"
                  >
                    <GroupAvatar name={g.name} hue={g.hue} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <b className="truncate">{g.name}</b>
                        {g.last && (
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {timeAgo(g.last.created_at)}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-sm text-muted-foreground">
                        {g.last
                          ? `${g.last.author}: ${g.last.body}`
                          : `${g.memberCount} pessoas · nenhuma mensagem ainda`}
                      </p>
                    </div>
                    <div className="hidden -space-x-2 sm:flex">
                      {g.members.slice(0, 4).map((m) => (
                        <Avatar
                          key={m.id}
                          name={m.display_name}
                          hue={m.avatar_hue}
                          src={m.avatar_url}
                          size={26}
                        />
                      ))}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Shell>
  );
}

function CreateGroup({ meId, onDone }: { meId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [people, setPeople] = useState<string[]>([]);
  const create = useMutation({
    mutationFn: () => createGroup({ data: { name: name.trim(), memberIds: people } }),
    onSuccess: ({ id }) => {
      qc.invalidateQueries({ queryKey: ["groups"] });
      toast.success("Clube criado!");
      onDone();
      navigate({ to: "/grupos/$id", params: { id } });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && people.length) create.mutate();
      }}
      className="mt-6 space-y-4 rounded-xl border border-primary/50 bg-card p-4"
    >
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Nome do clube
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Ex.: Maratona de Dark, Squad do co-op…"
          className="mt-1 w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Quem entra ({people.length})
        </p>
        <div className="mt-2">
          <PeoplePicker meId={meId} selected={people} onChange={setPeople} />
        </div>
      </div>
      <button
        disabled={!name.trim() || !people.length || create.isPending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Criar clube{people.length ? ` com ${people.length + 1} pessoas` : ""}
      </button>
    </form>
  );
}
