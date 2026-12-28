import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { TITLE_IMAGES } from "@/lib/catalog-images";
import { titlesQuery, type LibEntry, type Profile } from "@/lib/db";
import { highlights, stats, type ProfileStyle, type ThemeId } from "@/lib/universe";
import { ThemeScene } from "./ThemeScene";

const W = 1080;
const H = 1350;
const LOOK: Record<ThemeId, { back: string; accent: string; font: string }> = {
  locadora: { back: "#101c4d", accent: "#ffd23f", font: "Bungee" },
  fliperama: { back: "#170b38", accent: "#5dff8f", font: "Silkscreen" },
  cyberpunk: { back: "#0d0824", accent: "#f7f23c", font: "Orbitron" },
  medieval: { back: "#231c26", accent: "#e8c77a", font: "MedievalSharp" },
  cinema: { back: "#1a0c0d", accent: "#ead9a4", font: "Limelight" },
  minimalista: { back: "#1f2227", accent: "#ffffff", font: "Sora" },
};

/** Loads a picture through fetch, so drawing it never locks the canvas. Null if it can't. */
async function picture(url: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!url) return null;
  try {
    const r = await fetch(url, { cache: "reload", referrerPolicy: "no-referrer" });
    if (!r.ok) return null;
    const src = URL.createObjectURL(await r.blob());
    const img = new Image();
    img.src = src;
    await img.decode();
    URL.revokeObjectURL(src);
    return img;
  } catch {
    return null;
  }
}

async function sceneImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", "1200");
  copy.setAttribute("height", "400");
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await img.decode();
  return img;
}

function cover(
  c: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const iw = img.naturalWidth || w;
  const ih = img.naturalHeight || h;
  const s = Math.max(w / iw, h / ih);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.drawImage(img, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s);
  c.restore();
}

/** Shortens the text with "…" until it fits. */
function fit(c: CanvasRenderingContext2D, text: string, max: number) {
  if (c.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && c.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Picture of the profile to post or send. */
export function GeekCard({
  p,
  lib,
  style,
  photo,
  onClose,
}: {
  p: Profile;
  lib: LibEntry[];
  style: ProfileStyle;
  photo: string | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { data: titles } = useQuery(titlesQuery);
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    setReady(false);
    void (async () => {
      const look = LOOK[style.theme];
      const best = highlights(lib);
      const coverUrl = (id: string) => TITLE_IMAGES[id] ?? qc.getQueryData<string>(["cover", id]);
      const svg = holder.current!.querySelector("svg")!;
      const [top, face, ...covers] = await Promise.all([
        (style.banner === "foto" ? picture(photo) : Promise.resolve(null)).then(
          (img) => img ?? sceneImage(svg),
        ),
        picture(p.avatar_url),
        ...best.map((l) => picture(coverUrl(l.title_id))),
        document.fonts.load(`64px "${look.font}"`).catch(() => null) as Promise<null>,
        document.fonts.load(`700 34px "Manrope"`).catch(() => null) as Promise<null>,
      ]);
      const c = canvas.current?.getContext("2d");
      if (!live || !c) return;
      const sans = (size: number, weight = 500) => `${weight} ${size}px Manrope, sans-serif`;

      c.fillStyle = look.back;
      c.fillRect(0, 0, W, H);
      cover(c, top as HTMLImageElement, 0, 0, W, 430);
      const shade = c.createLinearGradient(0, 180, 0, 432);
      shade.addColorStop(0, `${look.back}00`);
      shade.addColorStop(1, look.back);
      c.fillStyle = shade;
      c.fillRect(0, 180, W, 254);

      // Avatar
      c.save();
      c.beginPath();
      c.arc(160, 420, 96, 0, Math.PI * 2);
      c.fillStyle = `hsl(${p.avatar_hue} 60% 45%)`;
      c.fill();
      c.clip();
      if (face) cover(c, face, 64, 324, 192, 192);
      else {
        c.fillStyle = "#fff";
        c.font = sans(92, 700);
        c.textAlign = "center";
        c.fillText(p.display_name.slice(0, 1).toUpperCase(), 160, 453);
      }
      c.restore();
      c.strokeStyle = look.accent;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(160, 420, 96, 0, Math.PI * 2);
      c.stroke();

      c.textAlign = "left";
      c.fillStyle = "#fff";
      let size = 60;
      do c.font = `${size}px "${look.font}", Sora, sans-serif`;
      while (c.measureText(p.display_name).width > 730 && (size -= 4) > 32);
      c.fillText(fit(c, p.display_name, 730), 286, 446);
      c.fillStyle = "#ffffffb8";
      c.font = sans(32);
      c.fillText(`@${p.username}`, 288, 494);

      // Numbers
      const s = stats(lib);
      const count = (k: string) => s.kinds.find((x) => x.kind === k)?.total ?? 0;
      (
        [
          ["Filmes", count("filme")],
          ["Séries", count("serie")],
          ["Jogos", count("jogo")],
          ["Em andamento", s.progress],
        ] as const
      ).forEach(([label, n], i) => {
        const x = 64 + 119 + i * 238;
        c.textAlign = "center";
        c.fillStyle = look.accent;
        c.font = sans(62, 700);
        c.fillText(String(n), x, 620);
        c.fillStyle = "#ffffffcc";
        c.font = sans(27);
        c.fillText(label, x, 662);
      });

      // Highlights
      c.textAlign = "left";
      best.forEach((l, i) => {
        const w = 220;
        const x = 64 + i * (w + 24);
        c.fillStyle = `hsl(${l.titles.hue} 45% 32%)`;
        c.fillRect(x, 716, w, 330);
        const img = covers[i] as HTMLImageElement | null;
        if (img) cover(c, img, x, 716, w, 330);
        else {
          c.fillStyle = "#fff";
          c.font = sans(26, 700);
          c.fillText(fit(c, l.titles.name, w - 28), x + 14, 890);
        }
      });

      // Lines of text
      const lines = (
        [
          [
            "Fandoms",
            style.fandoms.flatMap((id) => titles?.find((t) => t.id === id)?.name ?? []).join(", "),
          ],
          ["Personagens", style.characters.map((x) => x.name).join(", ")],
          ["Plataformas", style.platforms.join(", ")],
          ["Gêneros", (p.genres.length ? p.genres : s.genres.map((g) => g.name)).join(", ")],
        ] as [string, string][]
      )
        .filter(([, text]) => text)
        .slice(0, 3);
      const start = best.length ? 1112 : 780;
      lines.forEach(([label, text], i) => {
        const y = start + i * 52;
        c.font = sans(29, 700);
        c.fillStyle = look.accent;
        c.fillText(label, 64, y);
        c.fillStyle = "#fff";
        c.font = sans(29);
        c.fillText(fit(c, text, 740), 276, y);
      });

      c.fillStyle = look.accent;
      c.fillRect(0, H - 70, W, 70);
      c.fillStyle = look.back;
      c.font = sans(30, 700);
      c.fillText("Meu universo geek no Lorebox", 64, H - 25);
      setReady(true);
    })().catch(() => live && toast.error("Não deu para montar o cartão agora."));
    return () => {
      live = false;
    };
  }, [p, lib, style, photo, titles, qc]);

  async function send(share: boolean) {
    const blob = await new Promise<Blob | null>((r) => canvas.current!.toBlob(r, "image/png"));
    if (!blob) return void toast.error("Não deu para criar a imagem.");
    const file = new File([blob], `lorebox-${p.username}.png`, { type: "image/png" });
    if (share) {
      try {
        await navigator.share({ files: [file], title: "Meu universo geek" });
      } catch (e) {
        if ((e as Error).name !== "AbortError")
          toast.error("Não deu para compartilhar. Baixe a imagem.");
      }
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  const canShare =
    typeof navigator !== "undefined" &&
    !!navigator.canShare?.({ files: [new File([""], "a.png", { type: "image/png" })] });
  const button =
    "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60";

  return (
    <section aria-label="Cartão geek" className="mt-6 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold">Cartão geek</h2>
        <button type="button" onClick={onClose} aria-label="Fechar cartão" className="p-1">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div ref={holder} hidden>
        <ThemeScene theme={style.theme} />
      </div>
      <div className="mt-3 flex flex-col gap-4 sm:flex-row">
        <div className="relative w-full max-w-xs">
          <canvas
            ref={canvas}
            width={W}
            height={H}
            role="img"
            aria-label={`Cartão geek de ${p.display_name}`}
            className="block h-auto w-full rounded-lg bg-muted"
          />
          {!ready && (
            <Loader2 className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 animate-spin" />
          )}
        </div>
        <div className="flex flex-col items-start gap-3">
          <p className="max-w-xs text-sm text-muted-foreground">
            Uma imagem com a sua estética, seus números e seus destaques. Quem receber vê tudo que
            está nela, mesmo que seu perfil seja restrito.
          </p>
          {canShare && (
            <button
              type="button"
              disabled={!ready}
              onClick={() => void send(true)}
              className={`${button} bg-brand text-primary-foreground`}
            >
              <Share2 className="h-4 w-4" /> Compartilhar
            </button>
          )}
          <button
            type="button"
            disabled={!ready}
            onClick={() => void send(false)}
            className={`${button} ${canShare ? "border border-border" : "bg-brand text-primary-foreground"}`}
          >
            <Download className="h-4 w-4" /> Baixar imagem
          </button>
        </div>
      </div>
    </section>
  );
}
