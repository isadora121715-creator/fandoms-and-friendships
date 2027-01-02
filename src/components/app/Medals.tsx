import { useQuery } from "@tanstack/react-query";
import {
  Award,
  Backpack,
  BadgeCheck,
  Binoculars,
  Bike,
  BookImage,
  BookOpen,
  BookText,
  Briefcase,
  Church,
  Feather,
  Gem,
  GraduationCap,
  Hourglass,
  Images,
  Lightbulb,
  MessageCircle,
  NotebookPen,
  PiggyBank,
  Rainbow,
  ScrollText,
  Siren,
  Sprout,
  TreePalm,
  Brain,
  Building2,
  Camera,
  Car,
  Castle,
  Clapperboard,
  Citrus,
  Coffee,
  Cog,
  Compass,
  Crosshair,
  Dices,
  Drama,
  Dumbbell,
  Eye,
  Factory,
  Film,
  Fingerprint,
  Flame,
  Footprints,
  Gamepad2,
  Ghost,
  HandHeart,
  Handshake,
  Heart,
  Landmark,
  Laugh,
  ListChecks,
  Map,
  MessagesSquare,
  Moon,
  Mountain,
  Music,
  Newspaper,
  Orbit,
  Palette,
  PartyPopper,
  PenLine,
  Puzzle,
  Radiation,
  Rocket,
  Scale,
  ScanSearch,
  Search,
  Skull,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Tent,
  Trophy,
  Tv,
  Users,
  WandSparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Kind } from "@/lib/db";
import { countLabel, medalName, medalWhen, type Medal, type Place } from "@/lib/competition";
import { profileMedals } from "@/lib/competition.functions";
import { medalKey } from "@/lib/rankings";
import { cn } from "@/lib/utils";

export const KIND_ICON: Record<Kind, LucideIcon> = {
  filme: Film,
  serie: Tv,
  jogo: Gamepad2,
  livro: BookOpen,
};
/** Symbol of each genre of SHELF_GENRES. */
export const GENRE_ICON: Record<string, LucideIcon> = {
  "Super-heróis": Zap,
  Anime: Sparkles,
  Animação: Palette,
  Terror: Ghost,
  "Ficção científica": Rocket,
  "Pós-apocalíptico": Radiation,
  Fantasia: WandSparkles,
  Sobrenatural: Moon,
  RPG: Dices,
  Roguelike: Skull,
  Metroidvania: Map,
  Tiro: Crosshair,
  Corrida: Car,
  Estratégia: Puzzle,
  Simulação: Cog,
  Plataforma: Footprints,
  Sobrevivência: Tent,
  Crime: Fingerprint,
  Suspense: Eye,
  Mistério: Search,
  Espionagem: Binoculars,
  Faroeste: Star,
  Esportes: Dumbbell,
  Musical: Music,
  Documentário: Camera,
  Biografia: BookOpen,
  Médico: Stethoscope,
  Jurídico: Scale,
  Juvenil: Backpack,
  Romance: Heart,
  Ação: Flame,
  Aventura: Compass,
  Comédia: Laugh,
  Histórico: Landmark,
  Drama,
  "Co-op": Users,
  Gestão: Factory,
  Festa: PartyPopper,
  Relaxante: Coffee,
  Exploração: Mountain,
  Investigação: ScanSearch,
  "Humor ácido": Citrus,
  Social: MessagesSquare,
  Sátira: Newspaper,
  Psicológico: Brain,
  Distopia: Building2,
  "Fantasia sombria": Castle,
  Romantasia: Gem,
  Policial: Siren,
  "Literatura clássica": Feather,
  "Literatura brasileira": TreePalm,
  Autobiografia: NotebookPen,
  "Desenvolvimento pessoal": Sprout,
  Negócios: Briefcase,
  Finanças: PiggyBank,
  Filosofia: Lightbulb,
  Religião: Church,
  História: Hourglass,
  "Young Adult": Bike,
  "New Adult": GraduationCap,
  "LGBTQIA+": Rainbow,
  Poesia: ScrollText,
  HQs: MessageCircle,
  Mangás: BookImage,
  "Graphic novels": Images,
  "Light novels": BookText,
};

/** Symbol of each category of the competition, of collective challenges and of each event. */
export const CATEGORY_ICON: Record<string, LucideIcon> = {
  total: Trophy,
  resenha: PenLine,
  lista: ListChecks,
  generos: Compass,
  comunidade: HandHeart,
  quiz: Brain,
  ...KIND_ICON,
  desafio: Handshake,
  "evento-verao": Sun,
  "evento-premiacao": Award,
  "evento-galaxia": Orbit,
  "evento-orgulho-geek": BadgeCheck,
  "evento-ferias-gamer": Gamepad2,
  "evento-terror": Ghost,
  "evento-critica": PenLine,
  "evento-retrospectiva": Clapperboard,
};

const METAL: Record<Place, { name: string; face: string; ribbon: string }> = {
  1: {
    name: "ouro",
    face: "from-[#ffe89a] via-[#f5bf2c] to-[#b87a08] text-[#4a2f00]",
    ribbon: "bg-[#c0392b]",
  },
  2: {
    name: "prata",
    face: "from-[#ffffff] via-[#c3cad3] to-[#7f8894] text-[#2b3036]",
    ribbon: "bg-[#2c5aa0]",
  },
  3: {
    name: "bronze",
    face: "from-[#f3c198] via-[#c47a3d] to-[#7a4316] text-[#331a06]",
    ribbon: "bg-[#2e7d4f]",
  },
};
/** "ouro", "prata", "bronze", or the kind of medal when there is no podium. */
export function metalOf({ place, special }: Pick<Medal, "place" | "special">): string {
  if (special?.hue !== undefined) return "evento";
  return special?.icon === "desafio" ? "desafio coletivo" : METAL[place].name;
}

/** The medal itself: ribbon, metal disc and the symbol of what it was won for. */
export function MedalIcon({
  medal,
  className,
}: {
  medal: Pick<Medal, "kind" | "genre" | "place" | "special"> & { icon?: string };
  className?: string;
}) {
  const metal = METAL[medal.place];
  const KindIcon = KIND_ICON[medal.kind];
  const special = CATEGORY_ICON[medal.icon ?? medal.special?.icon ?? ""];
  const Icon = special ?? (medal.genre ? (GENRE_ICON[medal.genre] ?? KindIcon) : KindIcon);
  const hue = medal.special?.hue;
  return (
    <span aria-hidden className={cn("relative block h-16 w-14 shrink-0", className)}>
      <span className={cn("absolute left-2.5 top-0 h-7 w-3.5 -skew-x-12", metal.ribbon)} />
      <span className={cn("absolute right-2.5 top-0 h-7 w-3.5 skew-x-12", metal.ribbon)} />
      <span
        className={cn(
          "absolute bottom-0 left-1/2 grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full bg-gradient-to-br shadow-md ring-2 ring-inset ring-white/50",
          hue === undefined ? metal.face : "text-white",
        )}
        {...(hue === undefined
          ? {}
          : {
              style: {
                backgroundImage: `linear-gradient(to bottom right, oklch(0.65 0.17 ${hue}), oklch(0.36 0.12 ${hue}))`,
              },
            })}
      >
        <Icon className="h-6 w-6" />
      </span>
      {medal.genre && (
        <span className="absolute -bottom-1 right-0 grid h-5 w-5 place-items-center rounded-full border border-border bg-card text-foreground">
          <KindIcon className="h-3 w-3" />
        </span>
      )}
    </span>
  );
}

export function MedalCard({ medal, note }: { medal: Medal; note?: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
      <MedalIcon medal={medal} />
      <div className="min-w-0 text-sm">
        <p className="font-bold leading-tight">{medalName(medal)}</p>
        <p className="text-muted-foreground">
          Medalha de {metalOf(medal)} · {medal.special?.what ?? countLabel(medal.kind, medal.n)}
        </p>
        {note && <p className="text-xs text-muted-foreground first-letter:uppercase">{note}</p>}
      </div>
    </li>
  );
}

export function useProfileMedals(userId: string) {
  const { data } = useQuery({
    queryKey: ["medals", userId],
    enabled: !!userId,
    queryFn: () => profileMedals({ data: { userId } }),
  });
  return data ?? [];
}

/** Medals won in past months, on the profile. */
export function ProfileMedals({ months }: { months: { month: string; medals: Medal[] }[] }) {
  return (
    <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {months.flatMap(({ month, medals }) =>
        medals.map((m) => (
          <MedalCard key={`${month}-${medalKey(month, m)}`} medal={m} note={medalWhen(month, m)} />
        )),
      )}
    </ul>
  );
}
