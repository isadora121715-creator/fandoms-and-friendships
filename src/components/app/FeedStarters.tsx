import { useQuery } from "@tanstack/react-query";
import { MessageCircleQuestion } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { suggestedLists } from "@/lib/lists.functions";
import { answerTo } from "@/lib/questions";
import { ListCard } from "./Lists";

/** The question of the day. Answers are ordinary posts that open with it. */
export function QuestionCard({
  question,
  answering,
  onAnswer,
}: {
  question: string;
  answering: boolean;
  onAnswer: () => void;
}) {
  const { data: answers } = useQuery({
    queryKey: ["feed", "answers", question],
    staleTime: 60_000,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .like("body", `${answerTo(question, "")}%`);
      if (error) throw error;
      return count ?? 0;
    },
  });
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="flex items-center gap-2 text-sm text-muted-foreground">
        <MessageCircleQuestion className="h-4 w-4 text-primary" />
        Pergunta da comunidade
      </h3>
      <p className="mt-2 text-lg font-bold leading-snug">{question}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          disabled={answering}
          onClick={onAnswer}
          className="rounded-lg bg-brand px-4 py-1.5 font-semibold text-primary-foreground disabled:opacity-50"
        >
          Responder
        </button>
        {answers !== undefined && (
          <span className="text-muted-foreground">
            {answers === 0
              ? "Ninguém respondeu ainda."
              : `${answers} ${answers === 1 ? "resposta" : "respostas"} no feed`}
          </span>
        )}
      </div>
    </section>
  );
}

/** Public lists of other people, the closest to the person's taste first. */
export function SuggestedLists() {
  const { data } = useQuery({
    queryKey: ["suggested-lists"],
    staleTime: 5 * 60_000,
    queryFn: () => suggestedLists(),
  });
  if (!data?.length) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="font-bold">Listas para explorar</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {data.map((l) => (
          <ListCard key={l.id} list={l} showOwner />
        ))}
      </div>
    </section>
  );
}
