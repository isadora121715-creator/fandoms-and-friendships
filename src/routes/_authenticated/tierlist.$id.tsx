import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Pencil, Send, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/app/Shell";
import { Avatar } from "@/components/app/bits";
import { ReportButton } from "@/components/app/Safety";
import { FORMAT_LABEL, KIND_LABEL, TierBoard } from "@/components/app/TierLists";
import { meQuery, timeAgo } from "@/lib/db";
import {
  commentTierList,
  deleteTierComment,
  deleteTierList,
  tierListDetail,
  type TierComment,
  type TierList,
} from "@/lib/tier.functions";

export const Route = createFileRoute("/_authenticated/tierlist/$id")({
  head: () => ({
    meta: [
      { title: "Tier list — Lorebox" },
      { name: "description", content: "Tier list de séries, filmes, jogos ou personagens." },
      { property: "og:title", content: "Tier list — Lorebox" },
      { property: "og:description", content: "Tier list de séries, filmes, jogos ou personagens." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: TierPage,
});

function TierPage() {
  const { id } = Route.useParams();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["tier-list", id],
    queryFn: () => tierListDetail({ data: { id } }),
  });
  return (
    <Shell>
      {isLoading ? (
        <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Abrindo tier list…
        </p>
      ) : data?.list ? (
        <TierView list={data.list} comments={data.comments} meId={me.id} />
      ) : (
        <p className="py-16 text-center text-muted-foreground">
          {isError
            ? "Não deu para abrir a tier list agora. Tente de novo em instantes."
            : "Esta tier list não existe ou não está disponível para você."}
        </p>
      )}
    </Shell>
  );
}

const action =
  "flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:border-primary";

export function TierView({
  list,
  comments,
  meId,
}: {
  list: TierList;
  comments: TierComment[];
  meId: string;
}) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const isMine = list.user_id === meId;
  const del = useMutation({
    mutationFn: () => deleteTierList({ data: { id: list.id } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tier-lists"] });
      toast("Tier list apagada");
      void navigate({ to: "/perfil" });
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="break-words text-2xl font-bold sm:text-3xl">{list.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {FORMAT_LABEL[list.format]} ·{" "}
        {list.title ? (
          <>
            Personagens de{" "}
            <Link
              to="/titulo/$id"
              params={{ id: list.title.id }}
              className="text-foreground underline"
            >
              {list.title.name}
            </Link>
          </>
        ) : (
          KIND_LABEL[list.kind]
        )}
      </p>
      {list.owner && (
        <Link
          to="/u/$username"
          params={{ username: list.owner.username }}
          className="mt-3 inline-flex items-center gap-2 text-sm"
        >
          <Avatar
            name={list.owner.display_name}
            hue={list.owner.avatar_hue}
            src={list.owner.avatar_url}
            size={28}
          />
          <b>{list.owner.display_name}</b>
          <span className="text-muted-foreground">{timeAgo(list.updated_at)}</span>
        </Link>
      )}
      <div className="mt-5">
        <TierBoard rows={list.rows} kind={list.kind} format={list.format} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {isMine ? (
          <>
            <Link to="/tierlist/nova" search={{ editar: list.id }} className={action}>
              <Pencil className="h-4 w-4" /> Editar
            </Link>
            <button
              type="button"
              disabled={del.isPending}
              onClick={() => {
                if (confirm("Apagar esta tier list e os comentários dela?")) del.mutate();
              }}
              className={action}
            >
              <Trash2 className="h-4 w-4" /> Apagar
            </button>
          </>
        ) : (
          <Link
            to="/tierlist/nova"
            search={{ de: list.id }}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Montar a minha versão
          </Link>
        )}
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(window.location.href);
            toast("Link copiado");
          }}
          className={action}
        >
          <Share2 className="h-4 w-4" /> Copiar link
        </button>
        {!isMine && <ReportButton kind="tierlist" id={list.id} className="p-2" />}
      </div>
      <Comments list={list} comments={comments} meId={meId} />
    </div>
  );
}

function Comments({
  list,
  comments,
  meId,
}: {
  list: TierList;
  comments: TierComment[];
  meId: string;
}) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["tier-list", list.id] });
  const add = useMutation({
    mutationFn: () => commentTierList({ data: { id: list.id, body: text } }),
    onSuccess: () => {
      setText("");
      return refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteTierComment({ data: { id } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  return (
    <section className="mt-10 max-w-2xl">
      <h2 className="font-bold">Comentários{comments.length > 0 && ` (${comments.length})`}</h2>
      <ul className="mt-4 space-y-4">
        {comments.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar
              name={c.profiles?.display_name ?? "?"}
              hue={c.profiles?.avatar_hue ?? 270}
              src={c.profiles?.avatar_url}
              size={32}
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm">
                {c.profiles && (
                  <Link
                    to="/u/$username"
                    params={{ username: c.profiles.username }}
                    className="truncate font-bold"
                  >
                    {c.profiles.display_name}
                  </Link>
                )}
                <span className="text-xs text-muted-foreground">{timeAgo(c.created_at)}</span>
                <span className="ml-auto flex items-center gap-3">
                  {c.user_id !== meId && <ReportButton kind="tiercoment" id={c.id} />}
                  {(c.user_id === meId || list.user_id === meId) && (
                    <button
                      type="button"
                      onClick={() => del.mutate(c.id)}
                      aria-label="Apagar comentário"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </span>
              </p>
              <p className="whitespace-pre-wrap break-words text-sm">{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) add.mutate();
        }}
        className="mt-4 flex gap-2"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          aria-label="Escreva um comentário"
          placeholder="Concorda com essa ordem?"
          className="min-w-0 flex-1 rounded-md border border-input bg-card px-3 py-2.5 text-sm outline-none focus:border-primary"
        />
        <button
          disabled={!text.trim() || add.isPending}
          aria-label="Enviar comentário"
          className="grid w-11 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground disabled:opacity-50"
        >
          {add.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </form>
    </section>
  );
}
