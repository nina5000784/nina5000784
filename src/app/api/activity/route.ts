import { z } from "zod";
import { db } from "@/lib/db";
import { withLearner } from "@/lib/http";

const Activity = z.object({
  skill: z.enum(["vocabulary", "listening", "speaking", "grammar"]),
  score: z.number().min(0).max(1).nullable(),
  day: z.iso.date(),
});
export const POST = (req: Request) => withLearner(req, Activity, async (l, b) => {
  await db().query("insert into activity(learner_id,skill,score,local_day) values ($1,$2,$3,$4)", [l.id, b.skill, b.score, b.day]);
  return Response.json({ ok: true });
});
