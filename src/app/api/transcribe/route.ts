import { db } from "@/lib/db";
import { fail, sameOrigin } from "@/lib/http";
import { getLearner } from "@/lib/learner";
import { luxasrEnabled, transcribe } from "@/lib/luxasr";

const MAX = 5 * 1024 * 1024;
/** Passes a recording to LuxASR and returns the text. The audio is never written to disk or database. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "origin");
  const l = await getLearner();
  if (!l) return fail(401, "no_profile");
  if (!luxasrEnabled()) return fail(503, "luxasr_not_authorised");
  const ok = await db().query("select 1 from consent where learner_id=$1 and kind='luxasr' and granted", [l.id]);
  if (!ok.rowCount) return fail(403, "consent");
  const mime = (req.headers.get("content-type") ?? "").split(";")[0];
  if (!mime.startsWith("audio/")) return fail(415, "type");
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return fail(413, "size");
  const audio = await req.arrayBuffer();
  if (!audio.byteLength || audio.byteLength > MAX) return fail(413, "size");
  try {
    return Response.json({ text: await transcribe(audio, mime) });
  } catch (e) {
    console.error("transcription failed:", (e as Error).message);
    return fail(502, "luxasr_failed");
  }
}
