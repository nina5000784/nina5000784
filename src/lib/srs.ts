/** Spaced repetition, a simplified SM-2. */
export type Card = { reps: number; intervalDays: number; ease: number; lapses: number };
export type Grade = "again" | "hard" | "good" | "easy";
export const newCard = (): Card => ({ reps: 0, intervalDays: 0, ease: 2.5, lapses: 0 });

export function review(c: Card, g: Grade, now: Date): { card: Card; dueAt: Date } {
  if (g === "again") {
    const card = { reps: 0, intervalDays: 0, ease: Math.max(1.3, c.ease - 0.2), lapses: c.lapses + 1 };
    return { card, dueAt: new Date(now.getTime() + 10 * 60_000) };
  }
  const ease = Math.max(1.3, c.ease + { hard: -0.15, good: 0, easy: 0.15 }[g]);
  let days: number;
  if (c.reps === 0) days = g === "easy" ? 3 : 1;
  else if (c.reps === 1) days = { hard: 2, good: 4, easy: 6 }[g];
  else days = Math.max(c.intervalDays + 1, Math.round(c.intervalDays * (g === "hard" ? 1.2 : ease)));
  days = Math.min(days, 365);
  return {
    card: { reps: c.reps + 1, intervalDays: days, ease, lapses: c.lapses },
    dueAt: new Date(now.getTime() + days * 86_400_000),
  };
}
