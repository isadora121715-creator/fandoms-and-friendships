import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDown, MessageSquare, X } from "lucide-react";
import { libraryQuery, type LibEntry, type Profile, type Title } from "@/lib/db";
import { loreOf, MIN_TITLES, type Lore, type Opinion } from "@/lib/lore";
import { cn } from "@/lib/utils";
import { Avatar, Stars } from "./bits";
import { Cover } from "./Club";
import { inboxQuery } from "./Safety";

const FIRST = 3;
const stars = (n: number) => n.toLocaleString("pt-BR");

function Side({ p, name }: { p: Profile; name: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
      <Avatar name={p.display_name} hue={p.avatar_hue} src={p.avatar_url} size={56} />
      <b className="line-clamp-2 max-w-full break-words text-sm leading-tight">{name}</b>
    </div>
  );
}

/** One line of the comparison. Tapping it shows what is behind the number. */
function Row({
  label,
  count,
  children,
}: {
  label: string;
  count: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button
        type="button"
        disabled={!count}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 py-2.5 text-left enabled:hover:text-primary"
      >
        <span className="min-w-0 flex-1">{label}</span>
        <b className="tabular-nums">{count}</b>
        <ChevronDown
          aria-hidden
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            open && "rotate-180",
            !count && "invisible",
          )}
        />
      </button>
      {open && <div className="pb-3">{children}</div>}
    </li>
  );
}
function Covers({ titles }: { titles: Title[] }) {
  return (
    <ul className="grid max-h-80 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
      {titles.map((t) => (
        <li key={t.id} className="min-w-0">
          <Cover t={t} />
          <span className="mt-1 line-clamp-2 text-xs leading-tight">{t.name}</span>
        </li>
      ))}
    </ul>
  );
}

function OpinionItem({ o, p, canTalk }: { o: Opinion; p: Profile; canTalk: boolean }) {
  const line = (who: string, n: number, mine: boolean) => (
    <div className={cn("flex items-center gap-2 text-sm", !mine && "text-muted-foreground")}>
      <span className="min-w-0 truncate">{who}:</span>
      <div aria-hidden className="shrink-0">
        <Stars value={n} />
      </div>
      <span className="shrink-0 tabular-nums">{stars(n)}</span>
    </div>
  );
  return (
    <li className="flex gap-3">
      <Cover t={o.title} className="w-14 self-start" />
      <div className="min-w-0 flex-1 space-y-1">
        <b className="block break-words leading-tight">{o.title.name}</b>
        {line("Você", o.mine, true)}
        {line(p.display_name, o.theirs, false)}
        {canTalk && (
          <Link
            to="/mensagens/$id"
            params={{ id: p.id }}
            search={{ sobre: o.title.id }}
            className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-primary hover:underline"
          >
            <MessageSquare className="h-3.5 w-3.5" /> Puxar assunto
          </Link>
        )}
      </div>
    </li>
  );
}

export function LoreCard({
  lore,
  me,
  p,
  canTalk,
  onClose,
}: {
  lore: Lore;
  me: Profile;
  p: Profile;
  canTalk: boolean;
  onClose: () => void;
}) {
  const [all, setAll] = useState(false);
  const { common, different, rated } = lore;
  return (
    <section
      aria-label="Nosso Lore"
      className="mt-5 max-w-2xl rounded-2xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold">Nosso Lore</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex items-start gap-2 text-center">
        <Side p={me} name="Você" />
        <div className="shrink-0 pt-1">
          <b className="block text-3xl font-extrabold text-primary">
            {lore.score === null ? "—" : `${lore.score}%`}
          </b>
          <span className="text-sm text-muted-foreground">Compatibilidade</span>
        </div>
        <Side p={p} name={p.display_name} />
      </div>
      {lore.score === null && (
        <p className="mt-3 text-center text-sm text-muted-foreground">
          A porcentagem aparece quando cada um tiver pelo menos {MIN_TITLES} títulos na biblioteca.
        </p>
      )}

      <ul className="mt-4 border-t border-border pt-2">
        <Row label="Jogos em comum" count={common.jogo.length}>
          <Covers titles={common.jogo} />
        </Row>
        <Row label="Filmes em comum" count={common.filme.length}>
          <Covers titles={common.filme} />
        </Row>
        <Row label="Séries em comum" count={common.serie.length}>
          <Covers titles={common.serie} />
        </Row>
        <Row label="Gêneros compartilhados" count={lore.genres.length}>
          <ul className="flex flex-wrap gap-2">
            {lore.genres.map((g) => (
              <li key={g} className="rounded-full bg-accent px-3 py-0.5 text-sm">
                {g}
              </li>
            ))}
          </ul>
        </Row>
      </ul>

      <div className="mt-2 border-t border-border pt-4">
        <h3 className="font-bold">Opiniões diferentes</h3>
        {different.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {rated === 0
              ? "Vocês ainda não deram nota para um mesmo título."
              : rated === 1
                ? "Vocês deram notas parecidas para o único título que os dois avaliaram."
                : `Vocês deram notas parecidas para os ${rated} títulos que os dois avaliaram.`}
          </p>
        ) : (
          <ul className="mt-3 space-y-4">
            {(all ? different : different.slice(0, FIRST)).map((o) => (
              <OpinionItem key={o.title.id} o={o} p={p} canTalk={canTalk} />
            ))}
          </ul>
        )}
        {different.length > FIRST && (
          <button
            type="button"
            onClick={() => setAll(!all)}
            className="mt-4 text-sm font-semibold text-primary"
          >
            {all ? "Mostrar menos" : `Ver mais ${different.length - FIRST}`}
          </button>
        )}
      </div>
    </section>
  );
}

/** The comparison between you and the person whose profile is open. */
export function OurLore({
  me,
  p,
  lib,
  onClose,
}: {
  me: Profile;
  p: Profile;
  lib: LibEntry[] | undefined;
  onClose: () => void;
}) {
  const { data: mine, isError } = useQuery(libraryQuery(me.id));
  const { data: inbox } = useQuery(inboxQuery);
  const lore = useMemo(
    () => mine && lib && loreOf({ genres: me.genres, lib: mine }, { genres: p.genres, lib }),
    [mine, lib, me.genres, p.genres],
  );
  if (!lore)
    return (
      <p className="mt-5 text-sm text-muted-foreground">
        {isError ? "Não deu para comparar agora. Tente de novo em instantes." : "Comparando…"}
      </p>
    );
  return <LoreCard lore={lore} me={me} p={p} canTalk={!!inbox?.supported} onClose={onClose} />;
}
