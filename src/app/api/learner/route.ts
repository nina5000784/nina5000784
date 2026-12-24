import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { body, fail, sameOrigin } from "@/lib/http";
import { COOKIE, getLearner, hash, newToken } from "@/lib/learner";

const Profile = z.object({
  lang: z.enum(["fr", "en", "pt", "de"]),
  level: z.enum(["A0", "A1", "A2", "B1"]),
  examDate: z.iso.date().nullable(),
  minutes: z.number().int().min(5).max(180),
});

/** Creates the anonymous profile, or updates it when one exists. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "origin");
  const b = await body(req, Profile);
  if (!b) return fail(400, "invalid");
  // Tolerate one day so that learners ahead of UTC are not refused.
  if (b.examDate && Date.parse(b.examDate) < Date.now() - 2 * 86_400_000) return fail(400, "past_date");
  const v = [b.lang, b.level, b.examDate, b.minutes];
  const l = await getLearner();
  if (l) {
    await db().query("update learner set ui_lang=$1, level=$2, exam_date=$3, minutes_per_day=$4 where id=$5", [...v, l.id]);
  } else {
    const token = newToken();
    await db().query("insert into learner(ui_lang,level,exam_date,minutes_per_day,token_hash) values ($1,$2,$3,$4,$5)", [...v, hash(token)]);
    (await cookies()).set(COOKIE, token, {
      httpOnly: true, sameSite: "lax", secure: new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https",
      path: "/", maxAge: 400 * 86_400,
    });
  }
  return Response.json({ ok: true });
}

/** GDPR export: everything stored about this learner. */
export async function GET() {
  const l = await getLearner();
  if (!l) return fail(401, "no_profile");
  const q = async (sql: string) => (await db().query(sql, [l.id])).rows;
  const data = {
    profile: (await q("select ui_lang, level, exam_date::text, minutes_per_day, created_at from learner where id=$1"))[0],
    consents: await q("select kind, granted, updated_at from consent where learner_id=$1"),
    lessons: await q("select lesson_id, completed_at from lesson_progress where learner_id=$1"),
    cards: await q("select text_id, reps, interval_days, ease, lapses, due_at from card where learner_id=$1"),
    activity: await q("select skill, score, local_day::text, created_at from activity where learner_id=$1 order by id"),
    recordings: "None. Voice recordings are never stored on the server.",
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="moien-my-data.json"', "cache-control": "no-store" },
  });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, "origin");
  const l = await getLearner();
  if (!l) return fail(401, "no_profile");
  await db().query("delete from learner where id=$1", [l.id]);
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
