import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, ChevronDown, CreditCard } from "lucide-react";
import type { Profile } from "@/lib/db";
import { levelOf, MAX_LEVEL, RANKS } from "@/lib/membership";
import { membership } from "@/lib/membership.functions";
import { cn } from "@/lib/utils";

const number = (n: number) => n.toLocaleString("pt-BR", { useGrouping: true });
const pct = (part: number) => `${Math.floor(part * 100)}%`;

/** Carteirinha da Locadora: level, title and experience, dressed as a rental store card. */
export function MemberCard({ p, isMe }: { p: Profile; isMe: boolean }) {
  const { data } = useQuery({
    queryKey: ["membership", p.id],
    queryFn: () => membership({ data: { userId: p.id } }),
  });
  const [open, setOpen] = useState(false);
  if (!data) return null;
  const { level, rank, missing, progress } = levelOf(data.xp);
  return (
    <section aria-label="Carteirinha da locadora" className="mt-6 max-w-2xl">
      <div
        className="rounded-2xl border bg-[#18243f] p-5 text-white"
        style={{ borderColor: rank.color }}
      >
        <div className="flex items-start justify-between" style={{ color: rank.color }}>
          <p className="font-display text-2xl font-bold leading-none">lorebox</p>
          <CreditCard className="h-6 w-6" aria-hidden />
        </div>
        <p className="mt-2 text-sm text-white/75">Carteirinha da locadora</p>
        <div className="mt-4 flex items-center gap-4">
          <span
            className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl text-3xl font-bold"
            style={{ background: `oklch(0.5 0.13 ${p.avatar_hue})` }}
          >
            {p.avatar_url ? (
              <img
                src={p.avatar_url}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              p.display_name.slice(0, 1).toUpperCase()
            )}
          </span>
          <div className="min-w-0">
            <p className="line-clamp-2 text-lg font-bold leading-tight">{p.display_name}</p>
            <p className="mt-1" style={{ color: rank.color }}>
              {rank.title} · Nível {level}
            </p>
          </div>
        </div>
        <dl className="mt-5 flex justify-between gap-3 border-t border-white/20 pt-4 text-sm">
          {(
            [
              ["Membro desde", new Date(p.created_at).getFullYear()],
              ["Experiência", `${number(data.xp)} XP`],
              ["Categoria", rank.category],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-white/75">{label}</dt>
              <dd className="text-base font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <div
          role="progressbar"
          aria-label="Progresso até o próximo nível"
          aria-valuenow={Math.floor(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-4 h-2 overflow-hidden rounded-full bg-white/15"
        >
          <div
            className="h-full rounded-full"
            style={{ width: pct(progress), background: rank.color }}
          />
        </div>
        {isMe && (
          <p className="mt-2 text-sm text-white/75">
            {missing === null
              ? "Você chegou ao nível máximo."
              : `Faltam ${number(missing)} XP para o nível ${level + 1}.`}
          </p>
        )}
      </div>

      {data.details && (
        <>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="mt-3 flex items-center gap-1 text-sm font-semibold hover:underline"
          >
            Desafios e como ganhar XP
            <ChevronDown className={cn("h-4 w-4", open && "rotate-180")} aria-hidden />
          </button>
          {open && (
            <div className="mt-3 space-y-7 rounded-xl border border-border bg-card p-4 text-sm">
              <div>
                <h3 className="font-bold">Desafios</h3>
                <ul className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                  {data.details.challenges.map((c) => {
                    const won = c.n >= c.target;
                    return (
                      <li key={c.name}>
                        <div className="flex items-baseline justify-between gap-3">
                          <b className="flex items-center gap-1.5">
                            {won && <Check className="h-4 w-4 shrink-0 self-center" aria-hidden />}
                            {c.name}
                          </b>
                          <span className="whitespace-nowrap text-muted-foreground">{c.xp} XP</span>
                        </div>
                        <p className="text-muted-foreground">
                          {c.goal} · {won ? "concluído" : `${c.n} de ${c.target}`}
                        </p>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: pct(c.n / c.target) }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <h3 className="font-bold">De onde vem sua experiência</h3>
                <ul className="mt-2 divide-y divide-border">
                  {data.details.sources.map((s) => (
                    <li key={s.label} className="flex justify-between gap-3 py-2">
                      <span>
                        {s.label} <span className="text-muted-foreground">({s.each})</span>
                      </span>
                      <span className="whitespace-nowrap text-right">
                        <span className="text-muted-foreground">{number(s.n)} · </span>
                        <b>{number(s.xp)} XP</b>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-muted-foreground">
                  Por dia contam até 3 listas, 3 tier lists, 5 resenhas, 5 publicações e 10
                  comentários. Se você apagar algo, o XP dele sai junto.
                </p>
              </div>
              <div>
                <h3 className="font-bold">Níveis</h3>
                <ul className="mt-2 divide-y divide-border">
                  {RANKS.map((r, i) => (
                    <li
                      key={r.title}
                      aria-current={r === rank || undefined}
                      className={cn("flex justify-between gap-3 py-2", r === rank && "font-bold")}
                    >
                      <span>
                        {r.title} · {r.category}
                      </span>
                      <span className="whitespace-nowrap text-muted-foreground">
                        {r.from}–{(RANKS[i + 1]?.from ?? MAX_LEVEL + 1) - 1}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
