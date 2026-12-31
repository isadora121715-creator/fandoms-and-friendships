import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Arcade } from "@/components/app/Arcade";
import { Shell } from "@/components/app/Shell";
import { meQuery } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/arcade/")({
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
  const { data: me } = useSuspenseQuery(meQuery);
  return (
    <Shell>
      <Arcade meId={me.id} />
    </Shell>
  );
}
