import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Ban, Flag, Loader2, MessageSquare, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Profile } from "@/lib/db";
import { myConversations } from "@/lib/direct.functions";
import {
  profileAccess,
  REPORT_REASONS,
  reportContent,
  setBlocked,
  type ReportKind,
} from "@/lib/safety.functions";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";

type Who = Pick<Profile, "id" | "display_name" | "username" | "avatar_hue" | "avatar_url">;

const WHAT: Record<ReportKind, string> = {
  perfil: "perfil",
  post: "publicação",
  comentario: "comentário",
  episodio: "comentário",
  mensagem: "mensagem",
  grupo: "mensagem",
  lista: "lista",
  tierlist: "tier list",
  tiercoment: "comentário",
  ativcoment: "comentário",
  diario: "diário",
  capitulo: "capítulo",
};

export function ReportDialog({
  kind,
  id,
  open,
  onOpenChange,
}: {
  kind: ReportKind;
  id: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [reason, setReason] = useState<(typeof REPORT_REASONS)[number] | null>(null);
  const [details, setDetails] = useState("");
  const send = useMutation({
    mutationFn: () => reportContent({ data: { kind, id, reason: reason!, details } }),
    onSuccess: () => {
      toast.success("Denúncia enviada. A pessoa não fica sabendo que foi você.");
      setReason(null);
      setDetails("");
      onOpenChange(false);
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Denunciar {WHAT[kind]}</DialogTitle>
          <DialogDescription>O que há de errado?</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (reason) send.mutate();
          }}
          className="space-y-3 text-left"
        >
          <div className="space-y-1">
            {REPORT_REASONS.map((r) => (
              <label
                key={r}
                className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted"
              >
                <input
                  type="radio"
                  name="motivo"
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                {r}
              </label>
            ))}
          </div>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={300}
            rows={3}
            aria-label="Detalhes da denúncia"
            placeholder="Conte mais, se quiser"
            className="w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <button
            disabled={!reason || send.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-destructive py-2.5 text-sm font-semibold text-destructive-foreground disabled:opacity-50"
          >
            {send.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Enviar denúncia
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Small flag that opens the report form for one item. */
export function ReportButton({
  kind,
  id,
  className,
}: {
  kind: ReportKind;
  id: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Denunciar ${WHAT[kind]}`}
        title={`Denunciar ${WHAT[kind]}`}
        className={cn("shrink-0 text-muted-foreground hover:text-destructive", className)}
      >
        <Flag className="h-3.5 w-3.5" />
      </button>
      {open && <ReportDialog kind={kind} id={id} open onOpenChange={setOpen} />}
    </>
  );
}

function useBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { userId: string; on: boolean }) => setBlocked({ data: v }),
    // A block changes almost everything on screen, so refresh it all.
    onSuccess: () => qc.invalidateQueries(),
    onError: (e) => toast.error(e.message),
  });
}

/** Message, report and block, on someone else's profile or conversation. */
export function PersonActions({ p, message = true }: { p: Who; message?: boolean }) {
  const block = useBlock();
  const navigate = useNavigate();
  const [reporting, setReporting] = useState(false);
  const [asking, setAsking] = useState(false);
  const { data: inbox } = useQuery({
    ...inboxQuery,
    enabled: message,
  });
  return (
    <>
      {message && inbox?.supported && (
        <button
          type="button"
          onClick={() => navigate({ to: "/mensagens/$id", params: { id: p.id } })}
          className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold"
        >
          <MessageSquare className="h-3.5 w-3.5" /> Mensagem
        </button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Mais opções sobre ${p.display_name}`}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border"
        >
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setReporting(true)}>
            <Flag className="mr-2 h-4 w-4" /> Denunciar perfil
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setAsking(true)} className="text-destructive">
            <Ban className="mr-2 h-4 w-4" /> Bloquear
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ReportDialog kind="perfil" id={p.id} open={reporting} onOpenChange={setReporting} />
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Bloquear {p.display_name}?</DialogTitle>
            <DialogDescription>
              Vocês deixam de se seguir e não veem mais publicações, comentários nem mensagens um do
              outro. A pessoa não recebe aviso. Dá para desbloquear em Privacidade.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAsking(false)}
              className="rounded-lg px-4 py-2 text-sm"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={block.isPending}
              onClick={() =>
                block.mutate(
                  { userId: p.id, on: true },
                  {
                    onSuccess: () => {
                      setAsking(false);
                      toast.success(`Você bloqueou ${p.display_name}`);
                    },
                  },
                )
              }
              className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground disabled:opacity-60"
            >
              Bloquear
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export const inboxQuery = {
  queryKey: ["inbox"],
  queryFn: () => myConversations(),
  refetchInterval: 20_000,
  staleTime: 10_000,
};

/** Whether you blocked this person, or their privacy settings hide their things from you. */
export function useProfileAccess(userId: string | null) {
  const { data } = useQuery({
    queryKey: ["profile-access", userId],
    enabled: !!userId,
    queryFn: () => profileAccess({ data: { userId: userId! } }),
  });
  return userId ? data : undefined;
}

export function UnblockButton({ p }: { p: Who }) {
  const block = useBlock();
  return (
    <button
      type="button"
      disabled={block.isPending}
      onClick={() =>
        block.mutate(
          { userId: p.id, on: false },
          { onSuccess: () => toast(`${p.display_name}: bloqueio desfeito`) },
        )
      }
      className="shrink-0 rounded-full border border-border px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
    >
      Desbloquear
    </button>
  );
}

export function BlockedNotice({ p }: { p: Who }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-16 text-center">
      <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={72} />
      <h1 className="text-xl font-bold">Você bloqueou {p.display_name}</h1>
      <UnblockButton p={p} />
      <Link to="/privacidade" className="text-sm text-muted-foreground underline">
        Ver todos os bloqueios
      </Link>
    </div>
  );
}
