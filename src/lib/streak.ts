const DAY = 86_400_000;
/** Consecutive active days ending today, or yesterday if today has no activity yet. Days are YYYY-MM-DD. */
export function streak(days: string[], today: string): number {
  const set = new Set(days);
  let t = Date.parse(today + "T00:00:00Z");
  const key = () => new Date(t).toISOString().slice(0, 10);
  if (!set.has(key())) t -= DAY;
  let n = 0;
  while (set.has(key())) { n++; t -= DAY; }
  return n;
}
