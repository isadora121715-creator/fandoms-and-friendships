import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Fragment, useMemo, useState } from "react";
import { Plus, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Shell } from "@/components/app/Shell";
import { Avatar, Poster } from "@/components/app/bits";
import { ActivityCard } from "@/components/app/ActivityCard";
import { PostCard } from "@/components/app/PostCard";
import { Composer } from "@/components/app/Composer";
import { CompetitionCard } from "@/components/app/Competition";
import { QuestionCard, SuggestedLists } from "@/components/app/FeedStarters";
import { ContinueWatching } from "@/components/app/ContinueWatching";
import { FollowButton, FollowsYou } from "@/components/app/Follow";
import { TitlePicker } from "@/components/app/UniverseEditor";
import { useUniverse } from "@/components/app/Universe";
import { toast } from "sonner";
import { byRelevance, type FeedActivity } from "@/lib/activity";
import { activityFeed } from "@/lib/activity.functions";
import { discoveries, type Discovery } from "@/lib/discoveries";
import { questionOf } from "@/lib/questions";
import { MAX_FANDOMS } from "@/lib/universe";
import { saveUniverse } from "@/lib/universe.functions";
import {
  feedQuery,
  followingQuery,
  GENRES,
  kindLabel,
  kindPlural,
  libraryQuery,
  meQuery,
  postsForTitlesQuery,
  recsQuery,
  slugify,
  suggestionsQuery,
  titlesQuery,
  type FeedPost,
  type Kind,
  type LibEntry,
  type Profile,
  type Title,
} from "@/lib/db";

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({
    meta: [
      { title: "Feed — Lorebox" },
      { name: "description", content: "Resenhas e atualizações de quem você segue." },
      { property: "og:title", content: "Feed — Lorebox" },
      { property: "og:description", content: "Resenhas e atualizações de quem você segue." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Feed,
});

type Scope = "para-voce" | "seguindo" | "fandoms";
const TABS: { k: Scope; l: string }[] = [
  { k: "para-voce", l: "Para você" },
  { k: "seguindo", l: "Seguindo" },
  { k: "fandoms", l: "Fandoms" },
];
type Item = { at: string; userId: string; title: Title | null } & (
  { post: FeedPost; act?: never } | { act: FeedActivity; post?: never }
);
/** "Para você" shows a row of discoveries after this many cards. */
const EVERY = 4;

function Feed() {
  const { data: me } = useSuspenseQuery(meQuery);
  const [scope, setScope] = useState<Scope>("para-voce");
  const [kind, setKind] = useState<Kind | "all">("all");
  /** Fandoms tab: only one title ("t:" + id) or one community ("g:" + genre). */
  const [only, setOnly] = useState<string | null>(null);
  const { data: titles } = useQuery(titlesQuery);
  const { data: lib } = useQuery(libraryQuery(me.id));
  const { data: sugg } = useQuery(suggestionsQuery(me.id));
  const { data: recs } = useQuery(recsQuery(me.id));
  const { data: following } = useQuery(followingQuery(me.id));
  const { data: universe } = useUniverse(me.id);
  const fandoms = useMemo(() => universe?.style.fandoms ?? [], [universe]);

  const posts = useQuery(feedQuery(scope === "seguindo" ? "seguindo" : "todos", me.id));
  // Older posts about the person's fandoms, beyond the latest 50 of the site.
  const fandomPosts = useQuery({
    ...postsForTitlesQuery(`fandoms ${fandoms.join(" ")}`, fandoms),
    enabled: scope === "fandoms" && fandoms.length > 0,
  });
  const acts = useQuery({
    queryKey: ["feed", "activities", scope],
    queryFn: () => activityFeed({ data: { scope } }),
  });

  const items = useMemo(() => {
    const inFandom = (t: Title | null) =>
      !!t &&
      (only
        ? only === `t:${t.id}` || t.genres.some((g) => only === `g:${g}`)
        : fandoms.includes(t.id) || t.genres.some((g) => me.genres.includes(g)));
    const written = new Map(
      [...(posts.data ?? []), ...(scope === "fandoms" ? (fandomPosts.data ?? []) : [])].map((p) => [
        p.id,
        p,
      ]),
    );
    const all: Item[] = [
      ...[...written.values()].map((post) => ({
        at: post.created_at,
        userId: post.user_id,
        title: post.titles,
        post,
      })),
      ...(acts.data?.items ?? []).map((act) => ({
        at: act.created_at,
        userId: act.user.id,
        title: act.title,
        act,
      })),
    ];
    const shown = all.filter(
      (i) =>
        (kind === "all" || i.title?.kind === kind) && (scope !== "fandoms" || inFandom(i.title)),
    );
    if (scope !== "para-voce") return shown.sort((a, b) => b.at.localeCompare(a.at));
    return byRelevance(shown, {
      following: new Set((following ?? []).map((p) => p.id)),
      titles: new Set((lib ?? []).map((l) => l.title_id)),
      genres: new Set(me.genres),
    });
  }, [
    posts.data,
    fandomPosts.data,
    acts.data,
    scope,
    kind,
    only,
    fandoms,
    me.genres,
    following,
    lib,
  ]);

  const rows = useMemo(
    () =>
      scope === "para-voce" && titles && lib
        ? discoveries(
            kind === "all" ? titles : titles.filter((t) => t.kind === kind),
            lib,
            me.genres,
          )
        : [],
    [scope, titles, lib, kind, me.genres],
  );
  const loading = posts.isLoading || acts.isLoading;
  const question = questionOf();
  const [answering, setAnswering] = useState(false);
  // An empty tab shows what the rest of the site is doing instead of ending there.
  const empty = !loading && items.length === 0;
  const elsewhere = useQuery({
    queryKey: ["feed", "activities", "para-voce"],
    queryFn: () => activityFeed({ data: { scope: "para-voce" } }),
    enabled: empty && scope !== "para-voce",
  });
  const everyone = useQuery({
    ...feedQuery("todos", me.id),
    enabled: empty && scope === "seguindo",
  });
  const meanwhile = useMemo(() => {
    if (scope === "para-voce" || !empty) return [];
    const all: Item[] = [
      ...(everyone.data ?? posts.data ?? []).map((post) => ({
        at: post.created_at,
        userId: post.user_id,
        title: post.titles,
        post,
      })),
      ...(elsewhere.data?.items ?? []).map((act) => ({
        at: act.created_at,
        userId: act.user.id,
        title: act.title,
        act,
      })),
    ];
    return all
      .filter((i) => kind === "all" || i.title?.kind === kind)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8);
  }, [scope, empty, everyone.data, posts.data, elsewhere.data, kind]);
  const ask = (
    <QuestionCard
      question={question}
      answering={answering}
      onAnswer={() => {
        setAnswering(true);
        document.getElementById("publicar")?.scrollIntoView({ block: "center" });
      }}
    />
  );
  const card = (i: Item) =>
    i.post ? (
      <PostCard key={i.post.id} p={i.post} meId={me.id} />
    ) : (
      <ActivityCard key={i.act.id} a={i.act} meId={me.id} />
    );
  const people = sugg && sugg.length > 0 && (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="font-bold">Quem seguir</h3>
      {sugg.map((u) => (
        <FollowRow key={u.id} u={u} meId={me.id} />
      ))}
    </section>
  );

  return (
    <Shell>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          {me.genres.length === 0 && <Welcome me={me} libCount={lib?.length ?? 0} />}
          <div role="tablist" aria-label="Feed" className="flex border-b border-border">
            {TABS.map((t) => (
              <button
                key={t.k}
                role="tab"
                aria-selected={scope === t.k}
                onClick={() => setScope(t.k)}
                className={`flex-1 whitespace-nowrap border-b-2 px-3 py-2.5 sm:flex-none sm:px-6 ${scope === t.k ? "border-primary font-bold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {t.l}
              </button>
            ))}
          </div>

          {scope === "para-voce" && (
            <>
              <ContinueWatching userId={me.id} />
              <CompetitionCard meId={me.id} />
            </>
          )}
          {scope === "fandoms" && (
            <FandomBar
              me={me}
              titles={titles ?? []}
              lib={lib ?? []}
              only={only}
              setOnly={setOnly}
            />
          )}
          {(scope !== "fandoms" || answering) && (
            <div id="publicar">
              <Composer
                me={me}
                question={answering ? question : null}
                onAnswered={() => setAnswering(false)}
              />
            </div>
          )}
          {(scope === "para-voce" || empty) && ask}

          <div className="flex gap-1">
            {(["all", "jogo", "serie", "filme", "livro"] as const).map((k) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={`rounded-full px-3 py-1.5 text-sm ${kind === k ? "bg-accent font-semibold text-foreground" : "text-muted-foreground"}`}
              >
                {k === "all" ? "Tudo" : kindPlural[k]}
              </button>
            ))}
          </div>

          {loading && <p className="text-sm text-muted-foreground">Carregando…</p>}
          {acts.isError && (
            <p className="text-sm text-muted-foreground">
              As atividades não carregaram. Atualize a página para tentar de novo.
            </p>
          )}
          {!loading && items.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
              {scope === "seguindo" ? (
                <>
                  Quem você segue ainda não fez nada por aqui.{" "}
                  <Link to="/descobrir" className="font-semibold text-foreground underline">
                    Encontrar pessoas
                  </Link>
                </>
              ) : scope === "fandoms" ? (
                "Ainda não há publicações nem atividades destes fandoms. Escolha outros acima ou publique sobre um deles."
              ) : (
                "Ainda não há novidades. Comece por estas sugestões ou marque algo na sua biblioteca."
              )}
            </div>
          )}
          {scope === "para-voce" ? (
            <>
              {Array.from(
                { length: Math.max(Math.ceil(items.length / EVERY), loading ? 0 : rows.length) },
                (_, n) => (
                  <Fragment key={n}>
                    {items.slice(n * EVERY, (n + 1) * EVERY).map(card)}
                    {rows[n] && <DiscoveryRow {...rows[n]} />}
                    {n === 0 && people && <div className="lg:hidden">{people}</div>}
                    {n === 1 && <SuggestedLists />}
                  </Fragment>
                ),
              )}
            </>
          ) : (
            items.map(card)
          )}
          {empty && scope !== "para-voce" && (
            <>
              {meanwhile.length > 0 && (
                <h2 className="pt-2 text-lg font-bold">Enquanto isso, na comunidade</h2>
              )}
              {meanwhile.map(card)}
              <SuggestedLists />
            </>
          )}
        </div>
        <aside className="space-y-4">
          {recs && recs.length > 0 && (
            <div className="rounded-xl border border-primary/40 bg-accent p-4 text-sm">
              <h3 className="mb-2 flex items-center gap-2 font-bold">
                <Send className="h-4 w-4 text-primary" />
                Recomendados para você
              </h3>
              {recs.map((r) => (
                <Link
                  key={r.id}
                  to="/titulo/$id"
                  params={{ id: r.titles.id }}
                  className="mt-2 block rounded-lg bg-card/60 p-2"
                >
                  <b>{r.from.display_name}</b> recomendou{" "}
                  <span className="text-primary">{r.titles.name}</span>
                  {r.message && <p className="text-muted-foreground">“{r.message}”</p>}
                </Link>
              ))}
            </div>
          )}
          {people && (
            <div className={scope === "para-voce" ? "hidden lg:block" : undefined}>{people}</div>
          )}
        </aside>
      </div>
    </Shell>
  );
}

function DiscoveryRow({ name, titles }: Discovery) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="font-bold">{name}</h3>
      <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pt-1">
        {titles.map((t) => (
          <li key={t.id} className="w-28 shrink-0">
            <Poster t={t} showName={false} />
            <p className="mt-1.5 line-clamp-2 text-sm font-semibold leading-tight">{t.name}</p>
            <p className="text-xs text-muted-foreground">{kindLabel[t.kind as Kind]}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The titles and communities the Fandoms tab follows. */
function FandomBar({
  me,
  titles,
  lib,
  only,
  setOnly,
}: {
  me: Profile;
  titles: Title[];
  lib: LibEntry[];
  only: string | null;
  setOnly: (v: string | null) => void;
}) {
  const qc = useQueryClient();
  const { data: universe } = useUniverse(me.id);
  const [adding, setAdding] = useState(false);
  const fandoms = universe?.style.fandoms ?? [];
  const add = useMutation({
    mutationFn: (id: string) =>
      saveUniverse({
        data: { style: { ...universe!.style, fandoms: [...fandoms, id] }, photo: null },
      }),
    onSuccess: async () => {
      setAdding(false);
      toast.success("Fandom adicionado");
      await qc.invalidateQueries({ queryKey: ["universe", me.id] });
      await qc.invalidateQueries({ queryKey: ["feed"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const chips = [
    ...fandoms.flatMap((id) => {
      const t = titles.find((x) => x.id === id);
      return t ? [{ k: `t:${id}`, l: t.name }] : [];
    }),
    ...me.genres.map((g) => ({ k: `g:${g}`, l: g })),
  ];
  const chip = (on: boolean) =>
    `shrink-0 rounded-full px-3 py-1.5 text-sm ${on ? "bg-brand font-semibold text-primary-foreground" : "border border-border hover:border-primary"}`;
  const genre = only?.startsWith("g:") ? only.slice(2) : null;
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">
        {chips.length
          ? "Novidades dos seus fandoms e das comunidades dos seus gêneros favoritos."
          : "Escolha seus fandoms para ver aqui o que as pessoas fazem e falam sobre eles."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {chips.length > 0 && (
          <button aria-pressed={!only} onClick={() => setOnly(null)} className={chip(!only)}>
            Todos
          </button>
        )}
        {chips.map((c) => (
          <button
            key={c.k}
            aria-pressed={only === c.k}
            onClick={() => setOnly(only === c.k ? null : c.k)}
            className={chip(only === c.k)}
          >
            {c.l}
          </button>
        ))}
        {universe?.supported && fandoms.length < MAX_FANDOMS && (
          <button
            aria-expanded={adding}
            onClick={() => setAdding(!adding)}
            className="flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1.5 text-sm hover:border-primary"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar fandom
          </button>
        )}
      </div>
      {genre && (
        <Link
          to="/comunidades/$slug"
          params={{ slug: slugify(genre) }}
          className="mt-3 inline-block text-sm font-semibold underline underline-offset-4"
        >
          Abrir a comunidade {genre}
        </Link>
      )}
      {adding && (
        <div className="mt-4">
          <TitlePicker
            lib={lib}
            skip={fandoms}
            label="Buscar jogo, série, filme ou livro"
            onPick={(t) => !add.isPending && add.mutate(t.id)}
          />
        </div>
      )}
    </section>
  );
}

function FollowRow({ u, meId }: { u: Profile; meId: string }) {
  return (
    <div className="mt-3 flex items-center gap-3">
      <Link
        to="/u/$username"
        params={{ username: u.username }}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <Avatar name={u.display_name} hue={u.avatar_hue} size={32} src={u.avatar_url} />
        <div className="min-w-0 text-sm">
          <b className="block truncate">{u.display_name}</b>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            @{u.username} <FollowsYou meId={meId} userId={u.id} />
          </p>
        </div>
      </Link>
      <FollowButton meId={meId} p={u} size="sm" />
    </div>
  );
}

/** First-run journey: pick favorite genres, then log a few titles. */
function Welcome({ me, libCount }: { me: Profile; libCount: number }) {
  const qc = useQueryClient();
  const [genres, setGenres] = useState<string[]>([]);
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").update({ genres }).eq("id", me.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Gêneros salvos! Agora marque alguns títulos.");
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="rounded-xl border border-primary/50 bg-accent p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">Boas-vindas</p>
      <h2 className="mt-1 text-lg font-bold">Olá, {me.display_name}! Do que você gosta?</h2>
      <p className="text-sm text-muted-foreground">
        Escolha seus gêneros favoritos para recebermos boas recomendações e pessoas para seguir.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {GENRES.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() =>
              setGenres(genres.includes(g) ? genres.filter((x) => x !== g) : [...genres, g])
            }
            className={`rounded-full px-3 py-1 text-xs ${genres.includes(g) ? "bg-brand text-primary-foreground" : "border border-border bg-card text-muted-foreground"}`}
          >
            {g}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={() => m.mutate()}
          disabled={genres.length === 0 || m.isPending}
          className="rounded-lg bg-brand px-4 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          Salvar gêneros
        </button>
        <Link to="/explorar" className="text-sm text-primary">
          {libCount < 5
            ? `Marcar títulos que já viu ou jogou (${libCount}/5)`
            : "Explorar catálogo"}
        </Link>
      </div>
    </div>
  );
}
