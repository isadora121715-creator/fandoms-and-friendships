import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The real server handlers run here, as `session.userId`, against a small in-memory database.
const session = vi.hoisted(() => ({ userId: "" }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (d: unknown) => d;
    const b = {
      middleware: () => b,
      validator: (v: typeof validate) => ((validate = v), b),
      handler: (h: (a: unknown) => unknown) => async (a?: { data: unknown }) =>
        h({ data: validate(a?.data), context: { userId: session.userId } }),
    };
    return b;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));

type Row = Record<string, unknown>;
const store = vi.hoisted(() => ({
  exists: true,
  tables: {} as Record<string, Record<string, unknown>[]>,
}));
vi.mock("@/integrations/supabase/client.server", () => {
  let n = 0;
  const from = (table: string) => {
    const filters: ((r: Row) => boolean)[] = [];
    let op: "select" | "insert" | "update" | "delete" = "select";
    let payload: Row = {};
    let one = false;
    const run = () => {
      if (!store.exists) return { data: null, error: { code: "PGRST205", message: "missing" } };
      const rows = store.tables[table] ?? [];
      const hit = rows.filter((r) => filters.every((f) => f(r)));
      if (op === "insert") {
        if (
          table === "list_items" &&
          rows.some(
            (r) => r["list_id"] === payload["list_id"] && r["title_id"] === payload["title_id"],
          )
        )
          return { data: null, error: { code: "23505", message: "duplicate" } };
        const at = new Date(1_700_000_000_000 + ++n * 1000).toISOString();
        const id = `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
        const row =
          table === "lists" ? { id, updated_at: at, ...payload } : { added_at: at, ...payload };
        rows.push(row);
        return { data: one ? row : [row], error: null };
      }
      if (op === "update") hit.forEach((r) => Object.assign(r, payload));
      if (op === "delete") store.tables[table] = rows.filter((r) => !hit.includes(r));
      const out = hit.map((r) => ({
        ...r,
        profiles: null,
        list_items: store.tables["list_items"]!.filter((i) => i["list_id"] === r["id"]).map(
          (i) => ({
            added_at: i["added_at"],
            titles: { id: i["title_id"], name: i["title_id"], kind: "filme", year: 2000, hue: 1 },
          }),
        ),
      }));
      return { data: one ? (out[0] ?? null) : out, error: null, count: hit.length };
    };
    const q: Record<string, unknown> = {
      select: () => q,
      order: () => q,
      limit: () => q,
      insert: (p: Row) => ((op = "insert"), (payload = p), q),
      update: (p: Row) => ((op = "update"), (payload = p), q),
      delete: () => ((op = "delete"), q),
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), q),
      in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), q),
      ilike: (c: string, v: string) => (
        filters.push((r) =>
          String(r[c]).toLowerCase().includes(v.replace(/^%|%$/g, "").toLowerCase()),
        ),
        q
      ),
      single: () => ((one = true), q),
      maybeSingle: () => ((one = true), q),
      then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) =>
        Promise.resolve().then(run).then(ok, no),
    };
    return q;
  };
  return { supabaseAdmin: { from } };
});
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="#x">{children}</a>,
  useNavigate: () => () => {},
}));
vi.mock("@/components/app/bits", () => ({ CoverImage: () => null }));

import { AddToList, ProfileLists } from "@/components/app/Lists";
import {
  createList,
  deleteList,
  listDetail,
  profileLists,
  searchLists,
  setListItem,
  updateList,
} from "@/lib/lists.functions";

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BIA = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const as = (userId: string) => (session.userId = userId);
const make = (name: string, isPublic: boolean, titleId?: string) =>
  createList({ data: { name, description: "", isPublic, ...(titleId ? { titleId } : {}) } });

beforeEach(() => {
  store.exists = true;
  store.tables = { lists: [], list_items: [] };
  as(ANA);
});

describe("Listas: privacidade no servidor", () => {
  it("outra pessoa só vê as listas públicas; a dona vê todas", async () => {
    await make("Marcantes", true);
    await make("Segredo", false);
    const names = async () =>
      (await profileLists({ data: { userId: ANA } })).lists.map((l) => l.name).sort();
    expect(await names()).toEqual(["Marcantes", "Segredo"]);
    as(BIA);
    expect(await names()).toEqual(["Marcantes"]);
  });

  it("lista privada não abre pelo link nem aparece na busca para outra pessoa", async () => {
    const priv = await make("Filmes secretos", false);
    const pub = await make("Filmes abertos", true);
    expect((await listDetail({ data: { listId: priv.id } })).list?.name).toBe("Filmes secretos");
    as(BIA);
    expect((await listDetail({ data: { listId: priv.id } })).list).toBeNull();
    expect((await listDetail({ data: { listId: pub.id } })).list?.name).toBe("Filmes abertos");
    expect((await searchLists({ data: { q: "filmes" } })).map((l) => l.name)).toEqual([
      "Filmes abertos",
    ]);
  });

  it("tornar privada esconde a lista de quem já tinha o link", async () => {
    const { id } = await make("Aberta", true);
    await updateList({ data: { listId: id, name: "Aberta", description: "", isPublic: false } });
    as(BIA);
    expect((await listDetail({ data: { listId: id } })).list).toBeNull();
  });

  it("ninguém altera nem apaga a lista de outra pessoa, mesmo pública", async () => {
    const { id } = await make("Da Ana", true, "matrix");
    as(BIA);
    const denied = "Lista não encontrada.";
    await expect(
      updateList({ data: { listId: id, name: "Minha", description: "", isPublic: true } }),
    ).rejects.toThrow(denied);
    await expect(
      setListItem({ data: { listId: id, titleId: "matrix", on: false } }),
    ).rejects.toThrow(denied);
    await expect(deleteList({ data: { listId: id } })).rejects.toThrow(denied);
    const list = (await listDetail({ data: { listId: id } })).list;
    expect([list?.name, list?.titles.length]).toEqual(["Da Ana", 1]);
  });

  it("adiciona sem repetir, mantém a ordem e tira títulos", async () => {
    const { id } = await make("Ordem", true, "matrix");
    const set = (titleId: string, on: boolean) =>
      setListItem({ data: { listId: id, titleId, on } });
    const ids = async () =>
      (await listDetail({ data: { listId: id } })).list?.titles.map((t) => t.id);
    await set("dark", true);
    await set("matrix", true);
    expect(await ids()).toEqual(["matrix", "dark"]);
    await set("matrix", false);
    expect(await ids()).toEqual(["dark"]);
  });

  it("sem as tabelas no banco, responde que ainda não há suporte", async () => {
    store.exists = false;
    expect(await profileLists({ data: { userId: ANA } })).toEqual({ supported: false, lists: [] });
    expect(await searchLists({ data: { q: "filmes" } })).toEqual([]);
  });
});

describe("Listas: telas", () => {
  const wrap = (ui: ReactNode) =>
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        {ui}
      </QueryClientProvider>,
    );

  it("lista nova começa privada; escolher Pública cria pública", async () => {
    wrap(<ProfileLists userId={ANA} isMe />);
    fireEvent.click(await screen.findByText("Nova lista"));
    expect(screen.getByRole("radio", { name: /Privada/ })).toBeChecked();
    fireEvent.change(screen.getByLabelText("Nome da lista"), { target: { value: "Co-op" } });
    fireEvent.click(screen.getByRole("radio", { name: /Pública/ }));
    fireEvent.click(screen.getByText("Criar lista"));
    await waitFor(() => expect(store.tables["lists"]).toHaveLength(1));
    expect(store.tables["lists"]![0]).toMatchObject({ name: "Co-op", is_public: true });
  });

  it("no perfil de outra pessoa não há botão de criar", async () => {
    wrap(<ProfileLists userId={BIA} isMe={false} />);
    expect(await screen.findByText("Nenhuma lista pública ainda.")).toBeInTheDocument();
    expect(screen.queryByText("Nova lista")).not.toBeInTheDocument();
  });

  it("na página do título, marcar e desmarcar põe e tira da lista", async () => {
    await make("Favoritos", false);
    wrap(<AddToList meId={ANA} titleId="matrix" />);
    fireEvent.click(await screen.findByRole("checkbox", { name: /Favoritos/ }));
    await waitFor(() => expect(screen.getByRole("checkbox")).toBeChecked());
    expect(store.tables["list_items"]).toHaveLength(1);
    fireEvent.click(screen.getByRole("checkbox"));
    await waitFor(() => expect(screen.getByRole("checkbox")).not.toBeChecked());
    expect(store.tables["list_items"]).toHaveLength(0);
  });
});
