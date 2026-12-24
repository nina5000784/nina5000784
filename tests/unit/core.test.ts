import { describe, expect, it } from "vitest";
import { compare } from "@/lib/compare";
import { makePlan } from "@/lib/plan";
import { newCard, review } from "@/lib/srs";
import { streak } from "@/lib/streak";
import { createTimer, format, pause, remainingMs, start } from "@/lib/timer";

const now = new Date("2026-01-01T10:00:00Z");
describe("srs", () => {
  it("grows intervals when remembered and resets when forgotten", () => {
    let c = newCard();
    const seen: number[] = [];
    for (let i = 0; i < 4; i++) { c = review(c, "good", now).card; seen.push(c.intervalDays); }
    expect(seen).toEqual([1, 4, 10, 25]);
    const r = review(c, "again", now);
    expect(r.card).toMatchObject({ reps: 0, lapses: 1 });
    expect(r.dueAt.getTime() - now.getTime()).toBe(600_000);
  });
  it("never drops ease below the floor or passes a year", () => {
    let c = newCard();
    for (let i = 0; i < 20; i++) c = review(c, "again", now).card;
    expect(c.ease).toBeCloseTo(1.3);
    for (let i = 0; i < 40; i++) c = review(c, "easy", now).card;
    expect(c.intervalDays).toBe(365);
  });
});
describe("streak", () => {
  it("counts back from today or yesterday and stops at a gap", () => {
    expect(streak(["2026-03-01", "2026-02-28", "2026-02-26"], "2026-03-01")).toBe(2);
    expect(streak(["2026-02-28"], "2026-03-01")).toBe(1);
    expect(streak(["2026-02-27"], "2026-03-01")).toBe(0);
  });
});
describe("plan", () => {
  it("fills exactly the days and minutes available", () => {
    for (const level of ["A0", "A1", "A2", "B1"] as const)
      for (const minutes of [5, 20, 60]) {
        const p = makePlan({ level, examDate: "2026-04-11", minutes, today: "2026-01-01" });
        expect(p.phases.reduce((a, x) => a + x.days, 0)).toBe(100);
        expect(p.daily.cards + p.daily.lesson + p.daily.speaking).toBe(minutes);
        expect(p.daily.lesson).toBeGreaterThan(0);
      }
  });
  it("flags short preparation and rejects a past date", () => {
    expect(makePlan({ level: "A1", examDate: "2026-01-10", minutes: 20, today: "2026-01-01" }).short).toBe(true);
    expect(() => makePlan({ level: "A1", examDate: "2025-01-10", minutes: 20, today: "2026-01-01" })).toThrow();
  });
});
describe("compare", () => {
  // Neutral tokens: tests carry no unsourced Luxembourgish.
  it("ignores case and punctuation and marks differences", () => {
    expect(compare("Aaa, bbb ccc.", "aaa BBB ccc").understood).toBe(1);
    const r = compare("aaa bbb ccc", "aaa ddd ccc");
    expect(r.diff.map((d) => d.state)).toEqual(["same", "missing", "extra", "same"]);
    expect(r.understood).toBeCloseTo(2 / 3);
  });
  it("keeps accents significant and handles silence", () => {
    expect(compare("ë", "e").understood).toBe(0);
    expect(compare("aaa", "").diff).toEqual([{ word: "aaa", state: "missing" }]);
  });
});
describe("timer", () => {
  it("excludes paused time and stops at zero", () => {
    let t = start(createTimer(600), 0);
    t = pause(t, 60_000);
    expect(remainingMs(t, 999_999)).toBe(540_000);
    t = start(t, 1_000_000);
    expect(format(remainingMs(t, 1_030_000))).toBe("8:30");
    expect(remainingMs(t, 9_999_999)).toBe(0);
  });
});
