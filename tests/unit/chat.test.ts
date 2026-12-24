import { describe, expect, it } from "vitest";
import { buildPrompt, parseTurn, splitWords, TOPICS } from "../../preview/chat-core";
import { Dictionary, type Entry } from "../../preview/dictionary";
import entries from "../../content/dictionary.json";
import spec from "../../content/lessons.json";

describe("LOD in the conversation", () => {
  const d = new Dictionary(entries as Entry[], "en");
  it("finds words by Luxembourgish form and by translation", () => {
    expect(d.lookup("ech hu geschafft").join("\n")).toMatch(/^schaffen \(VRB\) = .*to work|work/m);
    expect(d.lookup("where is the pharmacy").join("\n")).toMatch(/^Apdikt /m);
    expect(d.lookup("a ".repeat(500) + "Haus Bett Dier Stull Auto Bus Zuch Brout Kaffi Waasser Dag Joer Mamm Papp Kand Buch").length).toBeLessThanOrEqual(14);
  });
  it("knows every word of the lessons and flags German and invented ones", () => {
    for (const s of [...spec.lessons.flatMap((l) => l.sentences), ...spec.speaking]) expect(d.unknown(s.lb), s.lb).toEqual([]);
    expect(d.unknown("Ich arbeite heute, Xyzwort")).toEqual(expect.arrayContaining(["Xyzwort", "arbeite", "heute"]));
  });
});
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
