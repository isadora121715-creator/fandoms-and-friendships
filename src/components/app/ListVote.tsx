import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { LIST_TITLES } from "@/lib/rankings";
import { listVotes, voteList } from "@/lib/rankings.functions";
import { cn } from "@/lib/utils";

/** Vote for a public list, for the "Lista mais votada" of the competition. */
export function ListVote({ listId }: { listId: string }) {
  const qc = useQueryClient();
  const key = ["list-votes", listId];
  const { data } = useQuery({
    queryKey: key,
    queryFn: () => listVotes({ data: { listId } }),
  });
  const vote = useMutation({
    mutationFn: (on: boolean) => voteList({ data: { listId, on } }),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: key }),
        qc.invalidateQueries({ queryKey: ["rankings"] }),
      ]),
    onError: (e: Error) => toast.error(e.message),
  });
  if (!data) return null;
  const count = `${data.votes} ${data.votes === 1 ? "voto" : "votos"}`;
  if (data.can !== "sim" && !data.mine)
    return (
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <ThumbsUp className="h-4 w-4" /> {count}
        {data.can === "curta" && ` · abre com ${LIST_TITLES} títulos`}
      </span>
    );
  return (
    <button
      type="button"
      aria-pressed={data.mine}
      disabled={vote.isPending}
      onClick={() => vote.mutate(!data.mine)}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold disabled:opacity-50",
        data.mine ? "border-primary bg-primary/10" : "border-border",
      )}
    >
      <ThumbsUp className={cn("h-4 w-4", data.mine && "fill-current text-primary")} />
      {data.mine ? "Votei" : "Votar"} · {count}
    </button>
  );
}
