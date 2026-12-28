import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { ACTIVITY_GROUPS, type ActivitySettings } from "@/lib/activity";
import { myActivitySettings, updateActivitySettings } from "@/lib/activity.functions";

function Row({
  name,
  help,
  checked,
  disabled,
  onChange,
}: {
  name: string;
  help: string;
  checked: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-4">
      <span>
        <span className="font-semibold">{name}</span>
        <span className="block text-sm text-muted-foreground">{help}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 shrink-0 accent-[var(--color-primary)]"
      />
    </label>
  );
}

/** What Lorebox may tell in the feed on the person's behalf. */
export function ActivityPrivacy() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["activity-settings"],
    queryFn: () => myActivitySettings(),
  });
  const save = useMutation({
    mutationFn: (s: ActivitySettings) => updateActivitySettings({ data: s }),
    onSuccess: () => {
      toast.success("Preferências do feed salvas");
      void qc.invalidateQueries({ queryKey: ["feed"] });
      return qc.invalidateQueries({ queryKey: ["activity-settings"] });
    },
    onError: (e) => toast.error(e.message),
  });
  // The section only exists after loading, so the browser can't jump to it by itself.
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (data?.supported && window.location.hash === "#atividades")
      section.current?.scrollIntoView();
  }, [data?.supported]);
  if (!data?.supported) return null;
  const value = save.isPending ? save.variables : data.settings;
  return (
    <section ref={section} id="atividades" className="mt-8 scroll-mt-20">
      <h2 className="font-bold">Atividades no feed</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        O Lorebox conta no feed o que você faz, para as mesmas pessoas que podem ver sua biblioteca.
        O que você desligar some na hora, inclusive o que já apareceu.
      </p>
      <div className="mt-3 divide-y divide-border rounded-xl border border-border bg-card px-4">
        {ACTIVITY_GROUPS.map((g) => (
          <Row
            key={g.id}
            name={g.name}
            help={g.help}
            checked={!value.hidden.includes(g.id)}
            disabled={save.isPending}
            onChange={(on) =>
              save.mutate({
                ...value,
                hidden: on ? value.hidden.filter((x) => x !== g.id) : [...value.hidden, g.id],
              })
            }
          />
        ))}
        <Row
          name="Mostrar a nota dos episódios"
          help="Desligado, o feed diz que você avaliou o episódio, mas não a nota."
          checked={value.episode_rating}
          disabled={save.isPending || value.hidden.includes("episodios")}
          onChange={(on) => save.mutate({ ...value, episode_rating: on })}
        />
      </div>
    </section>
  );
}
