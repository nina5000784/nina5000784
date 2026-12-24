import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import type { Lang } from "./i18n";
import type { Level } from "./plan";

export const COOKIE = "moien";
export type Learner = { id: string; ui_lang: Lang; level: Level; exam_date: string | null; minutes_per_day: number };
export const hash = (t: string) => createHash("sha256").update(t).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

export async function getLearner(): Promise<Learner | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const r = await db().query(
    "select id, ui_lang, level, exam_date::text, minutes_per_day from learner where token_hash=$1", [hash(token)]);
  return r.rows[0] ?? null;
}
