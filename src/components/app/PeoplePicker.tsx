import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { followingQuery } from "@/lib/db";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";

/** Pick people from the ones you follow (optionally hiding some, e.g. current group members). */
export function PeoplePicker({
  meId,
  selected,
  onChange,
  exclude = [],
}: {
  meId: string;
  selected: string[];
  onChange: (ids: string[]) => void;
  exclude?: string[];
}) {
  const { data: following, isLoading } = useQuery(followingQuery(meId));
  const [q, setQ] = useState("");
  const people = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return (following ?? [])
      .filter((p) => p && !exclude.includes(p.id))
      .filter(
        (p) =>
          !ql || p.display_name.toLowerCase().includes(ql) || p.username.toLowerCase().includes(ql),
      );
  }, [following, q, exclude]);

  if (isLoading) return <p className="py-4 text-sm text-muted-foreground">Carregando…</p>;
  if (!following?.length)
    return (
      <p className="py-4 text-sm text-muted-foreground">
        Você ainda não segue ninguém. Encontre pessoas em{" "}
        <Link to="/descobrir" className="text-primary">
          Descobrir
        </Link>
        .
      </p>
    );

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <div>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar entre quem você segue"
          className="w-full rounded-md border border-input bg-muted py-1.5 pl-8 pr-2 text-sm outline-none focus:border-primary"
        />
      </div>
      <ul className="mt-2 max-h-64 divide-y divide-border overflow-y-auto">
        {people.map((p) => {
          const on = selected.includes(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => toggle(p.id)}
                aria-pressed={on}
                className="flex w-full items-center gap-3 py-2 text-left"
              >
                <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={32} />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{p.display_name}</b>
                  <span className="block truncate text-xs text-muted-foreground">
                    @{p.username}
                  </span>
                </span>
                <span
                  className={cn(
                    "grid h-6 w-6 place-items-center rounded-full border-2",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                </span>
              </button>
            </li>
          );
        })}
        {people.length === 0 && (
          <li className="py-3 text-sm text-muted-foreground">Ninguém encontrado.</li>
        )}
      </ul>
    </div>
  );
}

/** Round group avatar: coloured circle with the group's initial. */
export function GroupAvatar({
  name,
  hue,
  size = 44,
}: {
  name: string;
  hue: number;
  size?: number;
}) {
  return (
    <div
      className="grid shrink-0 place-items-center rounded-2xl font-display font-extrabold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `linear-gradient(135deg, oklch(0.62 0.17 ${hue}), oklch(0.42 0.13 ${hue + 50}))`,
      }}
    >
      {name.trim()[0]?.toUpperCase() ?? "G"}
    </div>
  );
}
