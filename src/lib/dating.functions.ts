import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ageOf,
  ageOn,
  blockedWith,
  check,
  hiddenFrom,
  missing,
  openDb,
  type From,
  type Person,
  PERSON,
} from "./people-db";

/**
 * The 18+ "relacionamento" area. Age comes from a birth date the person states once and can't
 * change; it is self-declared, not verified, so never present it as a verification. The tables
 * (birth_dates, dating_profiles, dating_choices) are closed to clients. Other people only ever
 * see the age in years, never the date, nor who someone is interested in.
 */

export const GENDERS = ["mulher", "homem", "nao-binario", "outro"] as const;
export type Gender = (typeof GENDERS)[number];
export type DatingProfile = {
  active: boolean;
  about: string;
  gender: Gender;
  interested_in: Gender[];
  min_age: number;
  max_age: number;
};
type Row = DatingProfile & { user_id: string };
const uuid = z.string().uuid();

async function requireAdult(from: From, userId: string) {
  const age = await ageOf(from, userId);
  if (age === null) throw new Error("Informe sua data de nascimento primeiro.");
  if (age < 18) throw new Error("Esta área é só para maiores de 18 anos.");
  return age;
}

export const datingState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<{
      supported: boolean;
      access: "sem-data" | "menor" | "ok";
      profile: DatingProfile | null;
    }> => {
      const from = await openDb();
      const r = await from("dating_profiles")
        .select("active, about, gender, interested_in, min_age, max_age")
        .eq("user_id", context.userId)
        .maybeSingle();
      if (missing(r.error)) return { supported: false, access: "sem-data", profile: null };
      const age = await ageOf(from, context.userId);
      const access = age === null ? "sem-data" : age < 18 ? "menor" : "ok";
      return {
        supported: true,
        access,
        profile: access === "ok" ? check<DatingProfile | null>(r) : null,
      };
    },
  );

/** Saves the birth date. It can be given only once, so nobody retries until it says 18. */
export const setBirthDate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ date: z.string().date() }).parse(d))
  .handler(async ({ data, context }) => {
    const age = ageOn(data.date);
    if (age < 5 || age > 115) throw new Error("Confira a data de nascimento.");
    const from = await openDb();
    const r = await from("birth_dates").insert({
      user_id: context.userId,
      birth_date: data.date,
    });
    if (r.error?.code === "23505") throw new Error("Sua data de nascimento já foi informada.");
    check(r);
    return { adult: age >= 18 };
  });

export const saveDatingProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        active: z.boolean(),
        about: z.string().trim().max(300),
        gender: z.enum(GENDERS),
        interested_in: z.array(z.enum(GENDERS)).min(1).max(4),
        min_age: z.number().int().min(18).max(120),
        max_age: z.number().int().min(18).max(120),
      })
      .refine((p) => p.min_age <= p.max_age, "A idade mínima passa da máxima.")
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = await openDb();
    await requireAdult(from, context.userId);
    check(
      await from("dating_profiles").upsert(
        {
          user_id: context.userId,
          ...data,
          interested_in: [...new Set(data.interested_in)],
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      ),
    );
    return { ok: true };
  });

/** Leaves the area: deletes the profile and every choice made in it. The birth date stays. */
export const leaveDating = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const from = await openDb();
    check(await from("dating_profiles").delete().eq("user_id", context.userId));
    check(await from("dating_choices").delete().eq("from_user", context.userId));
    return { ok: true };
  });

export type DatingCard = {
  person: Person & { bio: string };
  age: number;
  about: string;
  gender: Gender;
  commonTitles: string[];
  commonGenres: string[];
};

/** Active adults who fit your preferences and whose preferences you fit. */
async function candidates(from: From, me: string) {
  const myAge = await requireAdult(from, me);
  const mine = check<Row | null>(
    await from("dating_profiles").select("*").eq("user_id", me).maybeSingle(),
  );
  if (!mine?.active) return { mine, found: [] };
  const [others, blocked] = await Promise.all([
    from("dating_profiles").select("*").eq("active", true).neq("user_id", me).limit(500),
    blockedWith(from, me),
  ]);
  const fits = check<Row[]>(others).filter(
    (o) =>
      !blocked.has(o.user_id) &&
      mine.interested_in.includes(o.gender) &&
      o.interested_in.includes(mine.gender) &&
      myAge >= o.min_age &&
      myAge <= o.max_age,
  );
  if (!fits.length) return { mine, found: [] };
  const births = new Map(
    check<{ user_id: string; birth_date: string }[]>(
      await from("birth_dates")
        .select("user_id, birth_date")
        .in(
          "user_id",
          fits.map((f) => f.user_id),
        ),
    ).map((b) => [b.user_id, ageOn(b.birth_date)]),
  );
  return {
    mine,
    found: fits
      .map((f) => ({ ...f, age: births.get(f.user_id) ?? 0 }))
      .filter((f) => f.age >= 18 && f.age >= mine.min_age && f.age <= mine.max_age),
  };
}

export const datingQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DatingCard[]> => {
    const me = context.userId;
    const from = await openDb();
    const { found } = await candidates(from, me);
    const chosen = new Set(
      check<{ to_user: string }[]>(
        await from("dating_choices").select("to_user").eq("from_user", me),
      ).map((r) => r.to_user),
    );
    const next = found.filter((f) => !chosen.has(f.user_id)).slice(0, 100);
    if (!next.length) return [];
    const ids = next.map((n) => n.user_id);
    const [profiles, hidden, lib] = await Promise.all([
      from("profiles")
        .select(`${PERSON}, bio, genres`)
        .in("id", [me, ...ids]),
      hiddenFrom(from, me),
      from("library_entries").select("title_id").eq("user_id", me).limit(1000),
    ]);
    const who = new Map(
      check<(Person & { bio: string; genres: string[] })[]>(profiles).map((p) => [p.id, p]),
    );
    const myGenres = who.get(me)?.genres ?? [];
    const myTitles = check<{ title_id: string }[]>(lib).map((l) => l.title_id);
    // A private library stays private here too.
    const open = ids.filter((id) => !hidden.has(id));
    const shared =
      myTitles.length && open.length
        ? check<{ user_id: string; title_id: string; titles: { name: string } | null }[]>(
            await from("library_entries")
              .select("user_id, title_id, titles(name)")
              .in("user_id", open)
              .in("title_id", myTitles.slice(0, 200))
              .limit(3000),
          )
        : [];
    return next
      .flatMap((n): DatingCard[] => {
        const p = who.get(n.user_id);
        if (!p) return [];
        const { genres, ...person } = p;
        return [
          {
            person,
            age: n.age,
            about: n.about,
            gender: n.gender,
            commonTitles: shared
              .filter((s) => s.user_id === n.user_id && s.titles)
              .map((s) => s.titles!.name),
            commonGenres: genres.filter((g) => myGenres.includes(g)),
          },
        ];
      })
      .sort(
        (a, b) =>
          b.commonTitles.length * 2 +
          b.commonGenres.length -
          (a.commonTitles.length * 2 + a.commonGenres.length),
      )
      .slice(0, 30);
  });

/** Likes or passes. Nobody learns about a like unless it is mutual. */
export const chooseDating = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ userId: uuid, liked: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const me = context.userId;
    const from = await openDb();
    await requireAdult(from, me);
    if (data.liked) {
      const { found } = await candidates(from, me);
      if (!found.some((f) => f.user_id === data.userId))
        throw new Error("Esta pessoa não está mais disponível.");
    }
    check(
      await from("dating_choices").upsert(
        { from_user: me, to_user: data.userId, liked: data.liked },
        { onConflict: "from_user,to_user" },
      ),
    );
    if (!data.liked) return { match: false };
    const back = check(
      await from("dating_choices")
        .select("liked")
        .eq("from_user", data.userId)
        .eq("to_user", me)
        .eq("liked", true)
        .maybeSingle(),
    );
    return { match: !!back };
  });

export const datingMatches = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Person[]> => {
    const me = context.userId;
    const from = await openDb();
    await requireAdult(from, me);
    const [mine, theirs, blocked] = await Promise.all([
      from("dating_choices").select("to_user").eq("from_user", me).eq("liked", true),
      from("dating_choices").select("from_user").eq("to_user", me).eq("liked", true),
      blockedWith(from, me),
    ]);
    const back = new Set(check<{ from_user: string }[]>(theirs).map((r) => r.from_user));
    const ids = check<{ to_user: string }[]>(mine)
      .map((r) => r.to_user)
      .filter((id) => back.has(id) && !blocked.has(id));
    if (!ids.length) return [];
    return check<Person[]>(await from("profiles").select(PERSON).in("id", ids));
  });
