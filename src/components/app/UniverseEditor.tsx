import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, Loader2, Plus, Search, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { medalName, monthName } from "@/lib/competition";
import { kindLabel, titlesQuery, type Kind, type LibEntry, type Title } from "@/lib/db";
import { findCharacters } from "@/lib/lookup";
import {
  MAX_CHARACTERS,
  MAX_FANDOMS,
  MAX_MEDALS,
  PLATFORMS,
  SHELVES,
  THEMES,
  type OwnedMedal,
  type ProfileStyle,
  type ThemeId,
} from "@/lib/universe";
import { saveUniverse } from "@/lib/universe.functions";
import { cn } from "@/lib/utils";
import { MedalIcon, metalName } from "./Medals";
import { ThemeScene } from "./ThemeScene";
import { CharacterFace, Cover } from "./Universe";

/** Shrinks a picked banner photo to at most 1600px, as JPEG. */
async function bannerImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error("Não foi possível abrir essa imagem.");
    });
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const toggled = <T,>(list: readonly T[], item: T): T[] =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-t border-border pt-4 first:border-t-0 first:pt-0">
      <legend className="float-left w-full font-bold">{title}</legend>
      <div className="clear-both">
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        <div className="pt-3">{children}</div>
      </div>
    </fieldset>
  );
}

function Chip({
  on,
  onClick,
  disabled,
  children,
}: {
  on: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm disabled:opacity-40",
        on ? "border-primary bg-primary/15 font-semibold" : "border-border hover:border-primary",
      )}
    >
      {on && <Check className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </button>
  );
}

function ThemeOption({
  id,
  name,
  on,
  onClick,
}: {
  id: ThemeId;
  name: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "overflow-hidden rounded-lg border-2 text-left",
        on ? "border-primary" : "border-border hover:border-primary/60",
      )}
    >
      <ThemeScene theme={id} className="block h-20 w-full" />
      <span className="flex items-center gap-1 px-2 py-1.5 text-sm font-semibold">
        {on && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />}
        {name}
      </span>
    </button>
  );
}

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Finds a catalog title by name; the ones in the person's library come first. */
export function TitlePicker({
  lib,
  skip,
  label,
  onPick,
}: {
  lib: LibEntry[];
  skip: string[];
  label: string;
  onPick: (t: Title) => void;
}) {
  const { data: titles } = useQuery(titlesQuery);
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const mine = new Set(lib.map((l) => l.title_id));
    return (titles ?? [])
      .filter((t) => !skip.includes(t.id) && plain(t.name).includes(plain(q.trim())))
      .sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)))
      .slice(0, 24);
  }, [titles, lib, q, skip]);
  return (
    <div>
      <label className="relative block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label={label}
          placeholder={label}
          className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
        />
      </label>
      <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto">
        {list.map((t) => (
          <li key={t.id} className="w-20 shrink-0">
            <button
              type="button"
              onClick={() => onPick(t)}
              className="w-full text-left"
              title={t.name}
            >
              <Cover t={t} className="w-full rounded-md" />
              <span className="mt-1 line-clamp-2 text-xs leading-tight">{t.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {titles && list.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum título com esse nome no catálogo.</p>
      )}
    </div>
  );
}

type Character = ProfileStyle["characters"][number];

function CharacterPicker({
  lib,
  chosen,
  onPick,
}: {
  lib: LibEntry[];
  chosen: Character[];
  onPick: (c: Character) => void;
}) {
  const [title, setTitle] = useState<Title | null>(null);
  const [typed, setTyped] = useState("");
  const found = useQuery({
    queryKey: ["characters", title?.id],
    enabled: !!title,
    staleTime: Infinity,
    retry: 1,
    queryFn: () =>
      findCharacters({ name: title!.name, kind: title!.kind as Kind, year: title!.year }),
  });
  if (!title)
    return (
      <TitlePicker lib={lib} skip={[]} label="De qual jogo, série ou filme?" onPick={setTitle} />
    );
  const add = (id: string, name: string, image: string | null) =>
    onPick({
      id: `${title.id}:${id}`.slice(0, 200),
      name: name.slice(0, 120),
      image,
      from: title.name.slice(0, 200),
    });
  const list = (found.data ?? []).filter(
    (c) => !chosen.some((x) => x.id === `${title.id}:${c.id}`),
  );
  return (
    <div>
      <button
        type="button"
        onClick={() => setTitle(null)}
        className="flex items-center gap-1 text-sm font-semibold hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> {title.name}
      </button>
      {found.isLoading ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Buscando personagens…
        </p>
      ) : (
        <>
          <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto">
            {list.slice(0, 40).map((c) => (
              <li key={c.id} className="w-20 shrink-0">
                <button
                  type="button"
                  onClick={() => add(c.id, c.name, c.image)}
                  className="w-full text-center"
                >
                  <CharacterFace image={c.image} />
                  <span className="mt-1 line-clamp-2 text-xs leading-tight">{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const name = typed.trim();
              if (!name) return;
              add(`nome-${plain(name)}`, name, null);
              setTyped("");
            }}
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              maxLength={120}
              aria-label="Nome do personagem"
              placeholder="Não achou? Digite o nome"
              className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="rounded-md border border-border px-3 text-sm font-semibold"
            >
              Adicionar
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export type Draft = { style: ProfileStyle; photo: string | null };

/** The profile itself is the preview: every choice goes to `onChange` and shows right away. */
export function UniverseEditor({
  userId,
  draft,
  savedPhoto,
  onChange,
  onClose,
  lib,
  medals,
}: {
  userId: string;
  draft: Draft;
  savedPhoto: string | null;
  onChange: (d: Draft) => void;
  onClose: () => void;
  lib: LibEntry[];
  medals: { all: OwnedMedal[]; shown: OwnedMedal[] };
}) {
  const qc = useQueryClient();
  const { data: titles } = useQuery(titlesQuery);
  const file = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState<"personagem" | "fandom" | null>(null);
  const { style } = draft;
  // A photo takes a moment to shrink: keep whatever was chosen meanwhile.
  const latest = useRef(draft);
  latest.current = draft;
  const set = (part: Partial<ProfileStyle>) => onChange({ ...draft, style: { ...style, ...part } });
  const save = useMutation({
    mutationFn: () => saveUniverse({ data: draft }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["universe", userId] });
      toast.success("Seu universo foi salvo");
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });
  const medalKeys = medals.shown.map((m) => m.key);

  async function onFile(f: File | undefined) {
    if (file.current) file.current.value = "";
    if (!f) return;
    try {
      const photo = await bannerImage(f);
      onChange({ style: { ...latest.current.style, banner: "foto" }, photo });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <section
      aria-label="Personalizar perfil"
      className="mt-6 rounded-xl border border-border bg-card"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="font-bold">Personalizar perfil</h2>
        <button type="button" onClick={onClose} aria-label="Fechar sem salvar" className="p-1">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[60vh] space-y-6 overflow-y-auto p-4">
        <Section title="Estética">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {THEMES.map((t) => (
              <ThemeOption
                key={t.id}
                {...t}
                on={style.theme === t.id}
                onClick={() => set({ theme: t.id })}
              />
            ))}
          </div>
        </Section>

        <Section title="Banner">
          <div className="flex flex-wrap gap-2">
            <Chip on={style.banner === "tema"} onClick={() => set({ banner: "tema" })}>
              Cena da estética
            </Chip>
            <Chip on={style.banner === "colagem"} onClick={() => set({ banner: "colagem" })}>
              Capas dos meus favoritos
            </Chip>
            {(draft.photo ?? savedPhoto) && (
              <Chip on={style.banner === "foto"} onClick={() => set({ banner: "foto" })}>
                Minha foto
              </Chip>
            )}
            <input
              ref={file}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void onFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => file.current?.click()}
              className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary"
            >
              <Upload className="h-3.5 w-3.5" /> Enviar foto
            </button>
          </div>
        </Section>

        <Section title="Tema das prateleiras">
          <div className="flex flex-wrap gap-2">
            <Chip on={!style.shelfTheme} onClick={() => set({ shelfTheme: null })}>
              Igual à estética
            </Chip>
            {THEMES.map((t) => (
              <Chip
                key={t.id}
                on={style.shelfTheme === t.id}
                onClick={() => set({ shelfTheme: t.id })}
              >
                {t.name}
              </Chip>
            ))}
          </div>
        </Section>

        <Section
          title="Prateleiras que aparecem"
          hint="Isto muda só a aparência. Para limitar quem vê sua biblioteca, use Privacidade."
        >
          <div className="flex flex-wrap gap-2">
            {SHELVES.map((s) => (
              <Chip
                key={s.id}
                on={style.shelves.includes(s.id)}
                onClick={() => set({ shelves: toggled(style.shelves, s.id) })}
              >
                {s.name}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title="Personagens favoritos" hint={`Até ${MAX_CHARACTERS}.`}>
          <div className="flex flex-wrap gap-3">
            {style.characters.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => set({ characters: style.characters.filter((x) => x.id !== c.id) })}
                aria-label={`Tirar ${c.name}`}
                className="relative w-16 text-center"
              >
                <CharacterFace image={c.image} />
                <X className="absolute right-0 top-0 h-5 w-5 rounded-full bg-background p-0.5" />
                <span className="mt-1 line-clamp-2 text-xs leading-tight">{c.name}</span>
              </button>
            ))}
            {style.characters.length < MAX_CHARACTERS && (
              <button
                type="button"
                aria-expanded={adding === "personagem"}
                onClick={() => setAdding(adding === "personagem" ? null : "personagem")}
                aria-label="Adicionar personagem"
                className="grid h-16 w-16 place-items-center rounded-full border border-dashed border-border hover:border-primary"
              >
                <Plus className="h-5 w-5" />
              </button>
            )}
          </div>
          {adding === "personagem" && style.characters.length < MAX_CHARACTERS && (
            <div className="mt-4">
              <CharacterPicker
                lib={lib}
                chosen={style.characters}
                onPick={(c) => {
                  if (!style.characters.some((x) => x.id === c.id))
                    set({ characters: [...style.characters, c] });
                }}
              />
            </div>
          )}
        </Section>

        <Section
          title="Medalhas em destaque"
          hint={
            medals.all.length
              ? `Até ${MAX_MEDALS}.`
              : "Você ainda não tem medalhas. Elas chegam quando a competição do mês termina."
          }
        >
          {medals.all.length > 0 && (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {medals.all.map(({ key, month, medal }) => {
                const on = medalKeys.includes(key);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      aria-pressed={on}
                      disabled={!on && medalKeys.length >= MAX_MEDALS}
                      onClick={() => set({ medals: toggled(medalKeys, key) })}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg border p-2 text-left text-sm disabled:opacity-40",
                        on ? "border-primary bg-primary/10" : "border-border",
                      )}
                    >
                      <MedalIcon medal={medal} />
                      <span>
                        <b className="block leading-tight">{medalName(medal)}</b>
                        <span className="text-xs text-muted-foreground">
                          {metalName(medal.place)} · {monthName(month)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Fandoms" hint={`De quais você faz parte? Até ${MAX_FANDOMS}.`}>
          <div className="flex flex-wrap gap-2">
            {style.fandoms.map((id) => {
              const t = titles?.find((x) => x.id === id);
              return (
                <Chip key={id} on onClick={() => set({ fandoms: toggled(style.fandoms, id) })}>
                  {t ? `${t.name} (${kindLabel[t.kind as Kind].toLowerCase()})` : "Título removido"}
                  <X className="h-3.5 w-3.5" aria-label="Tirar" />
                </Chip>
              );
            })}
            {style.fandoms.length < MAX_FANDOMS && (
              <button
                type="button"
                aria-expanded={adding === "fandom"}
                onClick={() => setAdding(adding === "fandom" ? null : "fandom")}
                className="flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-sm hover:border-primary"
              >
                <Plus className="h-3.5 w-3.5" /> Adicionar fandom
              </button>
            )}
          </div>
          {adding === "fandom" && style.fandoms.length < MAX_FANDOMS && (
            <div className="mt-4">
              <TitlePicker
                lib={lib}
                skip={style.fandoms}
                label="Buscar jogo, série ou filme"
                onPick={(t) => set({ fandoms: [...style.fandoms, t.id] })}
              />
            </div>
          )}
        </Section>

        <Section title="Plataformas que você tem">
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <Chip
                key={p}
                on={style.platforms.includes(p)}
                onClick={() => set({ platforms: toggled(style.platforms, p) })}
              >
                {p}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title="Histórico de atividades">
          <Chip on={!style.hideActivity} onClick={() => set({ hideActivity: !style.hideActivity })}>
            Mostrar minhas atividades para outras pessoas, no perfil e no feed
          </Chip>
        </Section>
      </div>
      <div className="flex gap-3 border-t border-border px-4 py-3">
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate()}
          className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Salvar perfil
        </button>
        <button type="button" onClick={onClose} className="px-2 text-sm text-muted-foreground">
          Cancelar
        </button>
      </div>
    </section>
  );
}
