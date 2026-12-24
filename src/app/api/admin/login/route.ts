import { cookies } from "next/headers";
import { z } from "zod";
import { ADMIN_COOKIE, adminToken, checkPassword } from "@/lib/admin";
import { body, fail, sameOrigin } from "@/lib/http";

// Per process: at most 10 wrong passwords in 10 minutes.
let wrong: number[] = [];
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "origin");
  wrong = wrong.filter((t) => t > Date.now() - 600_000);
  if (wrong.length >= 10) return fail(429, "wait");
  const b = await body(req, z.object({ password: z.string().max(200) }));
  if (!b || !checkPassword(b.password)) { wrong.push(Date.now()); return fail(401, "password"); }
  (await cookies()).set(ADMIN_COOKIE, adminToken(), {
    httpOnly: true, sameSite: "strict", path: "/", maxAge: 8 * 3600,
    secure: req.headers.get("x-forwarded-proto") === "https" || new URL(req.url).protocol === "https:",
  });
  return Response.json({ ok: true });
}
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, "origin");
  (await cookies()).delete(ADMIN_COOKIE);
  return Response.json({ ok: true });
}
