import { describe, expect, it } from "vitest";
import { buildPrompt, parseTurn, splitWords, TOPICS } from "../../preview/chat-core";
import spec from "../../content/lessons.json";

describe("conversation practice", () => {
  it("gives every topic real dictionary sentences as a guide", () => {
    for (const t of TOPICS) expect(buildPrompt(t, "pt", "A1", spec.lessons).match(/^- \S/gm)!.length).toBeGreaterThan(10);
    expect(buildPrompt(TOPICS[2], "pt", "A1", spec.lessons)).toContain("ech hunn zënter dräi Deeg permanent Kappwéi");
  });
  it("rejects unusable answers and tidies partial ones", () => {
    for (const bad of [null, "x", {}, { lb: "Moien" }]) expect(() => parseTurn(bad)).toThrow();
    expect(parseTurn({ lb: "Moien!", translation: "Hi!", correction: { better: "" }, hints: [null, { lb: "Jo" }] })).toEqual({ lb: "Moien!", translation: "Hi!", correction: null, hints: [{ lb: "Jo", translation: "" }] });
  });
  it("finds words that have a recording and keeps the text whole", () => {
    const p = splitWords("Moien, d'Aarbecht!", new Map([["aarbecht", "x"]]));
    expect(p.map((w) => w.text).join("")).toBe("Moien, d'Aarbecht!");
    expect(p.filter((w) => w.audio).map((w) => w.text)).toEqual(["Aarbecht"]);
  });
});
