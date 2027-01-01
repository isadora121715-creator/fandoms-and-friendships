import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { EyeOff, Film, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { answerTo } from "@/lib/questions";
import { libraryQuery, type Profile, type Title } from "@/lib/db";
import { Avatar } from "./bits";
import { TitleSearch } from "./TitleSearch";
import { Cover } from "./Universe";

export function Composer({
  me,
  titleOptions,
  placeholder = "O que você está jogando ou assistindo?",
  question = null,
  onAnswered,
}: {
  me: Profile;
  titleOptions?: Title[];
  placeholder?: string;
  /** Community question being answered: it opens the post. */
  question?: string | null;
  onAnswered?: () => void;
}) {
  const qc = useQueryClient();
  const { data: lib } = useQuery(libraryQuery(me.id));
  const [body, setBody] = useState("");
  const [title, setTitle] = useState<Title | null>(null);
  const [searching, setSearching] = useState(false);
  const [spoiler, setSpoiler] = useState(false);
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("posts").insert({
        user_id: me.id,
        body: question ? answerTo(question, body) : body.trim(),
        title_id: title?.id ?? null,
        spoiler,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      setTitle(null);
      setSearching(false);
      setSpoiler(false);
      onAnswered?.();
      qc.invalidateQueries({ queryKey: ["feed"] });
      toast.success("Publicado!");
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (body.trim()) m.mutate();
      }}
      className="rounded-xl border border-border bg-card p-4"
    >
      {question && (
        <p className="mb-3 flex items-start justify-between gap-3 rounded-lg bg-accent px-3 py-2 text-sm font-semibold">
          {question}
          <button type="button" onClick={onAnswered} aria-label="Não responder à pergunta">
            <X className="mt-0.5 h-4 w-4 text-muted-foreground" />
          </button>
        </p>
      )}
      <div className="flex gap-3">
        <Avatar name={me.display_name} hue={me.avatar_hue} src={me.avatar_url} />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={question ? 1800 : 2000}
          placeholder={question ? "Sua resposta" : placeholder}
          aria-label={question ? "Sua resposta" : placeholder}
          className="min-h-16 flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3 text-sm text-muted-foreground">
        {title ? (
          <span className="flex min-w-0 max-w-full items-center gap-2 rounded-md bg-accent p-1 pr-2 text-foreground">
            <Cover t={title} className="w-7 shrink-0 !rounded" />
            <span className="truncate font-semibold">{title.name}</span>
            <button
              type="button"
              onClick={() => setTitle(null)}
              aria-label={`Tirar ${title.name} da publicação`}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </span>
        ) : (
          <button
            type="button"
            aria-expanded={searching}
            onClick={() => setSearching(!searching)}
            className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold text-foreground hover:border-primary"
          >
            <Film className="h-3.5 w-3.5" />
            Marcar título
          </button>
        )}
        <button
          type="button"
          onClick={() => setSpoiler(!spoiler)}
          className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${spoiler ? "border-primary text-primary" : "border-border"}`}
        >
          <EyeOff className="h-3 w-3" />
          Spoiler
        </button>
        <button
          disabled={!body.trim() || m.isPending}
          className="ml-auto rounded-lg bg-brand px-4 py-1.5 font-semibold text-primary-foreground disabled:opacity-50"
        >
          Publicar
        </button>
      </div>
      {searching && !title && (
        <TitleSearch
          lib={lib ?? []}
          options={titleOptions}
          onPick={(t) => {
            setTitle(t);
            setSearching(false);
          }}
          onClose={() => setSearching(false)}
        />
      )}
    </form>
  );
}
