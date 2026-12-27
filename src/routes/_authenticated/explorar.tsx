import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/app/Shell";
import { Locadora } from "@/components/app/Locadora";

export const Route = createFileRoute("/_authenticated/explorar")({
  head: () => ({
    meta: [
      { title: "Locadora — Lorebox" },
      { name: "description", content: "Busque jogos, séries, filmes e pessoas." },
      { property: "og:title", content: "Locadora — Lorebox" },
      { property: "og:description", content: "Busque jogos, séries, filmes e pessoas." },
    ],
  }),
  component: Explore,
});

function Explore() {
  return (
    <Shell>
      <Locadora />
    </Shell>
  );
}
