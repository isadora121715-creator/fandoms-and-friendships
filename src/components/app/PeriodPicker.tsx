import { ChevronLeft, ChevronRight } from "lucide-react";
import { currentMonth } from "@/lib/competition";
import { isSeason, monthsOf, periodName, seasonOf, shiftPeriod } from "@/lib/rankings";
import { cn } from "@/lib/utils";

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 text-sm text-muted-foreground">{children}</p>;
}

export function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-1.5 text-sm",
        on
          ? "border-transparent bg-brand font-semibold text-primary-foreground"
          : "border-border text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Month or season (three months), with arrows up to the limits the server gave. */
export function PeriodPicker({
  period,
  limits,
  onChange,
}: {
  period: string;
  limits: { first: string; current: string } | null;
  onChange: (p: string) => void;
}) {
  const season = isSeason(period);
  // Limits of a month say nothing about a season, and the other way round.
  const known = limits && isSeason(limits.first) === season ? limits : null;
  const toMonth = () => {
    const last = monthsOf(period).at(-1)!;
    onChange(last > currentMonth() ? currentMonth() : last);
  };
  const arrow = (label: string, off: boolean, n: number, icon: React.ReactNode) => (
    <button
      type="button"
      aria-label={label}
      disabled={off}
      onClick={() => onChange(shiftPeriod(period, n))}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-border disabled:opacity-30"
    >
      {icon}
    </button>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex gap-1 rounded-md border border-border p-0.5 text-sm">
        {(["Mês", "Temporada"] as const).map((label) => {
          const on = season === (label === "Temporada");
          return (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              onClick={() => !on && (season ? toMonth() : onChange(seasonOf(period)))}
              className={cn(
                "rounded px-3 py-1",
                on ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1">
        {arrow(
          "Período anterior",
          !known || period <= known.first,
          -1,
          <ChevronLeft className="h-5 w-5" />,
        )}
        <span
          aria-live="polite"
          className="min-w-40 text-center text-sm font-semibold first-letter:uppercase"
        >
          {periodName(period)}
        </span>
        {arrow(
          "Próximo período",
          !known || period >= known.current,
          1,
          <ChevronRight className="h-5 w-5" />,
        )}
      </div>
    </div>
  );
}
