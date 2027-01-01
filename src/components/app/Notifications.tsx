import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { timeAgo } from "@/lib/db";
import {
  byPeriod,
  NOTICE_GROUPS,
  NOTICE_KINDS,
  noticeLink,
  noticeText,
  type Notice,
  type NoticeGroup,
} from "@/lib/notifications";
import { myNotifications, readNotifications } from "@/lib/notifications.functions";
import { Avatar } from "./bits";

export const notificationsQuery = {
  queryKey: ["notifications"],
  queryFn: () => myNotifications(),
  refetchInterval: 60_000,
  staleTime: 20_000,
};

/** Bell of the header. It only exists once the database can hold notifications. */
export function NotificationBell({ enabled }: { enabled: boolean }) {
  const { data } = useQuery({ ...notificationsQuery, enabled });
  if (!data?.supported) return null;
  const n = data.items.filter((i) => !i.read).length;
  return (
    <Link
      to="/notificacoes"
      aria-label={n ? `Notificações, ${n} ${n === 1 ? "nova" : "novas"}` : "Notificações"}
      className="relative text-muted-foreground hover:text-foreground"
      activeProps={{ className: "text-primary" }}
    >
      <Bell className="h-5 w-5 md:h-4 md:w-4" />
      {n > 0 && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-primary" />}
    </Link>
  );
}

function NoticeRow({ n, fresh }: { n: Notice; fresh: boolean }) {
  return (
    <li>
      <Link
        {...(noticeLink(n) as { to: "/arcade" })}
        className="flex items-start gap-3 px-4 py-3 hover:bg-accent"
      >
        <Avatar
          name={n.actor.display_name}
          hue={n.actor.avatar_hue}
          size={40}
          src={n.actor.avatar_url}
        />
        <span className="min-w-0 flex-1 text-sm">
          <b>{n.actor.display_name}</b> {noticeText(n)}{" "}
          {n.about && n.kind !== "curtiu_post" && n.kind !== "comentou_post" && <b>{n.about}</b>}
          {n.about && (n.kind === "curtiu_post" || n.kind === "comentou_post") && (
            <span className="mt-0.5 line-clamp-2 block text-muted-foreground">{n.about}</span>
          )}
          <span className="block text-xs text-muted-foreground">{timeAgo(n.created_at)}</span>
        </span>
        {fresh && (
          <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-primary">
            <span className="sr-only">Nova</span>
          </span>
        )}
      </Link>
    </li>
  );
}

export function NotificationCenter() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery(notificationsQuery);
  const [group, setGroup] = useState<NoticeGroup | null>(null);
  /** What was unread on arrival keeps its mark while the page is open. */
  const fresh = useRef(new Set<string>());
  useEffect(() => {
    const ids = (data?.items ?? []).filter((n) => !n.read).map((n) => n.id);
    if (!ids.length) return;
    ids.forEach((id) => fresh.current.add(id));
    readNotifications({ data: { ids } })
      .then(() =>
        qc.setQueryData(notificationsQuery.queryKey, (d: typeof data) =>
          d ? { ...d, items: d.items.map((n) => ({ ...n, read: true })) } : d,
        ),
      )
      .catch(() => {
        /* they stay unread and are tried again on the next visit */
      });
  }, [data, qc]);
  const items = (data?.items ?? []).filter((n) => !group || NOTICE_KINDS[n.kind] === group);
  const chip = (on: boolean) =>
    `shrink-0 rounded-full px-3 py-1.5 text-sm ${on ? "bg-accent font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"}`;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Notificações</h1>
      {isLoading && <p className="mt-6 text-sm text-muted-foreground">Carregando…</p>}
      {isError && (
        <p className="mt-6 text-sm text-muted-foreground">
          Não deu para abrir suas notificações. Atualize a página para tentar de novo.
        </p>
      )}
      {data && !data.supported && (
        <p className="mt-6 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          As notificações aparecem aqui assim que o banco de dados for atualizado.
        </p>
      )}
      {data?.supported && (
        <>
          <div className="no-scrollbar mt-4 flex gap-1 overflow-x-auto">
            <button aria-pressed={!group} onClick={() => setGroup(null)} className={chip(!group)}>
              Todas
            </button>
            {NOTICE_GROUPS.map((g) => (
              <button
                key={g.k}
                aria-pressed={group === g.k}
                onClick={() => setGroup(g.k)}
                className={chip(group === g.k)}
              >
                {g.l}
              </button>
            ))}
          </div>
          {items.length === 0 && (
            <p className="mt-6 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
              {group
                ? "Nada deste tipo por enquanto."
                : "Quando alguém seguir você, curtir, comentar, convidar ou recomendar algo, aparece aqui."}
            </p>
          )}
          {byPeriod(items).map((p) => (
            <section key={p.name} className="mt-6">
              <h2 className="text-sm font-bold">{p.name}</h2>
              <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {p.items.map((n) => (
                  <NoticeRow key={n.id} n={n} fresh={!n.read || fresh.current.has(n.id)} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
