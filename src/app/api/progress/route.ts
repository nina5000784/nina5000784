import { z } from "zod";
import { db } from "@/lib/db";
import { fail, withLearner } from "@/lib/http";

const Progress = z.object({ lessonId: z.string().max(40), day: z.iso.date() });
/** Marks a lesson as done and adds its published words to the learner's flashcards. */
export const POST = (req: Request) => withLearner(req, Progress, async (l, b) => {
  if (!(await db().query("select 1 from lesson where id=$1", [b.lessonId])).rowCount) return fail(404, "lesson");
  const done = await db().query("insert into lesson_progress(learner_id,lesson_id) values ($1,$2) on conflict do nothing", [l.id, b.lessonId]);
  await db().query(
    `insert into card(learner_id,text_id,reps,interval_days,ease,lapses,due_at)
     select $1, t.id, 0, 0, 2.5, 0, now() from lesson_text lt join published_text t on t.id=lt.text_id
     where lt.lesson_id=$2 and t.kind='word' on conflict do nothing`, [l.id, b.lessonId]);
  if (done.rowCount) await db().query("insert into activity(learner_id,skill,local_day) values ($1,'grammar',$2)", [l.id, b.day]);
  return Response.json({ ok: true });
});
