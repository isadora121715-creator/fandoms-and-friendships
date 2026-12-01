import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, Search, Trash2, Upload, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { removeAvatar, uploadAvatar } from "@/lib/profile.functions";
import { titlesQuery, type Profile } from "@/lib/db";
import { useCast, useShowId } from "@/lib/tvmaze";
import { cn } from "@/lib/utils";
import { Avatar } from "./bits";
import { useCover } from "./useCover";

/** Center-crops a picked image to a square and shrinks it to 512px JPEG. */
async function squareImage(file: File, size = 512): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Não foi possível abrir essa imagem."));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(size, side);
    canvas
      .getContext("2d")!
      .drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

/**
 * Stores an avatar photo and returns its URL. Tries, in order:
 * 1. the browser uploads to its own folder in the "avatars" bucket (allowed by the storage
 *    policies) and saves a long-lived signed link in the profile;
 * 2. the server upload;
 * 3. a small 160px copy saved straight into profiles.avatar_url, which always works.
 */
async function saveAvatarPhoto(userId: string, f: File): Promise<string> {
  const dataUrl = await squareImage(f);
  const setProfile = async (url: string) => {
    const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", userId);
    if (error) throw error;
    return url;
  };
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const path = `${userId}/avatar-${Date.now()}.jpg`;
    const bucket = supabase.storage.from("avatars");
    const up = await bucket.upload(path, blob, { contentType: "image/jpeg", upsert: true });
    if (up.error) throw up.error;
    const signed = await bucket.createSignedUrl(path, TEN_YEARS);
    if (signed.error || !signed.data) throw signed.error ?? new Error("sem link");
    return await setProfile(signed.data.signedUrl);
  } catch (browserErr) {
    console.warn("Avatar upload from the browser failed", browserErr);
  }
  try {
    return (await uploadAvatar({ data: { dataUrl } })).url;
  } catch (serverErr) {
    console.warn("Avatar upload through the server failed", serverErr);
  }
  return setProfile(await squareImage(f, 160));
}

function SeriesThumb({ id, name, onPick }: { id: string; name: string; onPick: () => void }) {
  const url = useCover(id);
  return (
    <button
      type="button"
      onClick={onPick}
      title={name}
      className="overflow-hidden rounded-md border border-border text-left hover:border-primary"
    >
      <div className="aspect-[2/3] bg-muted">
        {url && (
          <img
            src={url}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <p className="truncate px-1 py-0.5 text-[10px]">{name}</p>
    </button>
  );
}

/** Pick a series, then one of its characters (TVMaze pictures). */
function CharacterChooser({
  onPick,
  onClose,
}: {
  onPick: (url: string, name: string) => void;
  onClose: () => void;
}) {
  const { data: titles } = useQuery(titlesQuery);
  const [q, setQ] = useState("");
  const [series, setSeries] = useState<{ id: string; name: string; year: number } | null>(null);
  const show = useShowId(series);
  const { data: cast, isLoading } = useCast(show.data);
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return (titles ?? [])
      .filter((t) => t.kind === "serie" && (!ql || t.name.toLowerCase().includes(ql)))
      .slice(0, 30);
  }, [titles, q]);
  const characters = (cast ?? []).filter((c) => c.character.image);

  return (
    <div className="mt-3 rounded-lg border border-border bg-muted/40 p-3">
      <div className="flex items-center justify-between">
        {series ? (
          <button
            type="button"
            onClick={() => setSeries(null)}
            className="flex items-center gap-1 text-xs text-muted-foreground"
          >
            <ArrowLeft className="h-3 w-3" /> {series.name}
          </button>
        ) : (
          <p className="text-xs font-semibold">Escolha a série do personagem</p>
        )}
        <button type="button" onClick={onClose} className="text-xs text-muted-foreground">
          Fechar
        </button>
      </div>

      {!series ? (
        <>
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar série"
              className="w-full rounded-md border border-input bg-background py-1.5 pl-8 pr-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="mt-2 grid max-h-64 grid-cols-5 gap-2 overflow-y-auto pr-1">
            {list.map((t) => (
              <SeriesThumb key={t.id} id={t.id} name={t.name} onPick={() => setSeries(t)} />
            ))}
          </div>
        </>
      ) : show.isLoading || isLoading ? (
        <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando personagens…
        </p>
      ) : characters.length === 0 ? (
        <p className="py-6 text-sm text-muted-foreground">
          Não encontramos fotos de personagens desta série.
        </p>
      ) : (
        <div className="mt-2 grid max-h-64 grid-cols-4 gap-3 overflow-y-auto pr-1 sm:grid-cols-5">
          {characters.map((c) => (
            <button
              key={`${c.character.id}-${c.person.id}`}
              type="button"
              onClick={() => onPick(c.character.image!.medium, c.character.name)}
              className="group text-center"
            >
              <div className="aspect-square overflow-hidden rounded-full border-2 border-transparent group-hover:border-primary">
                <img
                  src={c.character.image!.medium}
                  alt={c.character.name}
                  loading="lazy"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <p className="mt-1 truncate text-[11px]">{c.character.name}</p>
            </button>
          ))}
        </div>
      )}
      <p className="mt-2 text-[10px] text-muted-foreground">Fotos de personagens: TVMaze.</p>
    </div>
  );
}

/**
 * Avatar editor: upload any photo, pick a character picture, or keep the coloured initial
 * (with its colour slider).
 */
export function AvatarPicker({
  p,
  name,
  hue,
  setHue,
  showHue = true,
}: {
  p: Profile;
  name: string;
  hue: number;
  setHue: (h: number) => void;
  /** The colour slider only makes sense where the profile form is saved (Editar perfil). */
  showHue?: boolean;
}) {
  const qc = useQueryClient();
  const [url, setUrl] = useState(p.avatar_url);
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["me"] });
    qc.invalidateQueries({ queryKey: ["profile"] });
    qc.invalidateQueries({ queryKey: ["feed"] });
  };

  async function run(task: () => Promise<string | null>, ok: string) {
    setBusy(true);
    try {
      setUrl(await task());
      refresh();
      toast.success(ok);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function onFile(f: File | undefined) {
    if (file.current) file.current.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Escolha um arquivo de imagem.");
      return;
    }
    void run(() => saveAvatarPhoto(p.id, f), "Foto do perfil atualizada");
  }

  function onCharacter(img: string, character: string) {
    setChoosing(false);
    void run(async () => {
      const { error } = await supabase.from("profiles").update({ avatar_url: img }).eq("id", p.id);
      if (error) throw error;
      return img;
    }, `Agora seu avatar é ${character}`);
  }

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Foto do perfil
      </p>
      <div className="mt-2 flex items-center gap-4">
        <div className="relative">
          <Avatar name={name || p.username} hue={hue} size={72} src={url} />
          {busy && (
            <span className="absolute inset-0 grid place-items-center rounded-full bg-background/70">
              <Loader2 className="h-5 w-5 animate-spin" />
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => file.current?.click()}
            className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" /> Enviar foto
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setChoosing(!choosing)}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-60",
              choosing ? "border-primary text-primary" : "border-border",
            )}
          >
            <UserRound className="h-3.5 w-3.5" /> Foto de personagem
          </button>
          {url && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await removeAvatar();
                  return null;
                }, "Foto removida")
              }
              className="flex items-center gap-1.5 rounded-full px-2 py-1.5 text-xs text-muted-foreground hover:text-destructive disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remover
            </button>
          )}
        </div>
      </div>
      {choosing && <CharacterChooser onPick={onCharacter} onClose={() => setChoosing(false)} />}
      {!url && showHue && (
        <label className="mt-3 block text-xs text-muted-foreground">
          Sem foto, seu avatar é a inicial nesta cor
          <input
            type="range"
            min={0}
            max={359}
            value={hue}
            onChange={(e) => setHue(Number(e.target.value))}
            className="w-full accent-[var(--color-primary)]"
          />
        </label>
      )}
    </div>
  );
}
