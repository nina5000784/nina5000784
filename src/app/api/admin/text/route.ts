import { randomUUID } from "node:crypto";
import { z } from "zod";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { body, fail, sameOrigin } from "@/lib/http";

const Tr = z.object({ fr: z.string().max(500), en: z.string().max(500), pt: z.string().max(500), de: z.string().max(500) });
const New = z.object({ kind: z.enum(["word", "sentence"]), lb: z.string().trim().min(1).max(500), translations: Tr, lessonId: z.string().max(40).nullable() });
const Edit = z.object({
  id: z.string().max(80), lb: z.string().trim().min(1).max(500), translations: Tr,
  action: z.enum(["save", "approve", "withdraw"]), reviewer: z.string().trim().max(100),
});

/** New texts always start as "needs review". */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "origin");
  if (!(await isAdmin())) return fail(401, "teacher");
  const b = await body(req, New);
  if (!b) return fail(400, "invalid");
  const id = randomUUID();
  await db().query("insert into lb_text(id,kind,lb,translations,source) values ($1,$2,$3,$4,'Teacher')", [id, b.kind, b.lb, b.translations]);
  if (b.lessonId)
    await db().query(`insert into lesson_text select id, $2, (select coalesce(max(position),0)+1 from lesson_text where lesson_id=$1) from lesson where id=$1`, [b.lessonId, id]);
  return Response.json({ id });
}

export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return fail(403, "origin");
  if (!(await isAdmin())) return fail(401, "teacher");
  const b = await body(req, Edit);
  if (!b) return fail(400, "invalid");
  if (b.action === "approve" && !b.reviewer) return fail(400, "reviewer");
  const cur = (await db().query("select lb, status, translations from lb_text where id=$1", [b.id])).rows[0];
  if (!cur) return fail(404, "text");
  // Changed wording is no longer what the source or reviewer vouched for, and no longer matches its recording.
  const changed = cur.lb !== b.lb;
  const status = b.action === "approve" ? "approved" : b.action === "withdraw" || changed ? "needs_review" : cur.status;
  const ok = b.action === "approve";
  await db().query(
    `update lb_text set lb=$2, translations=$3, status=$4,
       reviewed_by=case when $5 then $6 when $4='needs_review' then null else reviewed_by end,
       reviewed_at=case when $5 then now() when $4='needs_review' then null else reviewed_at end,
       translation_origin=case when $5 then 'reviewed' when translations<>$3::jsonb then 'app' else translation_origin end,
       audio_id=case when $7 then null else audio_id end,
       ipa=case when $7 then null else ipa end
     where id=$1`, [b.id, b.lb, b.translations, status, ok, b.reviewer, changed]);
  return Response.json({ status });
}
