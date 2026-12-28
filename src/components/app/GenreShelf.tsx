import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { kindPlural, titlesQuery, type Kind, type Title } from "@/lib/db";
import { SHELF_GENRES } from "@/lib/genres";
import { genresOfTitle } from "@/lib/lookup";
import { safetyState } from "@/lib/safety.functions";
import { fillGenres, setTitleGenre } from "@/lib/shelf.functions";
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
              Pesquise {kind ? kindPlural[kind].toLowerCase() : "jogos, séries e filmes"} pelo nome.
              Todo mundo vai ver nesta prateleira.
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

function GenreSearch({ genre, kind }: { genre: string; kind?: Kind | undefined }) {
  const qc = useQueryClient();
  const { data: titles } = useQuery(titlesQuery);
  const { data: me } = useQuery({ queryKey: ["safety"], queryFn: () => safetyState() });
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
      onRemove={me?.moderator ? (titleId) => change.mutate({ titleId, on: false }) : undefined}
    />
  );
}

/** Titles already looked up in this visit, so a miss isn't asked again on every page. */
const tried = new Set<string>();

/** Finds the genre of catalog titles that have none, so they leave "Outros". */
export function useSortedShelves(titles: Title[] | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    const lost = (titles ?? []).filter((t) => !t.genres.length && !tried.has(t.id)).slice(0, 6);
    if (!lost.length) return;
    lost.forEach((t) => tried.add(t.id));
    void (async () => {
      let changed = false;
      // One at a time: Wikipedia limits how many requests a visitor makes.
      for (const t of lost) {
        try {
          const genres = await genresOfTitle({ name: t.name, kind: t.kind as Kind, year: t.year });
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
