import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { fail } from "@/lib/http";
import { isAdmin } from "@/lib/admin";
import { parseRange } from "@/lib/range";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/audio/[id]">) {
  const { id } = await ctx.params;
  const mime = req.nextUrl.searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail(404, "audio");
  // Recordings of unpublished texts are visible to the teacher only.
  const r = await db().query(
    `select f.mime, f.bytes, exists(select 1 from published_text p where p.audio_id=f.audio_id) pub
     from audio_file f where f.audio_id=$1 and f.mime=$2`, [id, mime]);
  const f = r.rows[0];
  if (!f || (!f.pub && !(await isAdmin()))) return fail(404, "audio");
  const bytes: Buffer = f.bytes;
  const h: Record<string, string> = {
    "content-type": f.mime, "accept-ranges": "bytes", "x-content-type-options": "nosniff",
    "cache-control": f.pub ? "public, max-age=86400" : "no-store",
  };
  const range = parseRange(req.headers.get("range"), bytes.length);
  if (range === "invalid") return new Response(null, { status: 416, headers: { ...h, "content-range": `bytes */${bytes.length}` } });
  const part = range ? bytes.subarray(range.start, range.end + 1) : bytes;
  h["content-length"] = String(part.length);
  if (range) h["content-range"] = `bytes ${range.start}-${range.end}/${bytes.length}`;
  return new Response(new Uint8Array(part), { status: range ? 206 : 200, headers: h });
}
