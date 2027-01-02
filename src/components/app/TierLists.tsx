import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus } from "lucide-react";
import type { Kind } from "@/lib/db";
import {
  profileTierLists,
  titleTierLists,
  topSize,
  type TierFormat,
  type TierItem,
  type TierKind,
  type TierList,
  type TierRow,
} from "@/lib/tier.functions";
import { cn } from "@/lib/utils";
import { CoverArt, CoverImage } from "./bits";

export const KIND_LABEL: Record<TierKind, string> = {
  serie: "Séries",
  filme: "Filmes",
  jogo: "Jogos",
  livro: "Livros",
  personagem: "Personagens",
};
export const FORMAT_LABEL: Record<TierFormat, string> = {
  tier: "Tier list",
  top5: "Top 5",
  top10: "Top 10",
};
/** Hot to cold, always with dark text on top. */
const ROW_COLOR = [
  "oklch(0.72 0.17 25)",
  "oklch(0.8 0.14 65)",
  "oklch(0.89 0.15 98)",
  "oklch(0.83 0.15 145)",
  "oklch(0.78 0.1 235)",
  "oklch(0.77 0.11 290)",
  "oklch(0.8 0.1 340)",
  "oklch(0.82 0.01 260)",
];

function hueOf(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 360;
}

/** Picture of one item: a title's cover, a character's photo, or its name on a colour. */
export function TierPicture({ item, kind }: { item: TierItem; kind: TierKind }) {
  const [failed, setFailed] = useState(false);
  const box = "relative block aspect-[3/4] w-full overflow-hidden rounded-md";
  if (kind !== "personagem")
    return (
      <span className={box}>
        <CoverArt id={item.id} kind={kind as Kind} hue={hueOf(item.id)} />
        <CoverImage id={item.id} alt="" />
      </span>
    );
  return (
    <span className={box} style={{ background: `oklch(0.42 0.1 ${hueOf(item.id)})` }}>
      {item.image && !failed ? (
        <img
          src={item.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center p-1 text-center font-display text-2xl font-bold text-white">
          {item.name[0]}
        </span>
      )}
    </span>
  );
}

type Edit = {
  selected: string | null;
  onItem: (item: TierItem) => void;
  onDrop: (id: string, row: number, index?: number) => void;
  onLabel: (row: number, label: string) => void;
};

function Tile({
  item,
  kind,
  edit,
  row,
  index,
}: {
  item: TierItem;
  kind: TierKind;
  edit?: Edit | undefined;
  row: number;
  index: number;
}) {
  const inside = (
    <>
      <TierPicture item={item} kind={kind} />
      <span className="mt-1 line-clamp-2 text-[11px] leading-tight">{item.name}</span>
    </>
  );
  const cls = "block w-16 text-center sm:w-20";
  if (!edit)
    return kind === "personagem" ? (
      <div className={cls}>{inside}</div>
    ) : (
      <Link to="/titulo/$id" params={{ id: item.id }} className={cls}>
        {inside}
      </Link>
    );
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", item.id)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        edit.onDrop(e.dataTransfer.getData("text/plain"), row, index);
      }}
      onClick={() => edit.onItem(item)}
      aria-pressed={edit.selected === item.id}
      className={cn(
        cls,
        "cursor-grab rounded-md",
        edit.selected === item.id && "outline outline-2 outline-offset-2 outline-primary",
      )}
    >
      {inside}
    </button>
  );
}

/** The list itself, read-only or (with `edit`) as the drop area of the editor. */
export function TierBoard({
  rows,
  kind,
  format,
  edit,
}: {
  rows: TierRow[];
  kind: TierKind;
  format: TierFormat;
  edit?: Edit;
}) {
  const max = topSize(format);
  if (max) {
    const items = rows[0]?.items ?? [];
    const slots = edit ? Array.from({ length: max }, (_, i) => items[i] ?? null) : items;
    return (
      <ol className="grid gap-2 sm:grid-cols-2">
        {slots.map((item, i) => {
          const chosen = !!item && edit?.selected === item.id;
          const content = (
            <>
              <span
                className={cn(
                  "w-10 shrink-0 text-center font-display text-2xl font-extrabold",
                  i < 3 ? "text-primary" : "text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <span className="w-12 shrink-0">
                {item ? (
                  <TierPicture item={item} kind={kind} />
                ) : (
                  <span className="block aspect-[3/4] rounded-md border border-dashed border-border" />
                )}
              </span>
              <span
                className={cn("min-w-0 flex-1", item ? "font-semibold" : "text-muted-foreground")}
              >
                {item?.name ?? "Vazio"}
              </span>
            </>
          );
          const cls =
            "flex w-full items-center gap-3 rounded-xl border border-border bg-card p-2 pr-3 text-left text-sm";
          return (
            <li key={item?.id ?? `vazio-${i}`}>
              {edit ? (
                <button
                  type="button"
                  draggable={!!item}
                  onDragStart={(e) => item && e.dataTransfer.setData("text/plain", item.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    edit.onDrop(e.dataTransfer.getData("text/plain"), 0, i);
                  }}
                  onClick={() => item && edit.onItem(item)}
                  aria-pressed={chosen}
                  className={cn(cls, chosen && "border-primary bg-accent")}
                >
                  {content}
                </button>
              ) : item && kind !== "personagem" ? (
                <Link
                  to="/titulo/$id"
                  params={{ id: item.id }}
                  className={cn(cls, "hover:border-primary")}
                >
                  {content}
                </Link>
              ) : (
                <div className={cls}>{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <div className="space-y-1 overflow-hidden rounded-xl">
      {rows.map((r, i) => (
        <div
          key={i}
          onDragOver={edit ? (e) => e.preventDefault() : undefined}
          onDrop={
            edit
              ? (e) => {
                  e.preventDefault();
                  edit.onDrop(e.dataTransfer.getData("text/plain"), i);
                }
              : undefined
          }
          className={cn("flex bg-card", edit ? "min-h-14" : "min-h-24")}
        >
          <div
            className="grid w-14 shrink-0 place-items-center p-1 sm:w-20"
            style={{ background: ROW_COLOR[i], color: "oklch(0.2 0.02 260)" }}
          >
            {edit ? (
              <input
                value={r.label}
                onChange={(e) => edit.onLabel(i, e.target.value)}
                maxLength={16}
                aria-label={`Nome da faixa ${i + 1}`}
                className={cn(
                  "w-full rounded bg-transparent text-center font-display font-extrabold outline-none focus:bg-white/40",
                  r.label.length > 2 ? "text-[10px] leading-tight sm:text-xs" : "text-2xl",
                )}
              />
            ) : (
              <span
                className={cn(
                  "w-full break-words text-center font-display font-extrabold",
                  r.label.length > 2 ? "text-[10px] leading-tight sm:text-xs" : "text-2xl",
                )}
              >
                {r.label}
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-wrap content-start gap-2 p-2">
            {r.items.map((item, n) => (
              <Tile key={item.id} item={item} kind={kind} edit={edit} row={i} index={n} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function TierCard({ list, showOwner = false }: { list: TierList; showOwner?: boolean }) {
  const top = list.rows.flatMap((r) => r.items).slice(0, 4);
  return (
    <Link
      to="/tierlist/$id"
      params={{ id: list.id }}
      className="block rounded-xl border border-border bg-card p-3 transition hover:border-primary"
    >
      <div className="grid grid-cols-4 gap-1.5">
        {top.map((i) => (
          <TierPicture key={i.id} item={i} kind={list.kind} />
        ))}
      </div>
      <p className="mt-2 truncate font-semibold">{list.name}</p>
      <p className="truncate text-xs text-muted-foreground">
        {FORMAT_LABEL[list.format]}
        {list.title ? ` · Personagens de ${list.title.name}` : ` · ${KIND_LABEL[list.kind]}`}
        {showOwner && list.owner ? ` · por ${list.owner.display_name}` : ""}
      </p>
    </Link>
  );
}

const profileKey = (userId: string) => ({
  queryKey: ["tier-lists", userId],
  enabled: !!userId,
  queryFn: () => profileTierLists({ data: { userId } }),
});
/** True once the tier list tables exist in the database (see tier.functions.ts). */
export function useTierSupport(userId: string) {
  return useQuery(profileKey(userId)).data?.supported === true;
}

/** "Tier lists" tab of a profile, split into series, films, games and characters. */
export function ProfileTierLists({ userId, isMe }: { userId: string; isMe: boolean }) {
  const { data } = useQuery(profileKey(userId));
  const [kind, setKind] = useState<TierKind>("serie");
  const lists = data?.lists ?? [];
  const shown = lists.filter((l) => l.kind === kind);
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(KIND_LABEL) as TierKind[]).map((k) => {
          const n = lists.filter((l) => l.kind === k).length;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm",
                kind === k
                  ? "bg-brand font-semibold text-primary-foreground"
                  : "border border-border",
              )}
            >
              {KIND_LABEL[k]}
              {n > 0 && ` (${n})`}
            </button>
          );
        })}
        {isMe && (
          <Link
            to="/tierlist/nova"
            search={{ tipo: kind }}
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold underline underline-offset-4 sm:ml-auto"
          >
            <Plus className="h-4 w-4" /> Montar tier list
          </Link>
        )}
      </div>
      {data && shown.length === 0 && (
        <p className="mt-5 text-sm text-muted-foreground">
          {isMe
            ? "Nada aqui ainda. Monte uma tier list, um top 5 ou um top 10."
            : "Nenhuma tier list nesta categoria ainda."}
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((l) => (
          <TierCard key={l.id} list={l} />
        ))}
      </div>
    </div>
  );
}

/** Character tier lists people made about one title, with a way to make your own. */
export function TitleTierLists({ titleId }: { titleId: string }) {
  const { data } = useQuery({
    queryKey: ["tier-lists", "title", titleId],
    queryFn: () => titleTierLists({ data: { titleId } }),
  });
  if (!data?.supported) return null;
  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Tier lists de personagens</h2>
        <Link
          to="/tierlist/nova"
          search={{ tipo: "personagem", titulo: titleId }}
          className="flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
        >
          <Plus className="h-4 w-4" /> Montar a minha
        </Link>
      </div>
      {data.lists.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Ninguém montou uma ainda.</p>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.lists.map((l) => (
            <TierCard key={l.id} list={l} showOwner />
          ))}
        </div>
      )}
    </section>
  );
}
