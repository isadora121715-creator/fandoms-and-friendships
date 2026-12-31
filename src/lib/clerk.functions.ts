import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { clerkSchema, readClerk, type ClerkProfile } from "./clerk";
import { check, missing, openDb } from "./people-db";

/**
 * Your clerk lives next to your profile customization, under "clerk" in profile_styles.data.
 * Only you ever receive it. Until that table exists `supported` is false.
 */
type Stored = { data: Record<string, unknown> } | null;

export const myClerk = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ supported: boolean; clerk: ClerkProfile }> => {
    const from = await openDb();
    const r = await from("profile_styles")
      .select("data")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (missing(r.error)) return { supported: false, clerk: readClerk(null) };
    return { supported: true, clerk: readClerk(check<Stored>(r)?.data["clerk"]) };
  });

export const saveClerk = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => clerkSchema.parse(d))
  .handler(async ({ data, context }) => {
    const from = await openDb();
    const before = check<Stored>(
      await from("profile_styles").select("data").eq("user_id", context.userId).maybeSingle(),
    );
    check(
      await from("profile_styles").upsert(
        {
          user_id: context.userId,
          data: { ...before?.data, clerk: data },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      ),
    );
    return { ok: true };
  });
