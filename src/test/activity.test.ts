import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import {
  byRelevance,
  headline,
  thin,
  visibleActivity,
  type ActivityKind,
  type ActivityRow,
  type ActivitySettings,
  type FeedActivity,
  type Viewer,
} from "@/lib/activity";
import { discoveries, ofTheDay } from "@/lib/discoveries";
import type { LibEntry, Title } from "@/lib/db";

const person = (id: string) => ({
  id,
  username: id,
  display_name: id.toUpperCase(),
  avatar_hue: 0,
  avatar_url: null,
});
const title = (id: string, kind = "jogo", genres = ["Ação"]): Title => ({
  id,
  name: id,
  kind,
  year: 2000,
  genres,
  synopsis: "",
  info: "",
  hue: 0,
});
let n = 0;
const row = (kind: ActivityKind, more: Partial<ActivityRow> = {}): ActivityRow => ({
  id: `a${++n}`,
  user_id: "ana",
  friend_id: null,
  kind,
  ref: "",
  created_at: "2026-12-20T12:00:00Z",
  data: {},
  person: person("ana"),
  friend: null,
  titles: title("batman"),
  lists: null,
  tier_lists: null,
  activity_likes: [],
  activity_comments: [{ count: 0 }],
  ...more,
});
const viewer = (more: Partial<Viewer> = {}): Viewer => ({
  id: "eu",
  hidden: new Set(),
  settings: new Map(),
  off: new Set(),
  ...more,
});
const settings = (id: string, s: Partial<ActivitySettings>) =>
  new Map([[id, { hidden: [], episode_rating: false, ...s }]]);

describe("Privacidade do feed", () => {
  it("esconde bloqueados, perfis restritos e quem desligou o histórico", () => {
    expect(visibleActivity(row("concluiu"), viewer())).not.toBeNull();
    expect(visibleActivity(row("concluiu"), viewer({ hidden: new Set(["ana"]) }))).toBeNull();
    expect(visibleActivity(row("concluiu"), viewer({ off: new Set(["ana"]) }))).toBeNull();
  });
  it("respeita cada tipo desligado", () => {
    const v = viewer({ settings: settings("ana", { hidden: ["biblioteca"] }) });
    expect(visibleActivity(row("comecou"), v)).toBeNull();
    expect(visibleActivity(row("concluiu"), v)).toBeNull();
    expect(visibleActivity(row("episodio", { data: { season: 1, episode: 2 } }), v)).not.toBeNull();
  });
  it("só mostra a nota do episódio para a própria pessoa ou se ela permitir", () => {
    const r = row("episodio", { data: { season: 1, episode: 2, rating: 4.5 } });
    expect(visibleActivity(r, viewer())!.episodeRating).toBeNull();
    expect(visibleActivity(r, viewer({ id: "ana" }))!.episodeRating).toBe(4.5);
    const open = viewer({ settings: settings("ana", { episode_rating: true }) });
    expect(visibleActivity(r, open)!.episodeRating).toBe(4.5);
  });
  it("título em comum depende das duas pessoas", () => {
    const r = row("comum", { friend_id: "bia", friend: person("bia") });
    expect(visibleActivity(r, viewer())!.friend!.id).toBe("bia");
    expect(visibleActivity(r, viewer({ hidden: new Set(["bia"]) }))).toBeNull();
    expect(
      visibleActivity(r, viewer({ settings: settings("bia", { hidden: ["comum"] }) })),
    ).toBeNull();
  });
  it("lista particular ou vazia nunca aparece", () => {
    const list = (is_public: boolean, count: number) =>
      row("lista", {
        titles: null,
        lists: { id: "l", name: "L", is_public, list_items: [{ count }] },
      });
    expect(visibleActivity(list(true, 2), viewer())!.list).toEqual({
      id: "l",
      name: "L",
      count: 2,
    });
    expect(visibleActivity(list(false, 2), viewer())).toBeNull();
    expect(visibleActivity(list(true, 0), viewer())).toBeNull();
  });
});

const act = (kind: ActivityKind, more: Partial<ActivityRow> = {}): FeedActivity =>
  visibleActivity(row(kind, more), viewer())!;

describe("Montagem do feed", () => {
  it("junta o excesso do dia no terceiro cartão", () => {
    const list = Array.from({ length: 8 }, (_, i) => act("concluiu", { titles: title(`t${i}`) }));
    const shown = thin(list);
    expect(shown.map((a) => a.more)).toEqual([0, 0, 5]);
    expect(list.every((a) => a.more === 0)).toBe(true);
  });
  it("título em comum vira linha do cartão do mesmo título", () => {
    const comum = act("comum", { friend_id: "bia", friend: person("bia") });
    const shown = thin([comum, act("comecou")]);
    expect(shown.map((a) => [a.kind, a.friend?.id])).toEqual([["comecou", "bia"]]);
    expect(thin([comum])).toHaveLength(1);
  });
  it("começar e concluir no mesmo dia mostra só a conclusão", () => {
    expect(thin([act("concluiu"), act("comecou")]).map((a) => a.kind)).toEqual(["concluiu"]);
  });
  it("escreve a frase de cada atividade", () => {
    expect(headline(act("concluiu"), "eu")).toBe("Concluiu um jogo!");
    expect(headline(act("comecou", { titles: title("got", "serie") }), "eu")).toBe(
      "Começou uma série!",
    );
    const comum = act("comum", { friend_id: "bia", friend: person("bia") });
    expect(headline(comum, "bia")).toBe("Vocês têm um novo título em comum!");
    expect(headline(comum, "eu")).toBe("Tem um novo título em comum com BIA!");
  });
  it("Para você aproxima quem a pessoa segue e os gêneros dela", () => {
    const at = (h: number) => new Date(Date.UTC(2026, 11, 20, h)).toISOString();
    const items = [
      { at: at(20), userId: "x", title: title("a", "jogo", ["RPG"]) },
      { at: at(10), userId: "x", title: title("b", "jogo", ["Drama"]) },
      { at: at(1), userId: "amigo", title: null },
    ];
    const taste = {
      following: new Set(["amigo"]),
      titles: new Set<string>(),
      genres: new Set(["Drama"]),
    };
    expect(byRelevance(items, taste).map((i) => i.at)).toEqual([at(1), at(10), at(20)]);
  });
  it("descobertas não trazem o que a pessoa já tem nem repetem título", () => {
    const all = Array.from({ length: 40 }, (_, i) =>
      title(`t${i}`, "filme", [i % 2 ? "Ação" : "Drama"]),
    );
    const lib = [{ title_id: "t1", titles: all[1], rating: 5 }] as unknown as LibEntry[];
    const rows = discoveries(all, lib, ["Ação", "Drama"], 3);
    const ids = rows.flatMap((r) => r.titles.map((t) => t.id));
    expect(rows[0]!.name).toBe("Combina com você");
    expect(ids).not.toContain("t1");
    expect(new Set(ids).size).toBe(ids.length);
    expect(ofTheDay(all, 0)).not.toEqual(ofTheDay(all, 1));
  });
});
