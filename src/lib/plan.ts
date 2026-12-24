export type Level = "A0" | "A1" | "A2" | "B1";
export type Phase = { id: "foundations" | "daily_life" | "listening_b1" | "exam_practice"; days: number };
export type Plan = {
  daysLeft: number | null;
  phases: Phase[];
  daily: { cards: number; lesson: number; speaking: number };
  /** The time to the exam is under four weeks: the interface suggests checking a later date. */
  short: boolean;
};
const DAY = 86_400_000;

export function makePlan(i: { level: Level; examDate: string | null; minutes: number; today: string }): Plan {
  const cards = Math.max(2, Math.round(i.minutes * 0.3));
  const speaking = Math.max(1, Math.round(i.minutes * 0.25));
  const daily = { cards, speaking, lesson: i.minutes - cards - speaking };
  const daysLeft = i.examDate
    ? Math.round((Date.parse(i.examDate + "T00:00:00Z") - Date.parse(i.today + "T00:00:00Z")) / DAY)
    : null;
  if (daysLeft !== null && daysLeft < 0) throw new RangeError("Exam date is in the past");
  const weights: Record<Phase["id"], number> = {
    foundations: { A0: 4, A1: 2, A2: 0, B1: 0 }[i.level],
    daily_life: { A0: 3, A1: 3, A2: 2, B1: 0 }[i.level],
    listening_b1: { A0: 2, A1: 3, A2: 4, B1: 2 }[i.level],
    exam_practice: 2,
  };
  const ids = (Object.keys(weights) as Phase["id"][]).filter((k) => weights[k] > 0);
  const sum = ids.reduce((a, k) => a + weights[k], 0);
  const total = daysLeft ?? sum * 14; // no date: two weeks per unit of weight
  let used = 0;
  const phases = ids.map((id, n) => {
    const days = n === ids.length - 1 ? total - used : Math.floor((total * weights[id]) / sum);
    used += days;
    return { id, days };
  });
  return { daysLeft, phases, daily, short: daysLeft !== null && daysLeft < 28 };
}
