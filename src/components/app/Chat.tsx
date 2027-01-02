import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Film, Loader2, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { matchByName, useImportTitle, useNewTitles } from "./useTitleFinder";
import { kindLabel, timeAgo, titlesQuery, type Kind } from "@/lib/db";
import type { GroupMessage } from "@/lib/groups.functions";
import { cn } from "@/lib/utils";
import { Avatar, Poster } from "./bits";
import { ReportButton } from "./Safety";

/** Bubbles of a conversation (group or direct), newest at the bottom. */
export function ChatMessages({
  messages,
  meId,
  canDeleteAll = false,
  remove,
  onDeleted,
  reportKind,
  showNames = true,
  empty,
}: {
  messages: GroupMessage[];
  meId: string;
  canDeleteAll?: boolean;
  remove: (id: string) => Promise<unknown>;
  onDeleted: () => void;
  reportKind: "grupo" | "mensagem";
  showNames?: boolean;
  empty: string;
}) {
  const end = useRef<HTMLDivElement>(null);
  const lastId = messages[messages.length - 1]?.id;
  // Braces matter: newer browsers return a promise here, which React would take for a cleanup.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [lastId]);
  const del = useMutation({
    mutationFn: remove,
    onSuccess: onDeleted,
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mt-4 min-h-[45vh] space-y-3 pb-4">
      {messages.length === 0 && (
        <p className="py-12 text-center text-sm text-muted-foreground">{empty}</p>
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
              {!mine && showNames && (
                <p className="mb-0.5 text-xs font-semibold">{u?.display_name}</p>
              )}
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
                {(mine || canDeleteAll) && (
                  <button
                    type="button"
                    onClick={() => del.mutate(m.id)}
                    aria-label="Apagar mensagem"
                    className="transition hover:text-destructive focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
                {!mine && (
                  <ReportButton
                    kind={reportKind}
                    id={m.id}
                    className="focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                  />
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

/** Text box with an optional title to recommend. */
export function ChatComposer({
  send: deliver,
  onSent,
  placeholder,
  draft,
}: {
  send: (m: { body: string; titleId: string | null }) => Promise<unknown>;
  onSent: () => void;
  placeholder: string;
  /** What the box starts with. Nothing is sent until the person sends it. */
  draft?: { text: string; title: { id: string; name: string } } | undefined;
}) {
  const [text, setText] = useState(draft?.text ?? "");
  const [title, setTitle] = useState<{ id: string; name: string } | null>(draft?.title ?? null);
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");
  const { data: titles } = useQuery({ ...titlesQuery, enabled: picking });
  const results = q.trim().length < 2 ? [] : matchByName(titles ?? [], q).slice(0, 8);
  const { found, searching } = useNewTitles(q, undefined, picking);
  const choose = (t: { id: string; name: string }) => {
    setTitle({ id: t.id, name: t.name });
    setPicking(false);
    setQ("");
  };
  const { add, adding } = useImportTitle(choose);
  const send = useMutation({
    mutationFn: () =>
      deliver({
        body: text.trim() || (title ? `Indico: ${title.name}` : ""),
        titleId: title?.id ?? null,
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
            placeholder="Buscar jogo, série, filme ou livro para indicar"
            className="w-full rounded-md border border-input bg-muted px-3 py-1.5 text-sm outline-none focus:border-primary"
          />
          <div className="mt-1 max-h-48 overflow-y-auto">
            {results.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={!!adding}
                onClick={() => choose(t)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
              >
                <span className="text-xs text-muted-foreground">{kindLabel[t.kind as Kind]}</span>
                {t.name}
              </button>
            ))}
            {found.map((r) => (
              <button
                key={r.pageTitle}
                type="button"
                disabled={!!adding}
                onClick={() => add(r)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-60"
              >
                <span className="text-xs text-muted-foreground">{kindLabel[r.kind]}</span>
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                {adding === r.pageTitle && <Loader2 className="h-4 w-4 animate-spin" />}
              </button>
            ))}
            {searching && (
              <p className="px-2 py-1.5 text-xs text-muted-foreground">Procurando mais títulos…</p>
            )}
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
          rows={draft ? 3 : 1}
          maxLength={2000}
          placeholder={placeholder}
          aria-label={placeholder}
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
