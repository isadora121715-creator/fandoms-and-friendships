import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/app/Shell";
import { Avatar } from "@/components/app/bits";
import { ActivityPrivacy } from "@/components/app/ActivityPrivacy";
import { UnblockButton } from "@/components/app/Safety";
import type { Audience, Privacy } from "@/lib/people-db";
import { safetyState, updatePrivacy } from "@/lib/safety.functions";

export const Route = createFileRoute("/_authenticated/privacidade")({
  head: () => ({
    meta: [
      { title: "Privacidade — Lorebox" },
      { name: "description", content: "Escolha quem vê seu perfil e fala com você." },
      { property: "og:title", content: "Privacidade — Lorebox" },
      { property: "og:description", content: "Escolha quem vê seu perfil e fala com você." },
    ],
  }),
  component: PrivacyPage,
});

const AUDIENCE: { k: Audience; l: string }[] = [
  { k: "todos", l: "Todo mundo" },
  { k: "sigo", l: "Quem eu sigo" },
  { k: "ninguem", l: "Ninguém" },
];
const QUESTIONS: {
  k: "profile_visibility" | "dm_from" | "group_add";
  l: string;
  help: string;
  nobody?: string;
}[] = [
  {
    k: "profile_visibility",
    l: "Quem vê sua biblioteca, publicações e listas",
    help: "Seu nome, foto e bio continuam visíveis para quem usa o Lorebox.",
    nobody: "Só eu",
  },
  {
    k: "dm_from",
    l: "Quem pode mandar mensagem direta",
    help: "Se você escrever primeiro, a pessoa pode responder. Em “Ninguém”, você também não envia.",
  },
  { k: "group_add", l: "Quem pode colocar você em clubes", help: "Vale para clubes novos." },
];

function PrivacyPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["safety"],
    queryFn: () => safetyState(),
  });
  const save = useMutation({
    mutationFn: (p: Privacy) => updatePrivacy({ data: p }),
    onSuccess: () => {
      toast.success("Privacidade atualizada");
      return qc.invalidateQueries({ queryKey: ["safety"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const value = save.isPending ? save.variables : data?.privacy;

  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">Privacidade e segurança</h1>
        {isLoading && (
          <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
          </p>
        )}
        {isError && (
          <p className="mt-8 text-sm text-muted-foreground">
            Não deu para abrir suas configurações. Atualize a página para tentar de novo.
          </p>
        )}
        {data?.moderator && (
          <Link
            to="/moderacao"
            className="mt-5 block rounded-xl border border-primary bg-accent p-4 text-sm font-semibold"
          >
            Abrir a moderação
          </Link>
        )}
        {data && !data.supported && (
          <p className="mt-6 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
            As opções de privacidade aparecem aqui assim que o banco de dados for atualizado. O
            bloqueio e a denúncia já funcionam.
          </p>
        )}
        {data?.supported && value && (
          <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-card px-4">
            {QUESTIONS.map((q) => (
              <fieldset key={q.k} className="py-4">
                <legend className="float-left w-full font-semibold">{q.l}</legend>
                <p className="clear-both text-sm text-muted-foreground">{q.help}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {AUDIENCE.map((a) => (
                    <button
                      key={a.k}
                      type="button"
                      aria-pressed={value[q.k] === a.k}
                      disabled={save.isPending}
                      onClick={() => save.mutate({ ...value, [q.k]: a.k })}
                      className={`rounded-md px-3 py-1.5 text-sm ${value[q.k] === a.k ? "bg-brand font-semibold text-primary-foreground" : "border border-border"}`}
                    >
                      {a.k === "ninguem" ? (q.nobody ?? a.l) : a.l}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="flex items-center justify-between gap-4 py-4">
              <span>
                <span className="font-semibold">Aparecer em Descobrir e nas sugestões</span>
                <span className="block text-sm text-muted-foreground">
                  Desligado, só acha você quem pesquisar seu nome, e a página Descobrir também não
                  mostra pessoas para você.
                </span>
              </span>
              <input
                type="checkbox"
                checked={value.discoverable}
                disabled={save.isPending}
                onChange={(e) => save.mutate({ ...value, discoverable: e.target.checked })}
                className="h-5 w-5 shrink-0 accent-[var(--color-primary)]"
              />
            </label>
          </div>
        )}
        <ActivityPrivacy />
        {data && (
          <section className="mt-8">
            <h2 className="font-bold">Pessoas bloqueadas</h2>
            {data.blocked.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Ninguém por aqui. Para bloquear alguém, abra o perfil da pessoa e toque nos três
                pontinhos.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {data.blocked.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={36} />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm">{p.display_name}</b>
                      <span className="block truncate text-xs text-muted-foreground">
                        @{p.username}
                      </span>
                    </span>
                    <UnblockButton p={p} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </Shell>
  );
}
