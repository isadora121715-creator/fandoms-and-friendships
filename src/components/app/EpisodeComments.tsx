import { useState } from "react";
import { EyeOff, Loader2, MessageCircle, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { timeAgo } from "@/lib/db";
import { MAX_COMMENT, type EpisodeComment, type useCommentActions } from "@/lib/episodeComments";
import { Avatar } from "./bits";
import { ReportButton } from "./Safety";

/**
 * Comments of one episode. If you haven't marked the episode as watched yet, they stay hidden
 * behind a spoiler warning until you choose to see them.
 */
export function EpisodeComments({
  season,
  episode,
  watched,
  userId,
  comments,
  actions,
}: {
  season: number;
  episode: number;
  watched: boolean;
  userId: string;
  comments: EpisodeComment[];
  actions: ReturnType<typeof useCommentActions>;
}) {
  const [reveal, setReveal] = useState(false);
  const [text, setText] = useState("");
  const show = watched || reveal;

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    actions.add.mutate(
      { season, episode, body: text },
      {
        onSuccess: () => {
          setText("");
          setReveal(true);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  }

  return (
    <div className="border-t border-border bg-muted/40 px-3 pb-4 pt-3 sm:pl-[7.75rem]">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <MessageCircle className="h-3.5 w-3.5" />
        Comentários{comments.length ? ` (${comments.length})` : ""}
      </p>

      {comments.length > 0 && !show ? (
        <button
          type="button"
          onClick={() => setReveal(true)}
          className="mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed border-primary/50 bg-card/60 p-3 text-left text-sm"
        >
          <EyeOff className="h-4 w-4 shrink-0 text-primary" />
          Você ainda não marcou este episódio como assistido. Mostrar comentários (podem ter
          spoilers)
        </button>
      ) : (
        comments.length > 0 && (
          <ul className="mt-2 space-y-3">
            {comments.map((c) => {
              const u = c.profiles;
              return (
                <li key={c.id} className="flex gap-2.5">
                  <Avatar
                    name={u?.display_name ?? "?"}
                    hue={u?.avatar_hue ?? 270}
                    src={u?.avatar_url}
                    size={28}
                  />
                  <div className="min-w-0 flex-1 rounded-lg bg-card px-3 py-2">
                    <p className="flex items-center gap-2 text-xs">
                      <b>{u?.display_name ?? "Alguém"}</b>
                      <span className="text-muted-foreground">{timeAgo(c.created_at)}</span>
                      {c.user_id === userId && (
                        <button
                          type="button"
                          onClick={() =>
                            actions.remove.mutate(c.id, {
                              onError: (err) => toast.error(err.message),
                            })
                          }
                          aria-label="Apagar comentário"
                          className="ml-auto text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {c.user_id !== userId && (
                        <ReportButton kind="episodio" id={c.id} className="ml-auto" />
                      )}
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm">{c.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}

      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_COMMENT}
          placeholder={`Comente o T${season} · E${episode}…`}
          className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-primary"
        />
        <button
          disabled={!text.trim() || actions.add.isPending}
          aria-label="Enviar comentário"
          className="grid h-8 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground disabled:opacity-50"
        >
          {actions.add.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </form>
    </div>
  );
}
