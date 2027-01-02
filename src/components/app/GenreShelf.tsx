import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { kindPlural, titlesQuery, type Kind, type ScreenKind, type Title } from "@/lib/db";
import { genresForKind, SHELF_GENRES } from "@/lib/genres";
import { genresOfTitle } from "@/lib/lookup";
import { safetyState } from "@/lib/safety.functions";
import { fillGenres, moveTitleGenre, setTitleGenre } from "@/lib/shelf.functions";
import { TitleAdder } from "./TitleAdder";

/** "+" on a genre shelf: search any title and put it there. */
export function AddToGenre({ genre, kind }: { genre: string; kind?: Kind | undefined }) {
  const [open, setOpen] = useState(false);
  if (!SHELF_GENRES.includes(genre)) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Adicionar em ${genre}`}
        title={`Adicionar em ${genre}`}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground hover:brightness-110"
      >
        <Plus className="h-5 w-5" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[8vh] max-h-[84vh] max-w-md translate-y-0 overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Adicionar em {genre}</DialogTitle>
            <DialogDescription>
              Pesquise {kind ? kindPlural[kind].toLowerCase() : "jogos, séries, filmes e livros"}{" "}
              pelo nome. Todo mundo vai ver nesta prateleira.
            </DialogDescription>
          </DialogHeader>
          <div className="min-w-0">
            <GenreSearch genre={genre} kind={kind} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

const useModerator = () =>
  useQuery({ queryKey: ["safety"], queryFn: () => safetyState() }).data?.moderator === true;

/** Button on a cover, for moderators: take the title off this genre or move it to another. */
export function EditGenre({ title, genre }: { title: Title; genre: string }) {
  const [open, setOpen] = useState(false);
  const moderator = useModerator();
  const qc = useQueryClient();
  const change = useMutation({
    mutationFn: (to: string | null) =>
      to
        ? moveTitleGenre({ data: { titleId: title.id, from: genre, to } })
        : setTitleGenre({ data: { titleId: title.id, genre, on: false } }),
    onSuccess: async (_r, to) => {
      setOpen(false);
      toast.success(
        to ? `${title.name} foi de ${genre} para ${to}` : `${title.name} saiu de ${genre}`,
      );
      await qc.invalidateQueries({ queryKey: ["titles"] });
    },
    onError: (e) => toast.error(e.message),
  });
  if (!moderator || !SHELF_GENRES.includes(genre)) return null;
  const only = title.genres.length === 1;
  const others = genresForKind(title.kind as Kind).filter((g) => !title.genres.includes(g));
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Trocar ou tirar ${title.name} de ${genre}`}
        title="Trocar ou tirar do gênero"
        className="absolute right-3 top-6 z-10 grid h-8 w-8 place-items-center rounded-md bg-black/75 text-white hover:bg-black"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[84vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{title.name}</DialogTitle>
            <DialogDescription>
              Está em {title.genres.join(", ")}. A mudança vale para todo mundo.
            </DialogDescription>
          </DialogHeader>
          {only ? (
            <p className="text-sm text-muted-foreground">
              {genre} é o único gênero deste título. Para tirar, troque por outro.
            </p>
          ) : (
            <button
              type="button"
              disabled={change.isPending}
              onClick={() => change.mutate(null)}
              className="flex items-center justify-center gap-2 rounded-lg border border-destructive px-4 py-2.5 text-sm font-semibold hover:bg-destructive hover:text-destructive-foreground disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" /> Tirar de {genre}
            </button>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold">Trocar {genre} por</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {others.map((g) => (
                <button
                  key={g}
                  type="button"
                  disabled={change.isPending}
                  onClick={() => change.mutate(g)}
                  className="rounded-md border border-border px-3 py-1.5 text-sm hover:border-primary disabled:opacity-60"
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function GenreSearch({ genre, kind }: { genre: string; kind?: Kind | undefined }) {
  const qc = useQueryClient();
  const { data: titles } = useQuery(titlesQuery);
  const moderator = useModerator();
  const change = useMutation({
    mutationFn: (v: { titleId: string; on: boolean }) => setTitleGenre({ data: { ...v, genre } }),
    onSuccess: async (_r, { titleId, on }) => {
      await qc.invalidateQueries({ queryKey: ["titles"] });
      const name = qc.getQueryData<Title[]>(["titles"])?.find((t) => t.id === titleId)?.name;
      toast.success(`${name ?? "Título"} ${on ? "entrou em" : "saiu de"} ${genre}`);
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <TitleAdder
      kind={kind}
      label="Buscar título para este gênero"
      already={`Já está em ${genre}`}
      inList={(titles ?? []).filter((t) => t.genres.includes(genre)).map((t) => t.id)}
      busy={change.isPending}
      onAdd={(titleId) => change.mutate({ titleId, on: true })}
      onRemove={moderator ? (titleId) => change.mutate({ titleId, on: false }) : undefined}
    />
  );
}

/** Titles already looked up in this visit, so a miss isn't asked again on every page. */
const tried = new Set<string>();

/** Finds the genre of catalog titles that have none, so they leave "Outros". */
export function useSortedShelves(titles: Title[] | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    const lost = (titles ?? [])
      .filter((t) => t.kind !== "livro" && !t.genres.length && !tried.has(t.id))
      .slice(0, 6);
    if (!lost.length) return;
    lost.forEach((t) => tried.add(t.id));
    void (async () => {
      let changed = false;
      // One at a time: Wikipedia limits how many requests a visitor makes.
      for (const t of lost) {
        try {
          const genres = await genresOfTitle({
            name: t.name,
            kind: t.kind as ScreenKind,
            year: t.year,
          });
          if (genres.length)
            changed = (await fillGenres({ data: { titleId: t.id, genres } })).filled || changed;
        } catch {
          /* tried again on the next visit */
        }
      }
      if (changed) await qc.invalidateQueries({ queryKey: ["titles"] });
    })();
  }, [titles, qc]);
}
