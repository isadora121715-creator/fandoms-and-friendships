import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Film,
  Loader2,
  LogOut,
  Pencil,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/app/Shell";
import { Avatar, Poster } from "@/components/app/bits";
import { GroupAvatar, PeoplePicker } from "@/components/app/PeoplePicker";
import { kindLabel, meQuery, timeAgo, titlesQuery, type Kind } from "@/lib/db";
import {
  addGroupMembers,
  deleteGroupMessage,
  groupDetail,
  leaveGroup,
  renameGroup,
  sendGroupMessage,
  type GroupMessage,
} from "@/lib/groups.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/grupos/$id")({
  head: () => ({
    meta: [
      { title: "Grupo — Lorebox" },
      { name: "description", content: "Conversa em grupo no Lorebox." },
      { property: "og:title", content: "Grupo — Lorebox" },
      { property: "og:description", content: "Conversa em grupo no Lorebox." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: GroupChat,
});

function GroupChat() {
  const { id } = Route.useParams();
  const { data: me } = useSuspenseQuery(meQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const detail = useQuery({
    queryKey: ["group", id],
    queryFn: () => groupDetail({ data: { groupId: id } }),
    refetchInterval: 5_000, // new messages show up within a few seconds
  });
  const [panel, setPanel] = useState(false);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["group", id] });
    qc.invalidateQueries({ queryKey: ["groups"] });
  };

  const d = detail.data;
  if (detail.isLoading)
    return (
      <Shell>
        <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Abrindo grupo…
        </p>
      </Shell>
    );
  if (!d?.supported || !d.allowed)
    return (
      <Shell>
        <p className="py-16 text-center text-muted-foreground">
          {!d?.supported
            ? "Os grupos ainda não estão ativos neste site."
            : "Você não faz parte deste grupo."}{" "}
          <Link to="/grupos" className="text-primary">
            Ver seus grupos
          </Link>
        </p>
      </Shell>
    );

  const isOwner = d.group.owner_id === me.id;
  return (
    <Shell>
      <div className="mx-auto flex max-w-3xl flex-col">
        <div className="flex items-center gap-3 border-b border-border pb-3">
          <Link to="/grupos" aria-label="Voltar" className="text-muted-foreground">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <GroupAvatar name={d.group.name} hue={d.group.hue} size={40} />
          <GroupName groupId={id} name={d.group.name} onSaved={refresh} />
          <button
            type="button"
            onClick={() => setPanel(!panel)}
            className={cn(
              "ml-auto flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold",
              panel ? "border-primary text-primary" : "border-border",
            )}
          >
            <Users className="h-3.5 w-3.5" /> {d.members.length}
          </button>
        </div>

        {panel && (
          <Members
            groupId={id}
            meId={me.id}
            isOwner={isOwner}
            ownerId={d.group.owner_id}
            members={d.members}
            onChanged={refresh}
            onLeft={() => {
              qc.invalidateQueries({ queryKey: ["groups"] });
              navigate({ to: "/grupos" });
            }}
          />
        )}

        <Messages messages={d.messages} meId={me.id} isOwner={isOwner} onDeleted={refresh} />
        <Composer groupId={id} onSent={refresh} />
      </div>
    </Shell>
  );
}

function GroupName({
  groupId,
  name,
  onSaved,
}: {
  groupId: string;
  name: string;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  useEffect(() => setValue(name), [name]);
  const save = useMutation({
    mutationFn: () => renameGroup({ data: { groupId, name: value.trim() } }),
    onSuccess: () => {
      setEditing(false);
      onSaved();
    },
    onError: (e) => toast.error(e.message),
  });
  if (!editing)
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="group flex min-w-0 items-center gap-1.5 text-left"
        title="Renomear grupo"
      >
        <h1 className="truncate text-lg font-bold">{name}</h1>
        <Pencil className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100" />
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) save.mutate();
      }}
      className="flex min-w-0 flex-1 gap-2"
    >
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={60}
        className="min-w-0 flex-1 rounded-md border border-input bg-muted px-2 py-1 text-sm outline-none focus:border-primary"
      />
      <button className="rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground">
        Salvar
      </button>
    </form>
  );
}

function Members({
  groupId,
  meId,
  isOwner,
  ownerId,
  members,
  onChanged,
  onLeft,
}: {
  groupId: string;
  meId: string;
  isOwner: boolean;
  ownerId: string;
  members: {
    id: string;
    username: string;
    display_name: string;
    avatar_hue: number;
    avatar_url: string | null;
  }[];
  onChanged: () => void;
  onLeft: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const add = useMutation({
    mutationFn: () => addGroupMembers({ data: { groupId, memberIds: picked } }),
    onSuccess: ({ added }) => {
      toast.success(added === 1 ? "1 pessoa adicionada" : `${added} pessoas adicionadas`);
      setPicked([]);
      setAdding(false);
      onChanged();
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (userId?: string) =>
      leaveGroup({ data: userId ? { groupId, userId } : { groupId } }),
    onSuccess: (_r, userId) => (userId ? onChanged() : onLeft()),
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mt-3 rounded-xl border border-border bg-card p-4">
      <ul className="space-y-2">
        {members.map((m) => (
          <li key={m.id} className="flex items-center gap-3">
            <Link
              to="/u/$username"
              params={{ username: m.username }}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <Avatar name={m.display_name} hue={m.avatar_hue} src={m.avatar_url} size={30} />
              <span className="min-w-0 truncate text-sm">
                <b>{m.display_name}</b>
                {m.id === meId && <span className="text-muted-foreground"> (você)</span>}
                {m.id === ownerId && (
                  <span className="ml-1.5 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                    criou o grupo
                  </span>
                )}
              </span>
            </Link>
            {isOwner && m.id !== meId && (
              <button
                type="button"
                onClick={() => remove.mutate(m.id)}
                aria-label={`Remover ${m.display_name}`}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {adding ? (
        <div className="mt-4 border-t border-border pt-4">
          <PeoplePicker
            meId={meId}
            selected={picked}
            onChange={setPicked}
            exclude={members.map((m) => m.id)}
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={!picked.length || add.isPending}
              onClick={() => add.mutate()}
              className="rounded-lg bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              Adicionar{picked.length ? ` (${picked.length})` : ""}
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="rounded-lg px-3 text-sm text-muted-foreground"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-3 border-t border-border pt-3 text-sm">
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex items-center gap-1.5 font-semibold text-primary"
          >
            <UserPlus className="h-4 w-4" /> Adicionar pessoas
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm("Sair deste grupo?")) remove.mutate(undefined);
            }}
            className="ml-auto flex items-center gap-1.5 text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-4 w-4" /> Sair do grupo
          </button>
        </div>
      )}
    </div>
  );
}

function Messages({
  messages,
  meId,
  isOwner,
  onDeleted,
}: {
  messages: GroupMessage[];
  meId: string;
  isOwner: boolean;
  onDeleted: () => void;
}) {
  const end = useRef<HTMLDivElement>(null);
  const lastId = messages[messages.length - 1]?.id;
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [lastId]);
  const del = useMutation({
    mutationFn: (id: string) => deleteGroupMessage({ data: { id } }),
    onSuccess: onDeleted,
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mt-4 min-h-[45vh] space-y-3 pb-4">
      {messages.length === 0 && (
        <p className="py-12 text-center text-sm text-muted-foreground">
          Nenhuma mensagem ainda. Diga oi ou indique algo para o grupo!
        </p>
      )}
      {messages.map((m) => {
        const mine = m.user_id === meId;
        const u = m.profiles;
        return (
          <div key={m.id} className={cn("group flex gap-2", mine && "flex-row-reverse")}>
            {!mine && (
              <Avatar
                name={u?.display_name ?? "?"}
                hue={u?.avatar_hue ?? 270}
                src={u?.avatar_url}
                size={30}
              />
            )}
            <div className={cn("max-w-[80%]", mine && "items-end text-right")}>
              {!mine && <p className="mb-0.5 text-xs font-semibold">{u?.display_name}</p>}
              <div
                className={cn(
                  "inline-block rounded-2xl px-3 py-2 text-left text-sm",
                  mine
                    ? "rounded-tr-sm bg-primary text-primary-foreground"
                    : "rounded-tl-sm bg-card",
                )}
              >
                {m.titles && (
                  <Link
                    to="/titulo/$id"
                    params={{ id: m.titles.id }}
                    className="mb-1.5 flex items-center gap-2 rounded-lg bg-background/60 p-1.5 pr-3 text-foreground"
                  >
                    <Poster t={m.titles} showName={false} className="w-9 shrink-0" />
                    <span className="min-w-0">
                      <b className="block truncate text-xs">{m.titles.name}</b>
                      <span className="text-[11px] text-muted-foreground">
                        {kindLabel[m.titles.kind as Kind]}
                        {m.titles.year > 0 ? ` · ${m.titles.year}` : ""}
                      </span>
                    </span>
                  </Link>
                )}
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
              </div>
              <p className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                {timeAgo(m.created_at)}
                {(mine || isOwner) && (
                  <button
                    type="button"
                    onClick={() => del.mutate(m.id)}
                    aria-label="Apagar mensagem"
                    className="opacity-0 transition hover:text-destructive group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </p>
            </div>
          </div>
        );
      })}
      <div ref={end} />
    </div>
  );
}

function Composer({ groupId, onSent }: { groupId: string; onSent: () => void }) {
  const [text, setText] = useState("");
  const [title, setTitle] = useState<{ id: string; name: string } | null>(null);
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");
  const { data: titles } = useQuery({ ...titlesQuery, enabled: picking });
  const results = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return ql.length < 2
      ? []
      : (titles ?? []).filter((t) => t.name.toLowerCase().includes(ql)).slice(0, 8);
  }, [titles, q]);
  const send = useMutation({
    mutationFn: () =>
      sendGroupMessage({
        data: {
          groupId,
          body: text.trim() || (title ? `Indico: ${title.name}` : ""),
          titleId: title?.id ?? null,
        },
      }),
    onSuccess: () => {
      setText("");
      setTitle(null);
      setPicking(false);
      setQ("");
      onSent();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="sticky bottom-20 rounded-xl border border-border bg-card p-2 shadow-lg md:bottom-4">
      {picking && (
        <div className="mb-2 border-b border-border p-1 pb-2">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar jogo, série ou filme para indicar"
            className="w-full rounded-md border border-input bg-muted px-3 py-1.5 text-sm outline-none focus:border-primary"
          />
          <div className="mt-1 max-h-48 overflow-y-auto">
            {results.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTitle({ id: t.id, name: t.name });
                  setPicking(false);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
              >
                <span className="text-xs text-muted-foreground">{kindLabel[t.kind as Kind]}</span>
                {t.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {title && (
        <div className="mb-2 flex items-center gap-2 px-1 text-xs">
          <Film className="h-3.5 w-3.5 text-primary" />
          Indicando <b>{title.name}</b>
          <button type="button" onClick={() => setTitle(null)} aria-label="Tirar indicação">
            <X className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() || title) send.mutate();
        }}
        className="flex items-end gap-2"
      >
        <button
          type="button"
          onClick={() => setPicking(!picking)}
          aria-label="Indicar um título"
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-full",
            picking || title
              ? "bg-accent text-primary"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Film className="h-4 w-4" />
        </button>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (text.trim() || title) send.mutate();
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder="Escreva para o grupo…"
          className="max-h-32 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none"
        />
        <button
          disabled={(!text.trim() && !title) || send.isPending}
          aria-label="Enviar mensagem"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
        >
          {send.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </form>
    </div>
  );
}
