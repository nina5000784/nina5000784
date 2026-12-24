import { z } from "zod";
import { db } from "@/lib/db";
import { fail, withLearner } from "@/lib/http";
import { review } from "@/lib/srs";

const Review = z.object({ textId: z.string().max(80), grade: z.enum(["again", "hard", "good", "easy"]), day: z.iso.date() });
export const POST = (req: Request) => withLearner(req, Review, async (l, b) => {
  const c = await db().connect();
  try {
    await c.query("begin");
    const r = await c.query("select reps, interval_days, ease, lapses from card where learner_id=$1 and text_id=$2 for update", [l.id, b.textId]);
    if (!r.rowCount) { await c.query("rollback"); return fail(404, "card"); }
    const o = r.rows[0];
    const { card, dueAt } = review({ reps: o.reps, intervalDays: o.interval_days, ease: o.ease, lapses: o.lapses }, b.grade, new Date());
    await c.query("update card set reps=$3, interval_days=$4, ease=$5, lapses=$6, due_at=$7 where learner_id=$1 and text_id=$2",
      [l.id, b.textId, card.reps, card.intervalDays, card.ease, card.lapses, dueAt]);
    await c.query("insert into activity(learner_id,skill,score,local_day) values ($1,'vocabulary',$2,$3)", [l.id, b.grade === "again" ? 0 : 1, b.day]);
    await c.query("commit");
    return Response.json({ dueAt, intervalDays: card.intervalDays });
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
});
