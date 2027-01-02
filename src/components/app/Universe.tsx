import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { FileText, UserRound } from "lucide-react";
import {
  kindPlural,
  titlesQuery,
  type FeedPost,
  type Kind,
  type LibEntry,
  type Title,
} from "@/lib/db";
import { medalName, medalWhen } from "@/lib/competition";
import {
  activities,
  highlights,
  overview,
  stats,
  type OwnedMedal,
  type ProfileStyle,
} from "@/lib/universe";
import { profileActivity, profileUniverse } from "@/lib/universe.functions";
import { CoverArt, CoverImage, Stars } from "./bits";
import { KIND_ICON, MedalIcon, metalOf } from "./Medals";
import { entryNote } from "./ProfileShelves";
import { ThemeScene } from "./ThemeScene";

export function useUniverse(userId: string) {
  return useQuery({
    queryKey: ["universe", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: () => profileUniverse({ data: { userId } }),
  });
}

type CoverTitle = Pick<Title, "id" | "name" | "kind" | "hue">;
export function Cover({ t, className }: { t: CoverTitle; className?: string }) {
  return (
    <span className={`relative block aspect-[2/3] overflow-hidden rounded-lg ${className ?? ""}`}>
      <CoverArt id={t.id} kind={t.kind as Kind} hue={t.hue} />
      <CoverImage id={t.id} alt="" />
    </span>
  );
}

/** Picture behind the name: the look's scene, the person's covers, or their own photo. */
export function BannerArt({
  style,
  photo,
  lib,
}: {
  style: ProfileStyle;
  photo: string | null;
  lib: LibEntry[];
}) {
  const covers = highlights(lib, 10);
  if (style.banner === "foto" && photo)
    return <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />;
  if (style.banner === "colagem" && covers.length > 0) {
    const row = Array.from({ length: 10 }, (_, i) => covers[i % covers.length]!.titles);
    return (
      <div className="absolute inset-0 flex justify-center overflow-hidden bg-black">
        {row.map((t, i) => (
          <Cover key={i} t={t} className="h-full shrink-0 rounded-none" />
        ))}
      </div>
    );
  }
  return <ThemeScene theme={style.theme} className="absolute inset-0 h-full w-full" />;
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** Everything that comes before the shelves. */
export function UniverseOverview({
  style,
  lib,
  medals,
  isMe,
  name,
}: {
  style: ProfileStyle;
  lib: LibEntry[];
  medals: OwnedMedal[];
  isMe: boolean;
  name: string;
}) {
  const { data: titles } = useQuery(titlesQuery);
  const now = overview(lib);
  const best = highlights(lib);
  const fandoms = style.fandoms.flatMap((id) => titles?.find((t) => t.id === id) ?? []);
  return (
    <>
      {now.length > 0 && (
        <Block title={isMe ? "Meu universo" : `Universo de ${name}`}>
          <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {now.map(({ label, entry }) => {
              const where = entry.platform ?? entryNote({ ...entry, status: null }).caption;
              return (
                <li key={label}>
                  <Link
                    to="/titulo/$id"
                    params={{ id: entry.title_id }}
                    className="group flex items-center gap-3"
                  >
                    <Cover t={entry.titles} className="w-20 shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm text-muted-foreground">{label}</span>
                      <span className="line-clamp-2 font-bold leading-snug group-hover:underline">
                        {entry.titles.name}
                      </span>
                      {entry.rating != null && (
                        <span className="mt-1 block">
                          <Stars value={Number(entry.rating)} />
                        </span>
                      )}
                      {where && (
                        <span className="mt-1.5 inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">
                          {where}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Block>
      )}

      {style.characters.length > 0 && (
        <Block title="Personagens favoritos">
          <ul className="no-scrollbar mt-3 flex gap-4 overflow-x-auto pb-1">
            {style.characters.map((c) => (
              <li key={c.id} className="w-24 shrink-0 text-center sm:w-28">
                <CharacterFace image={c.image} />
                <p className="mt-2 line-clamp-2 text-sm font-bold leading-tight">{c.name}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">{c.from}</p>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {best.length > 0 && (
        <Block title={isMe ? "Destaques da minha coleção" : "Destaques da coleção"}>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {best.map((l) => (
              <li key={l.id}>
                <Link
                  to="/titulo/$id"
                  params={{ id: l.title_id }}
                  title={l.titles.name}
                  aria-label={l.titles.name}
                  className="block transition-opacity hover:opacity-85"
                >
                  <Cover t={l.titles} className="w-full rounded-xl" />
                </Link>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {medals.length > 0 && (
        <Block title="Medalhas em destaque">
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-4">
            {medals.map(({ key, month, medal }) => (
              <li key={key} className="flex items-center gap-3 text-sm">
                <MedalIcon medal={medal} />
                <span>
                  <b className="block leading-tight">{medalName(medal)}</b>
                  <span className="text-xs text-muted-foreground">
                    {metalOf(medal)} · {medalWhen(month, medal)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {(fandoms.length > 0 || style.platforms.length > 0) && (
        <div className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
          {fandoms.length > 0 && (
            <Block title="Fandoms">
              <ul className="mt-3 flex flex-wrap gap-2">
                {fandoms.map((t) => (
                  <li key={t.id} className="max-w-full">
                    <Link
                      to="/titulo/$id"
                      params={{ id: t.id }}
                      className="flex items-center gap-2 rounded-full border border-border py-1 pl-1 pr-3 text-sm hover:border-primary"
                    >
                      <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full">
                        <CoverArt id={t.id} kind={t.kind as Kind} hue={t.hue} />
                        <CoverImage id={t.id} alt="" />
                      </span>
                      <span className="truncate">{t.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Block>
          )}
          {style.platforms.length > 0 && (
            <Block title="Plataformas">
              <ul className="mt-3 flex flex-wrap gap-2">
                {style.platforms.map((p) => (
                  <li key={p} className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold">
                    {p}
                  </li>
                ))}
              </ul>
            </Block>
          )}
        </div>
      )}
    </>
  );
}

export function CharacterFace({ image }: { image: string | null }) {
  return (
    <span className="relative grid aspect-square place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground">
      <UserRound className="h-1/2 w-1/2" aria-hidden />
      {image && (
        <img
          src={image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => (e.currentTarget.style.display = "none")}
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      )}
    </span>
  );
}

const dayName = (day: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));

export function ProfileActivities({
  userId,
  lib,
  posts,
}: {
  userId: string;
  lib: LibEntry[];
  posts: FeedPost[];
}) {
  const { data: log, isLoading } = useQuery({
    queryKey: ["universe", userId, "activity"],
    queryFn: () => profileActivity({ data: { userId } }),
  });
  if (isLoading) return <p className="mt-4 text-sm text-muted-foreground">Carregando…</p>;
  const list = activities(log ?? [], lib, posts);
  if (list.length === 0)
    return <p className="mt-4 text-sm text-muted-foreground">Nenhuma atividade ainda.</p>;
  const days = [...new Set(list.map((a) => a.day))];
  return (
    <div className="mt-5 max-w-2xl space-y-5">
      {days.map((day) => (
        <section key={day}>
          <h3 className="text-sm font-semibold text-muted-foreground">{dayName(day)}</h3>
          <ul className="mt-1 divide-y divide-border">
            {list
              .filter((a) => a.day === day)
              .map((a) => {
                const Icon = a.kind ? KIND_ICON[a.kind] : FileText;
                return (
                  <li key={a.key} className="flex items-start gap-3 py-2.5 text-sm">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0">
                      {a.text}{" "}
                      {a.title && (
                        <Link
                          to="/titulo/$id"
                          params={{ id: a.title.id }}
                          className="font-bold hover:underline"
                        >
                          {a.title.name}
                        </Link>
                      )}
                    </span>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function ProfileStats({ lib }: { lib: LibEntry[] }) {
  const s = stats(lib);
  if (lib.length === 0)
    return <p className="mt-4 text-sm text-muted-foreground">Ainda não há títulos para contar.</p>;
  const top = s.genres[0]?.n ?? 1;
  return (
    <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-2">
      <dl className="divide-y divide-border text-sm">
        {s.kinds.map((k) => (
          <div key={k.kind} className="flex justify-between gap-4 py-2.5">
            <dt>{kindPlural[k.kind]}</dt>
            <dd className="text-right">
              <b>{k.total}</b>
              <span className="text-muted-foreground">
                {" "}
                · {k.done}{" "}
                {k.kind === "jogo"
                  ? "concluídos"
                  : k.kind === "serie"
                    ? "assistidas"
                    : k.kind === "livro"
                      ? "lidos"
                      : "assistidos"}
              </span>
            </dd>
          </div>
        ))}
        {(
          [
            ["Em andamento", s.progress],
            ["Quero ver, jogar e ler", s.wishes],
            [
              `Nota média${s.rated ? ` (${s.rated} ${s.rated === 1 ? "nota" : "notas"})` : ""}`,
              s.average == null ? "sem notas" : s.average.toFixed(1).replace(".", ","),
            ],
          ] as const
        ).map(([l, v]) => (
          <div key={l} className="flex justify-between gap-4 py-2.5">
            <dt>{l}</dt>
            <dd className="font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      {s.genres.length > 0 && (
        <div>
          <h3 className="font-bold">Gêneros que mais aparecem</h3>
          <ul className="mt-3 space-y-3 text-sm">
            {s.genres.map((g) => (
              <li key={g.name}>
                <div className="flex justify-between gap-3">
                  <span>{g.name}</span>
                  <span className="text-muted-foreground">{g.n}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-[var(--geek)]"
                    style={{ width: `${(g.n / top) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
