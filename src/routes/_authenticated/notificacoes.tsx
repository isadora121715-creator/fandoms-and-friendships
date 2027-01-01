import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/app/Shell";
import { NotificationCenter } from "@/components/app/Notifications";

export const Route = createFileRoute("/_authenticated/notificacoes")({
  head: () => ({
    meta: [
      { title: "Notificações — Lorebox" },
      { name: "description", content: "Interações, convites e recomendações para você." },
      { property: "og:title", content: "Notificações — Lorebox" },
      { property: "og:description", content: "Interações, convites e recomendações para você." },
    ],
  }),
  component: () => (
    <Shell>
      <NotificationCenter />
    </Shell>
  ),
});
