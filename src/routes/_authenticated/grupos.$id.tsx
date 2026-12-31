import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, LogOut, Pencil, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/app/Shell";
import { Avatar } from "@/components/app/bits";
import { ChatComposer, ChatMessages } from "@/components/app/Chat";
import { CLUB_AREAS, clubQuery, ClubHome, type ClubArea } from "@/components/app/Club";
import { ClubEvents, ClubLibrary, ClubLists, ClubPolls } from "@/components/app/ClubAreas";
import { Ranking } from "@/components/app/Competition";
import { GroupAvatar, PeoplePicker } from "@/components/app/PeoplePicker";
import { meQuery } from "@/lib/db";
import {
  addGroupMembers,
  deleteGroupMessage,
  groupDetail,
  leaveGroup,
  renameGroup,
  sendGroupMessage,
} from "@/lib/groups.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/grupos/$id")({
  head: () => ({
    meta: [
      { title: "Clube — Lorebox" },
      { name: "description", content: "Clube no Lorebox: conversas, votações, sessões e listas." },
      { property: "og:title", content: "Clube — Lorebox" },
      {
        property: "og:description",
        content: "Clube no Lorebox: conversas, votações, sessões e listas.",
      },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { area?: ClubArea } =>
    typeof s["area"] === "string" && Object.hasOwn(CLUB_AREAS, s["area"])
      ? { area: s["area"] as ClubArea }
      : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: ClubPage,
});

function ClubPage() {
  const { id } = Route.useParams();
  const { area } = Route.useSearch();
  const { data: me } = useSuspenseQuery(meQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const detail = useQuery({
    queryKey: ["group", id],
    queryFn: () => groupDetail({ data: { groupId: id } }),
    // In the conversation, new messages show up within a few seconds.
    refetchInterval: area === "conversas" || !area ? 5_000 : 30_000,
  });
  const inside = !!detail.data?.supported && detail.data.allowed;
  const club = useQuery({ ...clubQuery(id), enabled: inside });
  const [schedule, setSchedule] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["group", id] });
    qc.invalidateQueries({ queryKey: ["groups"] });
  };

  const d = detail.data;
  if (detail.isLoading || club.isLoading)
    return (
      <Shell>
        <p className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Abrindo clube…
        </p>
      </Shell>
    );
  if (!d?.supported || !d.allowed)
    return (
      <Shell>
        <p className="py-16 text-center text-muted-foreground">
          {!d
            ? "Não deu para abrir o clube agora. Atualize a página para tentar de novo."
            : !d.supported
              ? "Os clubes ainda não estão ativos neste site."
              : "Você não faz parte deste clube."}{" "}
          <Link to="/grupos" className="text-primary">
            Ver seus clubes
          </Link>
        </p>
      </Shell>
    );

  const isOwner = d.group.owner_id === me.id;
  const c = club.data;
  // Until the club tables exist, a group is still its conversation.
  const here: ClubArea | undefined = c ? area : area === "competicao" ? area : "conversas";
  const go = (a?: ClubArea) =>
    navigate({ to: "/grupos/$id", params: { id }, search: a ? { area: a } : {} });
  const onSchedule = (t: { id: string }) => {
    setSchedule(t.id);
    go("eventos");
  };
  const props = c && { group: d.group, club: c, members: d.members, meId: me.id };
  return (
    <Shell>
      <div className="mx-auto flex max-w-3xl flex-col">
        <div className={cn("flex items-center gap-3 pb-3", here && "mb-4 border-b border-border")}>
          <Link
            to={c && here ? "/grupos/$id" : "/grupos"}
            params={{ id }}
            search={{}}
            aria-label={c && here ? "Voltar ao clube" : "Voltar aos clubes"}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" /> {!here && "Clubes"}
          </Link>
          {here && (
            <>
              <GroupAvatar name={d.group.name} hue={d.group.hue} size={40} />
              {c ? (
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-bold leading-tight">
                    {CLUB_AREAS[here].name}
                  </h1>
                  <p className="truncate text-xs text-muted-foreground">{d.group.name}</p>
                </div>
              ) : (
                <GroupName groupId={id} name={d.group.name} onSaved={refresh} />
              )}
            </>
          )}
          <button
            type="button"
            aria-expanded={panel}
            aria-label={`Membros: ${d.members.length}`}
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

        {!here && props && (
          <ClubHome
            {...props}
            title={<GroupName big groupId={id} name={d.group.name} onSaved={refresh} />}
            onMembers={() => setPanel(!panel)}
            onArea={go}
            onSchedule={onSchedule}
          />
        )}
        {here === "votacoes" && props && <ClubPolls {...props} onSchedule={onSchedule} />}
        {here === "eventos" && props && (
          <ClubEvents {...props} schedule={schedule} onScheduled={() => setSchedule(null)} />
        )}
        {here === "biblioteca" && props && <ClubLibrary {...props} />}
        {here === "competicao" && <Ranking meId={me.id} clubId={id} />}
        {here === "listas" && props && <ClubLists {...props} />}
        {here === "conversas" && (
          <>
            <ChatMessages
              messages={d.messages}
              meId={me.id}
              canDeleteAll={isOwner}
              remove={(mid) => deleteGroupMessage({ data: { id: mid } })}
              onDeleted={refresh}
              reportKind="grupo"
              empty="Nenhuma mensagem ainda. Diga oi ou indique algo para o clube!"
            />
            <ChatComposer
              send={(m) => sendGroupMessage({ data: { groupId: id, ...m } })}
              onSent={refresh}
              placeholder="Escreva para o clube…"
            />
          </>
        )}
      </div>
    </Shell>
  );
}

function GroupName({
  big = false,
  groupId,
  name,
  onSaved,
}: {
  big?: boolean;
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
        title="Renomear clube"
      >
        <h1
          className={cn(big ? "break-words text-2xl font-extrabold" : "truncate text-lg font-bold")}
        >
          {name}
        </h1>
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
    <div className="mb-4 rounded-xl border border-border bg-card p-4">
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
                    criou o clube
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
              if (confirm("Sair deste clube?")) remove.mutate(undefined);
            }}
            className="ml-auto flex items-center gap-1.5 text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-4 w-4" /> Sair do clube
          </button>
        </div>
      )}
    </div>
  );
}
