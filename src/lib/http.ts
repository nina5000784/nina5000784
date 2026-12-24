import type { ZodType } from "zod";
import { getLearner, type Learner } from "./learner";

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Browsers send Origin on every non-GET request; refuse those from other sites. */
export function sameOrigin(req: Request) {
  const o = req.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host === req.headers.get("host"); } catch { return false; }
}

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T | null> {
  try { return schema.parse(await req.json()); } catch { return null; }
}

export async function withLearner<T>(
  req: Request, schema: ZodType<T>, fn: (l: Learner, b: T) => Promise<Response>,
): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "origin");
  const l = await getLearner();
  if (!l) return fail(401, "no_profile");
  const b = await body(req, schema);
  return b === null ? fail(400, "invalid") : fn(l, b);
}
