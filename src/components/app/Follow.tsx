import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { followGraphQuery, followersListQuery, followingQuery, type Profile } from "@/lib/db";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";

/** Keys to refresh after following / unfollowing someone. */
const FOLLOW_KEYS = [
  "follow-graph",
  "profile",
  "followers-list",
  "following",
  "suggestions",
  "feed",
];

function useFollow(meId: string) {
  const qc = useQueryClient();
  const { data: graph } = useQuery(followGraphQuery(meId));
  const toggle = useMutation({
    mutationFn: async (p: Pick<Profile, "id" | "display_name">) => {
      const isFollowing = graph?.following.has(p.id) ?? false;
      const { error } = isFollowing
        ? await supabase.from("follows").delete().eq("follower_id", meId).eq("following_id", p.id)
        : await supabase.from("follows").insert({ follower_id: meId, following_id: p.id });
      if (error) throw error;
      return { p, nowFollowing: !isFollowing, followsMe: graph?.followers.has(p.id) ?? false };
    },
    onSuccess: ({ p, nowFollowing, followsMe }) => {
      FOLLOW_KEYS.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      if (nowFollowing)
        toast.success(
          followsMe ? `Agora vocês se seguem, ${p.display_name}!` : `Seguindo ${p.display_name}`,
        );
    },
    onError: (e) => toast.error(e.message),
  });
  return {
    graph,
    isFollowing: (id: string) => graph?.following.has(id) ?? false,
    followsMe: (id: string) => graph?.followers.has(id) ?? false,
    toggle,
  };
}

/** "Seguir", "Seguir de volta" (they follow you) or "Seguindo" (tap to unfollow). */
export function FollowButton({
  meId,
  p,
  size = "md",
}: {
  meId: string;
  p: Pick<Profile, "id" | "display_name">;
  size?: "sm" | "md";
}) {
  const f = useFollow(meId);
  if (p.id === meId) return null;
  const following = f.isFollowing(p.id);
  const label = following ? "Seguindo" : f.followsMe(p.id) ? "Seguir de volta" : "Seguir";
  return (
    <button
      type="button"
      disabled={f.toggle.isPending || !f.graph}
      onClick={() => f.toggle.mutate(p)}
      title={following ? "Toque para deixar de seguir" : undefined}
      className={cn(
        "shrink-0 rounded-full font-semibold disabled:opacity-60",
        size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-xs",
        following ? "border border-border text-foreground" : "bg-primary text-primary-foreground",
      )}
    >
      {f.toggle.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : label}
    </button>
  );
}

/** Small "Segue você" tag. */
export function FollowsYou({ meId, userId }: { meId: string; userId: string }) {
  const { data: graph } = useQuery(followGraphQuery(meId));
  if (userId === meId || !graph?.followers.has(userId)) return null;
  return (
    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
      Segue você
    </span>
  );
}

export type FollowTab = "seguidores" | "seguindo";

/** Followers / following of a profile, each with a follow button. */
export function FollowLists({
  userId,
  meId,
  tab: initial,
  onClose,
}: {
  userId: string;
  meId: string;
  tab: FollowTab;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<FollowTab>(initial);
  useEffect(() => setTab(initial), [initial]);
  const followers = useQuery(followersListQuery(userId));
  const following = useQuery(followingQuery(userId));
  const list = tab === "seguidores" ? followers : following;

  return (
    <div className="mt-5 max-w-xl rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {(
            [
              ["seguidores", `Seguidores${followers.data ? ` (${followers.data.length})` : ""}`],
              ["seguindo", `Seguindo${following.data ? ` (${following.data.length})` : ""}`],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs",
                tab === k ? "bg-card font-semibold shadow" : "text-muted-foreground",
              )}
            >
              {l}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {list.isLoading ? (
        <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
        </p>
      ) : !list.data?.length ? (
        <p className="py-6 text-sm text-muted-foreground">
          {tab === "seguidores"
            ? "Ninguém segue este perfil ainda."
            : "Este perfil ainda não segue ninguém."}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {list.data.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2.5">
              <Link
                to="/u/$username"
                params={{ username: u.username }}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <Avatar name={u.display_name} hue={u.avatar_hue} src={u.avatar_url} size={36} />
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <b className="truncate text-sm">{u.display_name}</b>
                    <FollowsYou meId={meId} userId={u.id} />
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    @{u.username}
                  </span>
                </span>
              </Link>
              <FollowButton meId={meId} p={u} size="sm" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
