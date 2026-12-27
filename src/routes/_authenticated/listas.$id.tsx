import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Pencil, Plus, Search, Share2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/app/Shell";
import { Avatar, Poster } from "@/components/app/bits";
import { ReportButton } from "@/components/app/Safety";
import { ListForm, Visibility, type ListValues } from "@/components/app/Lists";
import { kindLabel, meQuery, titlesQuery, type Kind } from "@/lib/db";
import {
  deleteList,
  listDetail,
  setListItem,
  updateList,
  type UserList,
} from "@/lib/lists.functions";

export const Route = createFileRoute("/_authenticated/listas/$id")({
  head: () => ({
    meta: [
      { title: "Lista — Lorebox" },
      { name: "description", content: "Lista de jogos, séries e filmes no Lorebox." },
      { property: "og:title", content: "Lista — Lorebox" },
      { property: "og:description", content: "Lista de jogos, séries e filmes no Lorebox." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: ListPage,
});

function ListPage() {
  const { id } = Route.useParams();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["list", id],
    queryFn: () => listDetail({ data: { listId: id } }),
  });

  return (
    <Shell>
      {isLoading ? (
        <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Abrindo lista…
        </p>
      ) : data?.list ? (
        <ListView list={data.list} isMine={data.list.user_id === me.id} />
      ) : (
        <p className="py-16 text-center text-muted-foreground">
          {isError
            ? "Não foi possível abrir a lista agora. Tente de novo em instantes."
            : "Esta lista não existe ou é privada."}
        </p>
      )}
    </Shell>
  );
}

function ListView({ list, isMine }: { list: UserList; isMine: boolean }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["list", list.id] }),
      qc.invalidateQueries({ queryKey: ["lists"] }),
    ]);
  const onError = (e: Error) => toast.error(e.message);
  const update = useMutation({
    mutationFn: (v: ListValues) => updateList({ data: { listId: list.id, ...v } }),
    onSuccess: () => {
      setEditing(false);
      toast.success("Lista atualizada");
      return refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => deleteList({ data: { listId: list.id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lists"] });
      toast("Lista apagada");
      navigate({ to: "/perfil" });
    },
    onError,
  });
  const item = useMutation({
    mutationFn: (v: { titleId: string; on: boolean }) =>
      setListItem({ data: { listId: list.id, ...v } }),
    onSuccess: refresh,
    onError,
  });

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link da lista copiado");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }

  const action = "flex items-center gap-1.5 text-muted-foreground hover:text-foreground";
  return (
    <div>
      {editing ? (
        <div className="max-w-xl">
          <ListForm
            initial={{
              name: list.name,
              description: list.description,
              isPublic: list.is_public,
            }}
            submitLabel="Salvar"
            pending={update.isPending}
            onSubmit={(v) => update.mutate(v)}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <>
          <Visibility isPublic={list.is_public} />
          <h1 className="mt-1 break-words text-3xl font-extrabold">{list.name}</h1>
          {list.description && (
            <p className="mt-1 max-w-2xl whitespace-pre-wrap text-muted-foreground">
              {list.description}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {list.owner && (
              <Link
                to="/u/$username"
                params={{ username: list.owner.username }}
                className="flex items-center gap-2 font-semibold"
              >
                <Avatar
                  name={list.owner.display_name}
                  hue={list.owner.avatar_hue}
                  src={list.owner.avatar_url}
                  size={26}
                />
                {list.owner.display_name}
              </Link>
            )}
            <span className="text-muted-foreground">
              {list.titles.length} {list.titles.length === 1 ? "título" : "títulos"}
            </span>
            {list.is_public && (
              <button type="button" onClick={share} className={action}>
                <Share2 className="h-4 w-4" /> Copiar link
              </button>
            )}
            {!isMine && <ReportButton kind="lista" id={list.id} />}
            {isMine && (
              <>
                <button type="button" onClick={() => setEditing(true)} className={action}>
                  <Pencil className="h-4 w-4" /> Editar
                </button>
                <button
                  type="button"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (confirm(`Apagar a lista “${list.name}”? Não dá para desfazer.`))
                      remove.mutate();
                  }}
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" /> Apagar
                </button>
              </>
            )}
          </div>
        </>
      )}

      {isMine && (
        <TitleAdder
          inList={list.titles.map((t) => t.id)}
          busy={item.isPending}
          onAdd={(titleId) => item.mutate({ titleId, on: true })}
        />
      )}

      {list.titles.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {isMine
            ? "Sua lista está vazia. Busque um título acima para começar."
            : "Esta lista ainda está vazia."}
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {list.titles.map((t) => (
            <div key={t.id} className="relative">
              <Poster t={t} />
              {isMine && (
                <button
                  type="button"
                  disabled={item.isPending}
                  onClick={() => item.mutate({ titleId: t.id, on: false })}
                  aria-label={`Tirar ${t.name} da lista`}
                  className="absolute left-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-background/80 text-foreground hover:bg-destructive hover:text-destructive-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TitleAdder({
  inList,
  busy,
  onAdd,
}: {
  inList: string[];
  busy: boolean;
  onAdd: (titleId: string) => void;
}) {
  const [q, setQ] = useState("");
  const { data: titles } = useQuery(titlesQuery);
  const ql = q.trim().toLowerCase();
  const results =
    ql.length < 2
      ? []
      : (titles ?? [])
          .filter((t) => !inList.includes(t.id) && t.name.toLowerCase().includes(ql))
          .slice(0, 8);
  return (
    <div className="mt-6 max-w-xl">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Adicionar jogo, série ou filme à lista"
          className="w-full rounded-lg border border-input bg-card py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary"
        />
      </div>
      {ql.length >= 2 && titles && (
        <ul className="mt-1 divide-y divide-border rounded-lg border border-border bg-card">
          {results.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onAdd(t.id)}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-60"
              >
                <Plus className="h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                <span className="text-xs text-muted-foreground">{kindLabel[t.kind as Kind]}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              Nenhum título novo com esse nome no catálogo.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
