import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Camera,
  GitCompareArrows,
  Lock,
  Palette,
  Pencil,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  GENRES,
  libraryQuery,
  profileByUsernameQuery,
  savedPostsQuery,
  userPostsQuery,
  kindLabel,
  type Kind,
  type LibEntry,
  type Profile,
} from "@/lib/db";
import { Avatar } from "./bits";
import { PostCard } from "./PostCard";
import { AvatarPicker } from "./AvatarPicker";
import { FavoriteShelves, LibraryShelf } from "./ProfileShelves";
import { ProfileMedals, useProfileMedals } from "./Medals";
import { ProfileLists, useListsSupport } from "./Lists";
import { OurLore } from "./OurLore";
import { ProfileDiaries, useHasDiaries } from "./Diary";
import { ProfileTierLists, useTierSupport } from "./TierLists";
import { BlockedNotice, PersonActions, useProfileAccess } from "./Safety";
import { ActivityCard, savedActivitiesQuery } from "./ActivityCard";
import { GeekCard } from "./GeekCard";
import { LibrarySummary } from "./LibrarySummary";
import { MemberCard } from "./MemberCard";
import {
  BannerArt,
  ProfileActivities,
  ProfileStats,
  UniverseOverview,
  useUniverse,
} from "./Universe";
import { UniverseEditor, type Draft } from "./UniverseEditor";
import { chosenMedals, DEFAULT_STYLE, inProgress } from "@/lib/universe";
import { FollowButton, FollowLists, FollowsYou, type FollowTab } from "./Follow";

type Tab =
  | Kind
  | "medalhas"
  | "estatisticas"
  | "atividades"
  | "tier"
  | "diarios"
  | "listas"
  | "posts"
  | "salvos";
const tabs: { k: Tab; l: string; own?: boolean }[] = [
  { k: "jogo", l: "Jogos" },
  { k: "serie", l: "Séries" },
  { k: "filme", l: "Filmes" },
  { k: "livro", l: "Livros" },
  { k: "medalhas", l: "Medalhas" },
  { k: "tier", l: "Tier lists" },
  { k: "diarios", l: "Diários" },
  { k: "listas", l: "Listas" },
  { k: "posts", l: "Publicações" },
  { k: "estatisticas", l: "Estatísticas" },
  { k: "atividades", l: "Atividades" },
  { k: "salvos", l: "Salvos", own: true },
];

const NO_ENTRIES: LibEntry[] = [];

export function ProfileView({ username, me }: { username: string; me: Profile }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(profileByUsernameQuery(username));
  const p = data?.profile;
  const { data: lib } = useQuery({ ...libraryQuery(p?.id ?? ""), enabled: !!p });
  const { data: posts } = useQuery({ ...userPostsQuery(p?.id ?? ""), enabled: !!p });
  const [tab, setTab] = useState<Tab>("jogo");
  const [editing, setEditing] = useState(false);
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const isMe = p?.id === me.id;
  const { data: universe } = useUniverse(p?.id ?? "");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [card, setCard] = useState(false);
  const [lore, setLore] = useState(false);
  const { data: saved } = useQuery({
    ...savedPostsQuery(me.id),
    enabled: isMe && tab === "salvos",
  });
  const { data: savedActs } = useQuery({
    ...savedActivitiesQuery,
    enabled: isMe && tab === "salvos",
  });
  const [lists, setLists] = useState<FollowTab | null>(null);
  useEffect(() => {
    setLists(null);
    setDraft(null);
    setCard(false);
    setLore(false);
  }, [username]);
  const hasLists = useListsSupport(p?.id ?? "");
  const medals = useProfileMedals(p?.id ?? "");
  const hasTiers = useTierSupport(p?.id ?? "");
  const hasDiaries = useHasDiaries(p?.id ?? "", isMe);
  const access = useProfileAccess(p && !isMe ? p.id : null);

  if (isLoading) return <p className="text-muted-foreground">Carregando…</p>;
  if (!p) return <p className="py-20 text-center text-muted-foreground">Perfil não encontrado.</p>;
  if (access?.blockedByMe) return <BlockedNotice p={p} />;

  // While customizing, the page shows the choices before they are saved.
  const style = draft?.style ?? universe?.style ?? DEFAULT_STYLE;
  const photo = draft?.photo ?? universe?.photo ?? null;
  const shelfTheme = style.shelfTheme ?? style.theme;
  const owned = chosenMedals(medals, style.medals);
  const visibleTabs = tabs.filter(
    (t) =>
      !access?.hidden &&
      (!t.own || isMe) &&
      (!(t.k in kindLabel) || (style.shelves as string[]).includes(t.k)) &&
      (t.k !== "listas" || hasLists) &&
      (t.k !== "diarios" || hasDiaries) &&
      (t.k !== "medalhas" || medals.length > 0) &&
      (t.k !== "tier" || hasTiers) &&
      (t.k !== "atividades" || isMe || !style.hideActivity),
  );
  const current = visibleTabs.some((t) => t.k === tab) ? tab : (visibleTabs[0]?.k ?? "posts");
  const pill =
    "flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary";

  return (
    <div>
      <div data-geek={style.theme}>
        <div className="relative h-52 overflow-hidden rounded-2xl bg-muted sm:h-72">
          {universe && <BannerArt style={style} photo={photo} lib={lib ?? []} />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <div className="absolute inset-x-4 bottom-4 flex items-end gap-3 sm:inset-x-6 sm:gap-4">
            {isMe ? (
              <button
                type="button"
                onClick={() => setPickingAvatar(!pickingAvatar)}
                className="group relative shrink-0 rounded-full"
                aria-label="Trocar foto do perfil"
                title="Trocar foto do perfil"
              >
                <Avatar name={p.display_name} hue={p.avatar_hue} size={88} src={p.avatar_url} />
                <span className="absolute bottom-0 right-0 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground shadow">
                  <Camera className="h-4 w-4" />
                </span>
              </button>
            ) : (
              <span className="shrink-0">
                <Avatar name={p.display_name} hue={p.avatar_hue} size={88} src={p.avatar_url} />
              </span>
            )}
            <div className="min-w-0 pb-1 text-white">
              <h1 className="line-clamp-2 text-2xl font-extrabold leading-tight sm:text-3xl">
                {p.display_name}
              </h1>
              <p className="truncate text-white/80">@{p.username}</p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <FollowsYou meId={me.id} userId={p.id} />
            {p.bio && <p className="max-w-prose text-muted-foreground">{p.bio}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {p.genres.map((g) => (
                <span key={g} className="rounded-full bg-accent px-3 py-0.5 text-xs">
                  {g}
                </span>
              ))}
            </div>
          </div>
          {isMe ? (
            <div className="flex flex-wrap gap-2 sm:max-w-xs sm:justify-end">
              {universe?.supported && (
                <button
                  type="button"
                  aria-expanded={!!draft}
                  onClick={() => setDraft(draft ? null : { style: universe.style, photo: null })}
                  className={pill}
                >
                  <Palette className="h-3.5 w-3.5" />
                  Personalizar
                </button>
              )}
              <button
                type="button"
                aria-expanded={card}
                onClick={() => setCard(!card)}
                className={pill}
              >
                <Share2 className="h-3.5 w-3.5" />
                Cartão geek
              </button>
              <button type="button" onClick={() => setEditing(!editing)} className={pill}>
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </button>
              <Link to="/privacidade" className={pill}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Privacidade
              </Link>
            </div>
          ) : (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {!access?.hidden && (
                <button
                  type="button"
                  aria-expanded={lore}
                  onClick={() => setLore(!lore)}
                  className="flex items-center gap-1.5 rounded-full border border-primary px-3 py-1.5 text-xs font-semibold text-primary"
                >
                  <GitCompareArrows className="h-3.5 w-3.5" /> Nosso Lore
                </button>
              )}
              <FollowButton meId={me.id} p={p} />
              <PersonActions p={p} />
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-y-4 border-b border-border pb-5 text-center text-sm sm:grid-cols-4">
          <div>
            <b className="geek-number block text-2xl">{lib?.length ?? 0}</b>
            {lib?.length === 1 ? "Título" : "Títulos"}
          </div>
          {(
            [
              [
                "seguidores",
                data.followerIds.length,
                data.followerIds.length === 1 ? "Seguidor" : "Seguidores",
              ],
              ["seguindo", data.following, "Seguindo"],
            ] as const
          ).map(([k, n, label]) => (
            <button
              key={k}
              type="button"
              aria-expanded={lists === k}
              onClick={() => setLists(lists === k ? null : k)}
              className={`hover:underline ${lists === k ? "underline" : ""}`}
            >
              <b className="block text-2xl">{n}</b>
              {label}
            </button>
          ))}
          <div>
            <b className="block text-2xl">{(lib ?? []).filter(inProgress).length}</b>
            Em andamento
          </div>
        </div>
      </div>
      {draft && isMe && (
        <UniverseEditor
          userId={p.id}
          draft={draft}
          savedPhoto={universe?.photo ?? null}
          onChange={setDraft}
          onClose={() => setDraft(null)}
          lib={lib ?? []}
          medals={owned}
        />
      )}
      {card && isMe && (
        <GeekCard
          p={p}
          lib={lib ?? NO_ENTRIES}
          style={style}
          photo={photo}
          onClose={() => setCard(false)}
        />
      )}
      {lore && !isMe && !access?.hidden && (
        <OurLore key={p.id} me={me} p={p} lib={lib} onClose={() => setLore(false)} />
      )}
      {lists && (
        <FollowLists userId={p.id} meId={me.id} tab={lists} onClose={() => setLists(null)} />
      )}
      {pickingAvatar && isMe && (
        <div className="mt-5 max-w-xl rounded-xl border border-border bg-card p-4">
          <div className="mb-2 flex justify-end">
            <button
              type="button"
              onClick={() => setPickingAvatar(false)}
              aria-label="Fechar"
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <AvatarPicker
            p={p}
            name={p.display_name}
            hue={p.avatar_hue}
            setHue={() => {}}
            showHue={false}
          />
        </div>
      )}
      {editing && isMe && <EditProfile p={p} onDone={() => setEditing(false)} />}

      {access?.hidden && (
        <p className="mt-8 flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          <Lock className="h-4 w-4 shrink-0" />
          Este perfil é restrito. A biblioteca, as publicações e as listas só aparecem para quem a
          pessoa escolheu.
        </p>
      )}
      {!access?.hidden && (
        <>
          <MemberCard key={p.id} p={p} isMe={isMe} />
          <LibrarySummary
            lib={lib ?? NO_ENTRIES}
            name={p.display_name}
            isMe={isMe}
            onMore={() => {
              setTab("estatisticas");
              document.getElementById("abas-do-perfil")?.scrollIntoView({ block: "start" });
            }}
          />
          <UniverseOverview
            style={style}
            lib={lib ?? []}
            medals={owned.shown}
            isMe={isMe}
            name={p.display_name}
          />
          <div data-geek={shelfTheme}>
            <FavoriteShelves lib={lib ?? []} show={style.shelves} />
          </div>
        </>
      )}

      <div
        id="abas-do-perfil"
        className="mt-8 flex scroll-mt-20 gap-1 overflow-x-auto border-b border-border"
      >
        {visibleTabs.map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className={`shrink-0 border-b-2 px-4 py-2 text-sm ${current === t.k ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
          >
            {t.l}
          </button>
        ))}
      </div>
      {access?.hidden ? null : current === "medalhas" ? (
        <ProfileMedals months={medals} />
      ) : current === "tier" ? (
        <ProfileTierLists userId={p.id} isMe={isMe} />
      ) : current === "diarios" ? (
        <ProfileDiaries key={p.id} userId={p.id} isMe={isMe} />
      ) : current === "listas" ? (
        <ProfileLists userId={p.id} isMe={isMe} />
      ) : current === "estatisticas" ? (
        <div data-geek={style.theme}>
          <ProfileStats lib={lib ?? []} />
        </div>
      ) : current === "atividades" ? (
        <ProfileActivities userId={p.id} lib={lib ?? []} posts={posts ?? []} />
      ) : current === "salvos" ? (
        <div className="mt-4 max-w-2xl space-y-3">
          {saved?.length === 0 && savedActs?.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Você ainda não salvou nenhuma publicação. Toque no marcador de um post ou atividade
              para guardar aqui.
            </p>
          )}
          {savedActs?.map((x) => (
            <ActivityCard key={x.id} a={x} meId={me.id} />
          ))}
          {saved?.map((x) => (
            <PostCard key={x.id} p={x} meId={me.id} />
          ))}
        </div>
      ) : current === "posts" ? (
        <div className="mt-4 max-w-2xl space-y-3">
          {posts?.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma publicação ainda.</p>
          )}
          {posts?.map((x) => (
            <PostCard key={x.id} p={x} meId={me.id} />
          ))}
        </div>
      ) : (
        <div data-geek={shelfTheme}>
          <LibraryShelf lib={lib ?? []} kind={current} />
        </div>
      )}
    </div>
  );
}

function EditProfile({ p, onDone }: { p: Profile; onDone: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(p.display_name);
  const [bio, setBio] = useState(p.bio);
  const [genres, setGenres] = useState<string[]>(p.genres);
  const [hue, setHue] = useState(p.avatar_hue);
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: name.trim() || p.username,
          bio: bio.slice(0, 300),
          genres,
          avatar_hue: hue,
        })
        .eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["me"] });
      toast.success("Perfil atualizado");
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="mt-6 max-w-xl space-y-3 rounded-xl border border-border bg-card p-4">
      <AvatarPicker p={p} name={name} hue={hue} setHue={setHue} />
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={50}
        placeholder="Nome"
        className="w-full rounded-md border border-input bg-muted px-3 py-2 text-sm"
      />
      <textarea
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        maxLength={300}
        placeholder="Biografia"
        className="w-full rounded-md border border-input bg-muted px-3 py-2 text-sm"
      />
      <p className="text-xs text-muted-foreground">Gêneros favoritos</p>
      <div className="flex flex-wrap gap-2">
        {[...GENRES, ...p.genres.filter((g) => !GENRES.includes(g))].map((g) => (
          <button
            key={g}
            type="button"
            onClick={() =>
              setGenres(genres.includes(g) ? genres.filter((x) => x !== g) : [...genres, g])
            }
            className={`rounded-full px-3 py-1 text-xs ${genres.includes(g) ? "bg-brand text-primary-foreground" : "border border-border text-muted-foreground"}`}
          >
            {g}
          </button>
        ))}
      </div>
      <button
        onClick={() => m.mutate()}
        className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        Salvar
      </button>
    </div>
  );
}
