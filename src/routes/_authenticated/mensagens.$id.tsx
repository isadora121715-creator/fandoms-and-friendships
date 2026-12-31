import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Shell } from "@/components/app/Shell";
import { Avatar } from "@/components/app/bits";
import { ChatComposer, ChatMessages } from "@/components/app/Chat";
import { PersonActions } from "@/components/app/Safety";
import { meQuery, titlesQuery } from "@/lib/db";
import { starter } from "@/lib/lore";
import { deleteDirect, directChat, sendDirect } from "@/lib/direct.functions";

export const Route = createFileRoute("/_authenticated/mensagens/$id")({
  /** Title to start the conversation about, coming from "Nosso Lore". */
  validateSearch: (s: Record<string, unknown>): { sobre?: string } =>
    typeof s["sobre"] === "string" ? { sobre: s["sobre"].slice(0, 200) } : {},
  head: () => ({
    meta: [
      { title: "Conversa — Lorebox" },
      { name: "description", content: "Conversa direta no Lorebox." },
      { property: "og:title", content: "Conversa — Lorebox" },
      { property: "og:description", content: "Conversa direta no Lorebox." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: DirectChat,
});

function DirectChat() {
  const { id } = Route.useParams();
  const { sobre } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: titles } = useQuery({ ...titlesQuery, enabled: !!sobre });
  const about = sobre ? titles?.find((t) => t.id === sobre) : undefined;
  const { data: me } = useSuspenseQuery(meQuery);
  const qc = useQueryClient();
  const chat = useQuery({
    queryKey: ["direct", id],
    queryFn: () => directChat({ data: { userId: id } }),
    refetchInterval: 5_000, // new messages show up within a few seconds
  });
  const d = chat.data;
  const count = d?.supported ? d.messages.length : 0;
  // Opening the chat marks it as read on the server: refresh the unread dot.
  useEffect(() => void qc.invalidateQueries({ queryKey: ["inbox"] }), [qc, count]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["direct", id] });

  if (chat.isLoading)
    return (
      <Shell>
        <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Abrindo conversa…
        </p>
      </Shell>
    );
  if (!d?.supported || !d.person)
    return (
      <Shell>
        <p className="py-16 text-center text-muted-foreground">
          {chat.isError
            ? "Não deu para abrir a conversa agora."
            : d && !d.supported
              ? "As mensagens diretas ainda não estão ativas neste site."
              : "Esta conversa não está disponível."}{" "}
          <Link to="/mensagens" className="underline">
            Ver suas mensagens
          </Link>
        </p>
      </Shell>
    );
  const p = d.person;
  return (
    <Shell>
      <div className="mx-auto flex max-w-3xl flex-col">
        <div className="flex items-center gap-3 border-b border-border pb-3">
          <Link to="/mensagens" aria-label="Voltar" className="text-muted-foreground">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <Link
            to="/u/$username"
            params={{ username: p.username }}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={40} />
            <span className="min-w-0">
              <b className="block truncate">{p.display_name}</b>
              <span className="block truncate text-xs text-muted-foreground">@{p.username}</span>
            </span>
          </Link>
          <PersonActions p={p} message={false} />
        </div>
        <ChatMessages
          messages={d.messages}
          meId={me.id}
          remove={(mid) => deleteDirect({ data: { id: mid } })}
          onDeleted={refresh}
          reportKind="mensagem"
          showNames={false}
          empty={d.refusal ? "Nenhuma mensagem por aqui." : "Nenhuma mensagem ainda. Diga oi!"}
        />
        {d.refusal ? (
          <p className="rounded-xl border border-border bg-card p-4 text-center text-sm text-muted-foreground">
            {d.refusal}
          </p>
        ) : (
          <ChatComposer
            key={about?.id ?? "livre"}
            draft={about && { text: starter(about.name), title: about }}
            send={(m) => sendDirect({ data: { userId: id, ...m } })}
            onSent={() => {
              if (sobre) void navigate({ search: {}, replace: true });
              return refresh();
            }}
            placeholder={`Escreva para ${p.display_name}…`}
          />
        )}
      </div>
    </Shell>
  );
}
