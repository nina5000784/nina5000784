/** Exam timer based on timestamps, so a throttled background tab cannot slow it down. */
export type Timer = { totalMs: number; elapsedMs: number; startedAt: number | null };
export const createTimer = (seconds: number): Timer => ({ totalMs: seconds * 1000, elapsedMs: 0, startedAt: null });
const elapsed = (t: Timer, now: number) => t.elapsedMs + (t.startedAt === null ? 0 : now - t.startedAt);
export const remainingMs = (t: Timer, now: number) => Math.max(0, t.totalMs - elapsed(t, now));
export const start = (t: Timer, now: number): Timer => (t.startedAt === null ? { ...t, startedAt: now } : t);
export const pause = (t: Timer, now: number): Timer => ({ ...t, elapsedMs: elapsed(t, now), startedAt: null });
export function format(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
