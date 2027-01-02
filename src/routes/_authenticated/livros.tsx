import { createFileRoute } from "@tanstack/react-router";
import { KindCatalog } from "@/components/app/KindCatalog";

export const Route = createFileRoute("/_authenticated/livros")({
  head: () => ({
    meta: [
      { title: "Livros — Lorebox" },
      { name: "description", content: "Monte sua estante, acompanhe leituras e avalie livros." },
      { property: "og:title", content: "Livros — Lorebox" },
      {
        property: "og:description",
        content: "Monte sua estante, acompanhe leituras e avalie livros.",
      },
    ],
  }),
  component: () => <KindCatalog kind="livro" />,
});
