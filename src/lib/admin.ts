import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "moien_teacher";
const secret = () => (process.env.ADMIN_PASSWORD ?? "").length >= 12 ? process.env.ADMIN_PASSWORD! : null;
const sign = (s: string, key: string) => createHmac("sha256", key).update(s).digest("base64url");
const equal = (a: string, b: string) => {
  const k = "compare"; // equal-length digests, so length is not leaked
  return timingSafeEqual(Buffer.from(sign(a, k)), Buffer.from(sign(b, k)));
};
export const checkPassword = (p: string) => { const s = secret(); return !!s && equal(p, s); };
export const adminToken = (now = Date.now()) => { const e = String(now + 8 * 3_600_000); return `${e}.${sign(e, secret()!)}`; };
export function validToken(t: string | undefined, now = Date.now()) {
  const s = secret();
  const [exp, sig] = (t ?? "").split(".");
  return !!s && !!exp && !!sig && equal(sig, sign(exp, s)) && Number(exp) > now;
}
export const isAdmin = async () => validToken((await cookies()).get(ADMIN_COOKIE)?.value);
