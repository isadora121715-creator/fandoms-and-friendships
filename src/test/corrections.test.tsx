import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/catalog.functions", () => ({ importTitle: vi.fn(), searchWeb: vi.fn() }));
vi.mock("@/components/app/Universe", () => ({ Cover: () => null }));

import { TitleSearch, startingTitles } from "@/components/app/TitleSearch";
import { SEED_TITLES } from "@/lib/catalog-data";
import { countCommunities } from "@/lib/community.functions";
import { titlesQuery, type LibEntry, type Title } from "@/lib/db";
import { EXTERNAL_IDS } from "@/lib/external-ids";
import { byPeriod, noticeLink, noticeText, type Notice } from "@/lib/notifications";
import { answerTo, COMMUNITY_QUESTIONS, questionOf } from "@/lib/questions";
import { externalId, findSame, MERGED } from "@/lib/same-title";

afterEach(cleanup);
Element.prototype.scrollIntoView = () => {};
const title = (id: string, name = id, kind = "jogo", year = 0): Title => ({
  id,
  name,
  kind,
  year,
  genres: [],
  synopsis: "",
  info: "",
  hue: 0,
});

describe("Títulos repetidos", () => {
  const catalog = [
    title("baldurs-gate-3", "Baldur's Gate 3", "jogo", 2023),
    title("invencivel", "Invencível", "serie"),
    { ...title("duna", "Duna", "filme", 2021), external_id: externalId("Q60834962") },
  ];
  const find = (kind: "jogo" | "serie" | "filme", name: string, year: number, qid: string | null) =>
    findSame(catalog, { kind, name, year, qid }, { invencivel: "Q55614601" })?.id ?? null;
  it("reconhece pelo identificador, mesmo com o nome em outro idioma", () => {
    expect(find("serie", "Invincible", 2021, "Q55614601")).toBe("invencivel");
    expect(find("filme", "Dune", 2021, "Q60834962")).toBe("duna");
  });
  it("reconhece pelo nome quando muda só o apóstrofo, e separa versões diferentes", () => {
    expect(find("jogo", "Baldur’s Gate 3", 0, null)).toBe("baldurs-gate-3");
    expect(find("filme", "Duna", 1984, "Q114819")).toBeNull();
    expect(find("filme", "Duna", 2021, "Q1")).toBeNull();
    expect(find("serie", "Baldur's Gate 3", 2023, null)).toBeNull();
  });
  it("o catálogo inicial não tem o mesmo título duas vezes", () => {
    const items = Object.values(EXTERNAL_IDS);
    expect(new Set(items).size).toBe(items.length);
    const names = SEED_TITLES.map(
      (t) => `${t.kind}:${t.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    );
    expect(new Set(names).size).toBe(names.length);
    expect(SEED_TITLES.some((t) => t.id in MERGED)).toBe(false);
  });
});

describe("Busca de título na publicação", () => {
  const titles = [title("a", "Hades"), title("b", "Hades II"), title("c", "Celeste")];
  const entry = (id: string, status: string, updated_at: string) =>
    ({ title_id: id, status, updated_at, titles: titles.find((t) => t.id === id) }) as LibEntry;
  const show = (onPick = vi.fn(), options: Title[] | undefined = titles) => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    qc.setQueryData(titlesQuery.queryKey, titles);
    render(
      <QueryClientProvider client={qc}>
        <TitleSearch
          lib={[entry("c", "Jogando", "2026-01-01")]}
          options={options}
          onPick={onPick}
          onClose={() => {}}
        />
      </QueryClientProvider>,
    );
    return onPick;
  };
  it("começa pelo que está em andamento", () => {
    const lib = [entry("a", "Concluído", "2026-05-01"), entry("c", "Jogando", "2026-01-01")];
    expect(startingTitles(titles, lib).map((t) => t.id)).toEqual(["c", "a"]);
    show();
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["CelesteJogo"]);
  });
  it("sugere ao digitar e escolhe pelo teclado", () => {
    const onPick = show();
    const field = screen.getByRole("combobox");
    fireEvent.change(field, { target: { value: "hades" } });
    expect(screen.getAllByRole("option")).toHaveLength(2);
    fireEvent.keyDown(field, { key: "ArrowDown" });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onPick).toHaveBeenCalledWith(titles[1]);
    fireEvent.change(field, { target: { value: "zzz" } });
    expect(screen.getByRole("status").textContent).toMatch(/Nenhum título desta comunidade/);
  });
});

describe("Comunidades e perguntas", () => {
  it("conta membros e discussões, sem as publicações escondidas", () => {
    const n = countCommunities(
      [{ genres: ["RPG", "RPG"] }, { genres: ["RPG", "Drama"] }],
      [
        { user_id: "a", titles: { genres: ["RPG"] } },
        { user_id: "b", titles: { genres: ["RPG"] } },
        { user_id: "a", titles: null },
      ],
      new Set(["b"]),
    );
    expect(n).toEqual({ members: { RPG: 2, Drama: 1 }, discussions: { RPG: 1 } });
  });
  it("uma pergunta por dia, e a resposta leva a pergunta junto", () => {
    expect(questionOf(0)).toBe(COMMUNITY_QUESTIONS[0]);
    expect(questionOf(COMMUNITY_QUESTIONS.length + 1)).toBe(COMMUNITY_QUESTIONS[1]);
    expect(new Set(COMMUNITY_QUESTIONS).size).toBe(COMMUNITY_QUESTIONS.length);
    for (const q of COMMUNITY_QUESTIONS) expect(q).not.toMatch(/[%_\\]/);
    expect(answerTo("Oi?", "  sim ")).toBe("Oi?\nsim");
  });
});

describe("Notificações", () => {
  const n = (kind: Notice["kind"], created_at: string, about: string | null = null): Notice => ({
    id: kind + created_at,
    kind,
    place: "x",
    created_at,
    read: false,
    about,
    actor: { id: "a", username: "ana", display_name: "Ana", avatar_hue: 0, avatar_url: null },
  });
  it("separa por período e leva ao lugar certo", () => {
    const now = new Date("2026-12-31T15:00:00").getTime();
    const list = [
      n("seguiu", new Date("2026-12-31T09:00:00").toISOString()),
      n("clube", new Date("2026-12-27T09:00:00").toISOString()),
      n("indicou", new Date("2026-11-01T09:00:00").toISOString()),
    ];
    expect(byPeriod(list, now).map((g) => [g.name, g.items.length])).toEqual([
      ["Hoje", 1],
      ["Nos últimos 7 dias", 1],
      ["Antes", 1],
    ]);
    expect(noticeLink(list[0]!)).toEqual({ to: "/u/$username", params: { username: "ana" } });
    expect(noticeLink(list[1]!).to).toBe("/grupos/$id");
    expect(noticeText(n("curtiu_atividade", "", "Hades"))).toBe("curtiu sua atividade em");
    expect(noticeText(n("curtiu_atividade", ""))).toBe("curtiu sua atividade");
  });
});
