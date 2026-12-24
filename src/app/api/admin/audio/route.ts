import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { fail, sameOrigin } from "@/lib/http";
import { sniffAudio } from "@/lib/sniff";

const MAX = 10 * 1024 * 1024;
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "origin");
  if (!(await isAdmin())) return fail(401, "teacher");
  if (Number(req.headers.get("content-length") ?? 0) > MAX + 10_000) return fail(413, "size");
  const form = await req.formData().catch(() => null);
  const file = form?.get("file"), id = form?.get("textId"), kind = form?.get("kind"), speaker = String(form?.get("speaker") ?? "").trim();
  if (!(file instanceof File) || typeof id !== "string" || (kind !== "native" && kind !== "synthetic") || !speaker) return fail(400, "invalid");
  // The teacher confirms that the voice is Luxembourgish; other languages are not accepted.
  if (form?.get("luxembourgish") !== "yes") return fail(400, "voice");
  if (file.size > MAX) return fail(413, "size");
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = sniffAudio(bytes);
  if (!mime) return fail(415, "type");
  const c = await db().connect();
  try {
    await c.query("begin");
    const a = await c.query("insert into audio(kind,voice,source) values ($1,'lb',$2) returning id", [kind, speaker.slice(0, 100)]);
    await c.query("insert into audio_file values ($1,$2,$3)", [a.rows[0].id, mime, bytes]);
    const u = await c.query("update lb_text set audio_id=$2 where id=$1", [id, a.rows[0].id]);
    await c.query(u.rowCount ? "commit" : "rollback");
    return u.rowCount ? Response.json({ ok: true }) : fail(404, "text");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
