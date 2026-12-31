import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Globe, ListPlus, Loader2, Lock, Plus } from "lucide-react";
import { toast } from "sonner";
import { createList, profileLists, setListItem, type UserList } from "@/lib/lists.functions";
import { cn } from "@/lib/utils";
import { CoverImage } from "./bits";

export { useLists as useMyLists };
function useLists(userId: string) {
  return useQuery({
    queryKey: ["lists", userId],
    enabled: !!userId,
    queryFn: () => profileLists({ data: { userId } }),
  });
}

/** True once the list tables exist in the database (see lists.functions.ts). */
export function useListsSupport(userId: string) {
  return useLists(userId).data?.supported === true;
}

export function Visibility({ isPublic }: { isPublic: boolean }) {
  const Icon = isPublic ? Globe : Lock;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Icon className="h-3 w-3" />
      {isPublic ? "Pública" : "Privada"}
    </span>
  );
}

export type ListValues = { name: string; description: string; isPublic: boolean };

/** Name, description and visibility. New lists start private: sharing is an explicit choice. */
export function ListForm({
  initial = { name: "", description: "", isPublic: false },
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  initial?: ListValues;
  submitLabel: string;
  pending: boolean;
  onSubmit: (v: ListValues) => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState(initial);
  const field =
    "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:border-primary";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.name.trim()) onSubmit(v);
      }}
      className="space-y-3 rounded-xl border border-border bg-card p-4"
    >
      <input
        autoFocus
        value={v.name}
        onChange={(e) => setV({ ...v, name: e.target.value })}
        maxLength={80}
        aria-label="Nome da lista"
        placeholder="Nome da lista (ex.: Filmes que me marcaram)"
        className={field}
      />
      <textarea
        value={v.description}
        onChange={(e) => setV({ ...v, description: e.target.value })}
        maxLength={300}
        rows={2}
        aria-label="Descrição"
        placeholder="Descrição (opcional)"
        className={field}
      />
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Quem pode ver">
        {(
          [
            [false, "Privada", "Só você vê", Lock],
            [true, "Pública", "Quem usa o Lorebox vê", Globe],
          ] as const
        ).map(([isPublic, label, hint, Icon]) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={v.isPublic === isPublic}
            onClick={() => setV({ ...v, isPublic })}
            className={cn(
              "rounded-lg border p-2.5 text-left",
              v.isPublic === isPublic ? "border-primary bg-accent" : "border-border",
            )}
          >
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <Icon className="h-3.5 w-3.5" />
              {label}
            </span>
            <span className="text-xs text-muted-foreground">{hint}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          disabled={!v.name.trim() || pending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="px-3 text-sm text-muted-foreground">
          Cancelar
        </button>
      </div>
    </form>
  );
}

const countLabel = (n: number) => `${n} ${n === 1 ? "título" : "títulos"}`;

export function ListCard({ list, showOwner = false }: { list: UserList; showOwner?: boolean }) {
  return (
    <Link
      to="/listas/$id"
      params={{ id: list.id }}
      className="block rounded-xl border border-border bg-card p-3 transition hover:border-primary"
    >
      <div className="grid grid-cols-4 gap-1.5">
        {[0, 1, 2, 3].map((i) => {
          const t = list.titles[i];
          return (
            <div key={i} className="relative aspect-[2/3] overflow-hidden rounded-md bg-muted">
              {t && <CoverImage id={t.id} alt={t.name} />}
            </div>
          );
        })}
      </div>
      <p className="mt-2.5 truncate font-bold">{list.name}</p>
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        {countLabel(list.titles.length)}
        {showOwner && list.owner ? (
          <span>· de @{list.owner.username}</span>
        ) : (
          <Visibility isPublic={list.is_public} />
        )}
      </p>
    </Link>
  );
}

/** "Listas" tab of a profile. The server already leaves out other people's private lists. */
export function ProfileLists({ userId, isMe }: { userId: string; isMe: boolean }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useLists(userId);
  const [creating, setCreating] = useState(false);
  const create = useMutation({
    mutationFn: (v: ListValues) => createList({ data: v }),
    onSuccess: ({ id }) => {
      qc.invalidateQueries({ queryKey: ["lists"] });
      toast.success("Lista criada");
      navigate({ to: "/listas/$id", params: { id } });
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <p className="mt-4 text-sm text-muted-foreground">Carregando listas…</p>;
  if (isError)
    return (
      <p className="mt-4 text-sm text-muted-foreground">
        Não foi possível carregar as listas agora. Tente de novo em instantes.
      </p>
    );
  return (
    <div className="mt-4 space-y-4">
      {isMe &&
        (creating ? (
          <div className="max-w-xl">
            <ListForm
              submitLabel="Criar lista"
              pending={create.isPending}
              onSubmit={(v) => create.mutate(v)}
              onCancel={() => setCreating(false)}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
            Nova lista
          </button>
        ))}
      {!data?.lists.length ? (
        <p className="text-sm text-muted-foreground">
          {isMe ? "Você ainda não criou nenhuma lista." : "Nenhuma lista pública ainda."}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.lists.map((l) => (
            <ListCard key={l.id} list={l} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Title page: tick which of your lists this title is in, or start a new one with it. */
export function AddToList({ meId, titleId }: { meId: string; titleId: string }) {
  const qc = useQueryClient();
  const { data } = useLists(meId);
  const [creating, setCreating] = useState(false);
  const done = (msg: string) => {
    toast.success(msg);
    return qc.invalidateQueries({ queryKey: ["lists"] });
  };
  const onError = (e: Error) => toast.error(e.message);
  const toggle = useMutation({
    mutationFn: ({ l, on }: { l: UserList; on: boolean }) =>
      setListItem({ data: { listId: l.id, titleId, on } }),
    onSuccess: (_r, { l, on }) => done(on ? `Adicionado a “${l.name}”` : `Tirado de “${l.name}”`),
    onError,
  });
  const create = useMutation({
    mutationFn: (v: ListValues) => createList({ data: { ...v, titleId } }),
    onSuccess: () => {
      setCreating(false);
      return done("Lista criada com este título");
    },
    onError,
  });

  if (creating)
    return (
      <div className="mt-4">
        <ListForm
          submitLabel="Criar e adicionar"
          pending={create.isPending}
          onSubmit={(v) => create.mutate(v)}
          onCancel={() => setCreating(false)}
        />
      </div>
    );
  return (
    <div className="mt-4 rounded-lg border border-border bg-muted/40 p-3">
      <p className="text-sm font-semibold">Adicionar às suas listas</p>
      <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
        {(data?.lists ?? []).map((l) => {
          const on = l.titles.some((t) => t.id === titleId);
          const busy = toggle.isPending && toggle.variables.l.id === l.id;
          return (
            <li key={l.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                disabled={toggle.isPending}
                onClick={() => toggle.mutate({ l, on: !on })}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
              >
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded border-2",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {busy ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    on && <Check className="h-3.5 w-3.5" />
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate">{l.name}</span>
                <Visibility isPublic={l.is_public} />
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => setCreating(true)}
        className="mt-2 flex items-center gap-1.5 px-2 text-sm font-semibold text-primary"
      >
        <ListPlus className="h-4 w-4" />
        Nova lista com este título
      </button>
    </div>
  );
}
