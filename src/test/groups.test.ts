import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("membros de clube dizem qual ligação com perfis usar", () => {
  // group_members points at profiles twice (user_id and added_by): without the name of the
  // link the API refuses the query, and nobody with a club can open the page.
  const code = readFileSync("src/lib/groups.functions.ts", "utf8");
  const selects = [...code.matchAll(/from\("group_members"\)\s*\.select\(`([^`]*)`/g)].map(
    (m) => m[1]!,
  );
  const joined = selects.filter((s) => s.includes("profiles"));
  expect(joined).toHaveLength(2);
  for (const s of joined) expect(s).toContain("profiles!group_members_user_id_fkey(");
});
