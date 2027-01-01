import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Shell } from "@/components/app/Shell";
import { PostCard } from "@/components/app/PostCard";
import { meQuery, postQuery } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/publicacao/$id")({
  head: () => ({
    meta: [
      { title: "Publicação — Lorebox" },
      { name: "description", content: "Uma publicação e seus comentários." },
      { property: "og:title", content: "Publicação — Lorebox" },
      { property: "og:description", content: "Uma publicação e seus comentários." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: PostPage,
});

function PostPage() {
  const { id } = Route.useParams();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: post, isLoading } = useQuery(postQuery(id));
  return (
    <Shell>
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          to="/feed"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Feed
        </Link>
        {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
        {!isLoading && !post && (
          <p className="py-16 text-center text-muted-foreground">
            Esta publicação não está mais disponível.
          </p>
        )}
        {post && <PostCard p={post} meId={me.id} startOpen />}
      </div>
    </Shell>
  );
}
