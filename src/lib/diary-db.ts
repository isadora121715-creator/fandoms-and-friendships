import type { ActivityRow } from "./activity";
import { shotFolder } from "./diaries";
import { rowsOrNone, type From } from "./people-db";
import { BUCKET, decodeDataUrl, ensureBucket } from "./profile.functions";

/**
 * Captures stay in the closed bucket, and only their paths are stored. The links handed out stop
 * working after a few hours, so making a diary private really closes its pictures.
 */
const HOURS = 12 * 60 * 60;
const MAX_SHOTS = 500;

/** Path → link, for the paths that still exist. */
export async function signShots(paths: string[]): Promise<Map<string, string>> {
  const all = [...new Set(paths)];
  if (!all.length) return new Map();
  const admin = await ensureBucket();
  const { data, error } = await admin.storage.from(BUCKET).createSignedUrls(all, HOURS);
  if (error) throw new Error(error.message);
  return new Map(data.flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl]] : [])));
}

export async function saveShot(diaryId: string, dataUrl: string) {
  const { type, bytes } = decodeDataUrl(dataUrl);
  const admin = await ensureBucket();
  const bucket = admin.storage.from(BUCKET);
  const folder = await bucket.list(shotFolder(diaryId), { limit: MAX_SHOTS });
  if ((folder.data?.length ?? 0) >= MAX_SHOTS)
    throw new Error(`O limite é de ${MAX_SHOTS} capturas por diário.`);
  const ext = type === "image/jpeg" ? "jpg" : type.slice("image/".length);
  const path = `${shotFolder(diaryId)}/${crypto.randomUUID()}.${ext}`;
  const up = await bucket.upload(path, bytes, { contentType: type });
  if (up.error) throw new Error(up.error.message);
  return path;
}

/** Deletes files nobody points at any more. A failure here only leaves a closed file behind. */
export async function dropShots(paths: string[]) {
  if (!paths.length) return;
  try {
    await (await ensureBucket()).storage.from(BUCKET).remove(paths);
  } catch (e) {
    console.warn("diary shots", e);
  }
}
export async function dropDiaryFolder(diaryId: string) {
  try {
    const bucket = (await ensureBucket()).storage.from(BUCKET);
    const { data } = await bucket.list(shotFolder(diaryId), { limit: 1000 });
    if (data?.length) await bucket.remove(data.map((f) => `${shotFolder(diaryId)}/${f.name}`));
  } catch (e) {
    console.warn("diary folder", e);
  }
}

/** Adds to each "capitulo" activity the chapter it is about, as it is now. */
export async function withChapters(from: From, rows: ActivityRow[]): Promise<ActivityRow[]> {
  const ids = rows.filter((r) => r.kind === "capitulo").map((r) => r.ref);
  if (!ids.length) return rows;
  const chapters = rowsOrNone<NonNullable<ActivityRow["chapter"]>>(
    await from("diary_chapters")
      .select("id, name, body, images, diaries(id, user_id, name, is_public)")
      .in("id", ids),
  );
  const by = new Map(chapters.map((c) => [c.id, c]));
  return rows.map((r) => (r.kind === "capitulo" ? { ...r, chapter: by.get(r.ref) ?? null } : r));
}
