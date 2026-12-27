import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Shell } from "@/components/app/Shell";
import { Avatar } from "@/components/app/bits";
import { inboxQuery } from "@/components/app/Safety";
import { timeAgo } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/mensagens/")({
  head: () => ({
    meta: [
      { title: "Mensagens — Lorebox" },
      { name: "description", content: "Suas conversas diretas no Lorebox." },
      { property: "og:title", content: "Mensagens — Lorebox" },
      { property: "og:description", content: "Suas conversas diretas no Lorebox." },
    ],
  }),
  component: Inbox,
});

function Inbox() {
  const { data, isLoading, isError } = useQuery(inboxQuery);
  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-2xl font-bold">Mensagens</h1>
          <Link to="/privacidade" className="text-sm text-muted-foreground underline">
            Quem pode me escrever
          </Link>
        </div>
        {isLoading && (
          <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando conversas…
          </p>
        )}
        {isError && (
          <p className="mt-8 text-sm text-muted-foreground">
            Não deu para abrir suas mensagens. Atualize a página para tentar de novo.
          </p>
        )}
        {data && !data.supported && (
          <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            As mensagens diretas ainda não estão ativas neste site. Elas aparecem aqui assim que o
            banco de dados for atualizado.
          </p>
        )}
        {data?.supported && data.conversations.length === 0 && (
          <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nenhuma conversa ainda. Abra o perfil de alguém e toque em Mensagem.
          </p>
        )}
        <ul className="mt-6 space-y-2">
          {data?.conversations.map((c) => (
            <li key={c.person.id}>
              <Link
                to="/mensagens/$id"
                params={{ id: c.person.id }}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition hover:border-primary"
              >
                <Avatar
                  name={c.person.display_name}
                  hue={c.person.avatar_hue}
                  src={c.person.avatar_url}
                  size={44}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <b className="truncate">{c.person.display_name}</b>
                    {c.last && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {timeAgo(c.last.created_at)}
                      </span>
                    )}
                  </div>
                  <p
                    className={`truncate text-sm ${c.unread ? "font-semibold" : "text-muted-foreground"}`}
                  >
                    {c.last?.mine && "Você: "}
                    {c.last?.body}
                  </p>
                </div>
                {c.unread && (
                  <span
                    role="img"
                    aria-label="Não lida"
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary"
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
}
