import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// ---- fakes for the network: Supabase, server functions, TVMaze --------------------------
const calls: { table: string; op: string; args: unknown[] }[] = [];
type Result = unknown | ((selected: string) => unknown);
function chain(table: string, result: Result = { data: [], error: null }) {
  const c: Record<string, unknown> = {};
  let selected = "";
  for (const op of ["select", "eq", "match", "order", "limit", "in", "not", "or", "neq"])
    c[op] = (...args: unknown[]) => {
      if (op === "select") selected = String(args[0] ?? "");
      calls.push({ table, op, args });
      return c;
    };
  for (const op of ["upsert", "update", "delete", "insert"])
    c[op] = (...args: unknown[]) => (calls.push({ table, op, args }), c);
  c["maybeSingle"] = () => Promise.resolve({ data: null, error: null });
  c["single"] = () => Promise.resolve({ data: null, error: null });
  c["then"] = (res: (v: unknown) => unknown) =>
    Promise.resolve(typeof result === "function" ? result(selected) : result).then(res);
  return c;
}
// Rows the fake database returns for episode_ratings (each test sets them).
let ratingRows: Record<string, unknown>[] = [];
// episode_comments: an error means "table not created yet".
const NO_TABLE = { data: null, error: { code: "PGRST205", message: "missing" } };
let commentResult: unknown = NO_TABLE;
// follows: both "who I follow" and "who follows me" read these rows.
let followRows: { follower_id: string; following_id: string }[] = [];
// "people I follow" list (follows joined with profiles), used by the group member picker.
let followingRows: { profiles: Record<string, unknown> }[] = [];
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (t: string) =>
      chain(
        t,
        t === "episode_comments"
          ? commentResult
          : t === "follows"
            ? (selected: string) => ({
                data: selected.includes("profiles") ? followingRows : followRows,
                error: null,
              })
            : { data: t === "episode_ratings" ? ratingRows : [], error: null },
      ),
    auth: { getSession: async () => ({ data: {} }) },
  },
}));
// Watch counter: on/off per test, and record what gets saved.
const watch = { supported: false, saved: [] as number[][] };
vi.mock("@/lib/watch", () => ({
  FILM_SLOT: { season: 1, episode: 1 },
  useWatchSupport: () => watch.supported,
  saveWatchCount: vi.fn(async (_u: string, _t: string, s: number, e: number, n: number) => {
    watch.saved.push([s, e, n]);
  }),
  useFilmWatches: () => ({ data: 0 }),
  timesLabel: (n: number) => (n >= 2 ? `${n}x` : ""),
}));
vi.mock("@/lib/profile.functions", () => ({
  episodeStats: vi.fn(async () => []),
  uploadAvatar: vi.fn(async () => ({ url: "https://x/avatar.jpg" })),
  removeAvatar: vi.fn(async () => ({ ok: true })),
  // Shared comment list from the server: mirrors the fake table (error = table missing).
  listEpisodeComments: vi.fn(async () => {
    const r = commentResult as { data: unknown[] | null; error: unknown };
    return r.error ? { supported: false, comments: [] } : { supported: true, comments: r.data };
  }),
}));
vi.mock("@/lib/catalog.functions", () => ({
  filmCast: vi.fn(async () => [
    { actor: "Matthew McConaughey", character: "Joseph Cooper", image: null },
    { actor: "Anne Hathaway", character: "Amelia Brand", image: null },
  ]),
  titleShow: vi.fn(async () => ({ showId: 1 })),
  titleCover: vi.fn(async () => ({ url: null })),
}));
vi.mock("@/lib/lookup", () => ({
  findFilmCast: vi.fn(async () => [
    { actor: "Matthew McConaughey", character: "Joseph Cooper", image: null },
    { actor: "Anne Hathaway", character: "Amelia Brand", image: null },
  ]),
  findShow: vi.fn(async () => ({ id: 1 })),
}));
vi.mock("@/lib/tvmaze", () => ({
  useShowId: () => ({ data: 1, isLoading: false }),
  useEpisodes: () => ({
    data: [
      {
        id: 11,
        season: 1,
        number: 1,
        name: "Pilot",
        airdate: "2020-01-01",
        runtime: 50,
        image: null,
      },
      {
        id: 12,
        season: 1,
        number: 2,
        name: "Second",
        airdate: "2020-01-08",
        runtime: 50,
        image: null,
      },
    ],
    isLoading: false,
    isError: false,
  }),
  useCast: () => ({
    data: [
      {
        person: { id: 1, name: "Ator Um", image: null },
        character: { id: 2, name: "Heroína", image: { medium: "https://x/h.jpg" } },
      },
    ],
  }),
}));

import { SeriesEpisodes } from "@/components/app/Series";
import { FilmCast } from "@/components/app/FilmCast";
import { FollowButton } from "@/components/app/Follow";
import { PeoplePicker } from "@/components/app/PeoplePicker";

function wrap(ui: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  calls.length = 0;
  ratingRows = [];
  commentResult = NO_TABLE;
  followRows = [];
  followingRows = [];
  watch.supported = false;
  watch.saved = [];
  localStorage.clear();
});

describe("Vezes assistido (episódios)", () => {
  const episodes = (progress: { season: number | null; episode: number | null }) =>
    wrap(
      <SeriesEpisodes
        title={{ id: "dark", name: "Dark", year: 2017 }}
        userId="u1"
        progress={progress}
        onProgress={() => {}}
        saving={false}
      />,
    );

  it("marcar de novo um episódio já assistido salva 2x", async () => {
    watch.supported = true;
    episodes({ season: 1, episode: 1 });
    fireEvent.click(await screen.findByLabelText(/Episódio 1 assistido 1x/));
    await waitFor(() => expect(watch.saved).toEqual([[1, 1, 2]]));
  });

  it("mostra 3x para um episódio assistido três vezes", async () => {
    watch.supported = true;
    ratingRows = [{ season: 1, episode: 1, rating: null, best_character: null, watch_count: 3 }];
    episodes({ season: 1, episode: 1 });
    expect(await screen.findByText("3x")).toBeInTheDocument();
  });

  it("sem o campo no banco, tocar no último assistido desmarca como antes", async () => {
    let progressTo: (number | null)[] | null = null;
    wrap(
      <SeriesEpisodes
        title={{ id: "dark", name: "Dark", year: 2017 }}
        userId="u1"
        progress={{ season: 1, episode: 2 }}
        onProgress={(s, e) => (progressTo = [s, e])}
        saving={false}
      />,
    );
    fireEvent.click(await screen.findByLabelText("Desmarcar episódio 2"));
    await waitFor(() => expect(progressTo).toEqual([1, 1]));
    expect(watch.saved).toEqual([]);
  });

  it("toque duplo desmarca o episódio (e zera a contagem dele)", async () => {
    watch.supported = true;
    ratingRows = [{ season: 1, episode: 2, rating: null, best_character: null, watch_count: 3 }];
    let progressTo: (number | null)[] | null = null;
    wrap(
      <SeriesEpisodes
        title={{ id: "dark", name: "Dark", year: 2017 }}
        userId="u1"
        progress={{ season: 1, episode: 2 }}
        onProgress={(s, e) => (progressTo = [s, e])}
        saving={false}
      />,
    );
    const ep2 = await screen.findByLabelText(/Episódio 2 assistido 3x/);
    fireEvent.click(ep2);
    fireEvent.click(ep2);
    await waitFor(() => expect(progressTo).toEqual([1, 1]));
    await waitFor(() => expect(watch.saved).toEqual([[1, 2, 0]]));
  });

  it("toque duplo no primeiro episódio volta para 'não começou'", async () => {
    let progressTo: (number | null)[] | null = null;
    wrap(
      <SeriesEpisodes
        title={{ id: "dark", name: "Dark", year: 2017 }}
        userId="u1"
        progress={{ season: 1, episode: 2 }}
        onProgress={(s, e) => (progressTo = [s, e])}
        saving={false}
      />,
    );
    const ep1 = await screen.findByLabelText(/Desmarcar episódio 1|Episódio 1 assistido/);
    fireEvent.click(ep1);
    fireEvent.click(ep1);
    await waitFor(() => expect(progressTo).toEqual([1, null]));
  });

  it("um toque só não desmarca: soma mais uma vez", async () => {
    watch.supported = true;
    let progressTo: (number | null)[] | null = null;
    wrap(
      <SeriesEpisodes
        title={{ id: "dark", name: "Dark", year: 2017 }}
        userId="u1"
        progress={{ season: 1, episode: 2 }}
        onProgress={(s, e) => (progressTo = [s, e])}
        saving={false}
      />,
    );
    fireEvent.click(await screen.findByLabelText(/Episódio 2 assistido 1x/));
    await waitFor(() => expect(watch.saved).toEqual([[1, 2, 2]]));
    expect(progressTo).toBeNull();
  });
});

describe("Episódios de série", () => {
  it("abre a avaliação do episódio com estrelas e melhor personagem, e salva", async () => {
    wrap(
      <SeriesEpisodes
        title={{ id: "dark", name: "Dark", year: 2017 }}
        userId="u1"
        progress={{ season: null, episode: null }}
        onProgress={() => {}}
        saving={false}
      />,
    );
    const open = await screen.findAllByText("Avaliar episódio");
    fireEvent.click(open[0]!);
    expect(await screen.findByText("Sua nota")).toBeInTheDocument();
    expect(screen.getByText("Melhor personagem do episódio")).toBeInTheDocument();
    fireEvent.click(screen.getAllByLabelText("4 estrelas")[0]!);
    await waitFor(() =>
      expect(calls.some((c) => c.table === "episode_ratings" && c.op === "upsert")).toBe(true),
    );
    fireEvent.click(screen.getByTitle("Heroína"));
    await waitFor(() =>
      expect(
        calls.filter((c) => c.table === "episode_ratings" && c.op === "upsert").length,
      ).toBeGreaterThan(1),
    );
  });
});

describe("Comentários dos episódios", () => {
  const comment = {
    id: "c1",
    user_id: "u2",
    season: 1,
    episode: 1,
    body: "Que final!",
    created_at: new Date().toISOString(),
    profiles: { username: "ana", display_name: "Ana", avatar_hue: 10, avatar_url: null },
  };
  const openEpisode1 = async (progress: { season: number | null; episode: number | null }) => {
    wrap(
      <SeriesEpisodes
        title={{ id: "dark", name: "Dark", year: 2017 }}
        userId="u1"
        progress={progress}
        onProgress={() => {}}
        saving={false}
      />,
    );
    fireEvent.click((await screen.findAllByText("Avaliar episódio"))[0]!);
  };

  it("sem a tabela no banco, a seção de comentários não aparece", async () => {
    await openEpisode1({ season: null, episode: null });
    await screen.findByText("Sua nota");
    expect(screen.queryByText(/Comentários/)).not.toBeInTheDocument();
  });

  it("esconde comentários de quem ainda não assistiu, até tocar em mostrar", async () => {
    commentResult = { data: [comment], error: null };
    await openEpisode1({ season: null, episode: null });
    const warning = await screen.findByText(/podem ter/);
    expect(screen.queryByText("Que final!")).not.toBeInTheDocument();
    fireEvent.click(warning);
    expect(await screen.findByText("Que final!")).toBeInTheDocument();
  });

  it("mostra direto para quem já assistiu e envia um comentário", async () => {
    commentResult = { data: [comment], error: null };
    await openEpisode1({ season: 1, episode: 2 });
    expect(await screen.findByText("Que final!")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Comente o T1 · E1…"), {
      target: { value: "Também achei!" },
    });
    fireEvent.click(screen.getByLabelText("Enviar comentário"));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.table === "episode_comments" &&
            c.op === "insert" &&
            (c.args[0] as { body: string }).body === "Também achei!",
        ),
      ).toBe(true),
    );
  });
});

describe("Elenco do filme", () => {
  it("mostra o elenco e salva o destaque", async () => {
    wrap(
      <FilmCast
        title={{ id: "interestelar", name: "Interestelar", year: 2014 }}
        userId="u1"
        rating={0}
        onRate={() => {}}
      />,
    );
    const actor = await screen.findByText("Anne Hathaway");
    fireEvent.click(actor);
    await waitFor(() =>
      expect(calls.some((c) => c.table === "episode_ratings" && c.op === "upsert")).toBe(true),
    );
  });
});

describe("Seguir de volta", () => {
  const ana = { id: "ana", display_name: "Ana" };

  it("mostra 'Seguir de volta' quando a pessoa já segue você", async () => {
    followRows = [{ follower_id: "ana", following_id: "outra" }];
    wrap(<FollowButton meId="me" p={ana} />);
    expect(await screen.findByText("Seguir de volta")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Seguir de volta"));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.table === "follows" &&
            c.op === "insert" &&
            JSON.stringify(c.args[0]) ===
              JSON.stringify({ follower_id: "me", following_id: "ana" }),
        ),
      ).toBe(true),
    );
  });

  it("mostra 'Seguir' para quem não segue você e 'Seguindo' para quem você já segue", async () => {
    followRows = [];
    const { unmount } = wrap(<FollowButton meId="me" p={ana} />);
    expect(await screen.findByText("Seguir")).toBeInTheDocument();
    unmount();
    followRows = [{ follower_id: "x", following_id: "ana" }];
    wrap(<FollowButton meId="me" p={ana} />);
    expect(await screen.findByText("Seguindo")).toBeInTheDocument();
  });

  it("não mostra botão no seu próprio perfil", () => {
    const { container } = wrap(<FollowButton meId="me" p={{ id: "me", display_name: "Eu" }} />);
    expect(container.querySelector("button")).toBeNull();
  });
});

describe("Grupos: escolher pessoas", () => {
  it("lista quem você segue e seleciona ao tocar", async () => {
    let picked: string[] = [];
    followingRows = [
      {
        profiles: {
          id: "ana",
          username: "ana",
          display_name: "Ana",
          avatar_hue: 10,
          avatar_url: null,
        },
      },
      {
        profiles: {
          id: "bia",
          username: "bia",
          display_name: "Bia",
          avatar_hue: 90,
          avatar_url: null,
        },
      },
    ];
    wrap(<PeoplePicker meId="me" selected={[]} onChange={(ids) => (picked = ids)} />);
    fireEvent.click(await screen.findByText("Bia"));
    expect(picked).toEqual(["bia"]);
  });

  it("esconde quem já está no grupo", async () => {
    followingRows = [
      {
        profiles: {
          id: "ana",
          username: "ana",
          display_name: "Ana",
          avatar_hue: 10,
          avatar_url: null,
        },
      },
      {
        profiles: {
          id: "bia",
          username: "bia",
          display_name: "Bia",
          avatar_hue: 90,
          avatar_url: null,
        },
      },
    ];
    wrap(<PeoplePicker meId="me" selected={[]} onChange={() => {}} exclude={["ana"]} />);
    expect(await screen.findByText("Bia")).toBeInTheDocument();
    expect(screen.queryByText("Ana")).not.toBeInTheDocument();
  });
});
