import { z } from "zod";
import { db } from "@/lib/db";
import { withLearner } from "@/lib/http";

const Consent = z.object({ kind: z.enum(["record", "luxasr"]), granted: z.boolean() });
export const POST = (req: Request) => withLearner(req, Consent, async (l, b) => {
  await db().query(
    `insert into consent(learner_id,kind,granted) values ($1,$2,$3)
     on conflict (learner_id,kind) do update set granted=$3, updated_at=now()`, [l.id, b.kind, b.granted]);
  return Response.json({ ok: true });
});
