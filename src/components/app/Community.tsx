import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { communityNumbers, type CommunityNumbers } from "@/lib/community.functions";
import { meQuery, type Profile } from "@/lib/db";

export const communityNumbersQuery = {
  queryKey: ["communities"],
  queryFn: () => communityNumbers(),
  staleTime: 60_000,
};

/** Following a community is having its genre among the favorites. */
export function FollowCommunity({ name, me }: { name: string; me: Profile }) {
  const qc = useQueryClient();
  const on = me.genres.includes(name);
  const m = useMutation({
    mutationFn: async () => {
      const genres = on ? me.genres.filter((g) => g !== name) : [...me.genres, name];
      const { error } = await supabase.from("profiles").update({ genres }).eq("id", me.id);
      if (error) throw error;
      return genres;
    },
    onSuccess: async (genres) => {
      qc.setQueryData(meQuery.queryKey, (p) => (p ? { ...p, genres } : p));
      qc.setQueryData(communityNumbersQuery.queryKey, (n: CommunityNumbers | undefined) =>
        n
          ? {
              ...n,
              members: {
                ...n.members,
                [name]: Math.max((n.members[name] ?? 0) + (on ? -1 : 1), 0),
              },
            }
          : n,
      );
      toast.success(on ? `Você deixou de acompanhar ${name}` : `Você acompanha ${name}`);
      await qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Deixar de acompanhar ${name}` : `Acompanhar ${name}`}
      disabled={m.isPending}
      onClick={() => m.mutate()}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold disabled:opacity-60 ${on ? "border border-border" : "bg-brand text-primary-foreground"}`}
    >
      {on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      {on ? "Acompanhando" : "Acompanhar"}
    </button>
  );
}

const count = (n: number, one: string, many: string) =>
  `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;

/** "12 membros · 3 discussões · 40 títulos" */
export function CommunityCounts({ name, titles }: { name: string; titles: number }) {
  const { data } = useQuery(communityNumbersQuery);
  return (
    <>
      {data &&
        `${count(data.members[name] ?? 0, "membro", "membros")} · ${count(data.discussions[name] ?? 0, "discussão", "discussões")} · `}
      {count(titles, "título", "títulos")}
    </>
  );
}
