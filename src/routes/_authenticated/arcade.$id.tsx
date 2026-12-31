import { createFileRoute } from "@tanstack/react-router";
import { ArcadeRound } from "@/components/app/ArcadeRound";
import { Shell } from "@/components/app/Shell";
import { meQuery } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/arcade/$id")({
  head: () => ({
    meta: [
      { title: "Lorebox Arcade" },
      { name: "description", content: "Minijogos geek para jogar sozinho ou com amigos." },
      { property: "og:title", content: "Lorebox Arcade" },
      { property: "og:description", content: "Minijogos geek para jogar sozinho ou com amigos." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return (
    <Shell>
      <ArcadeRound key={id} id={id} />
    </Shell>
  );
}
