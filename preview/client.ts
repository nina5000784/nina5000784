// Test-version storage: everything stays in this browser.
import { review, newCard, type Card, type Grade } from "@/lib/srs";
import type { Lang } from "@/lib/i18n";
import type { Level } from "@/lib/plan";
import data from "../content/lessons.json";

export const luxDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Luxembourg", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export type State = {
  profile: { lang: Lang; level: Level; examDate: string | null; minutes: number } | null;
  record: boolean; done: string[]; cards: Record<string, Card & { due: number }>;
  activity: { skill: string; score: number | null; day: string }[];
};
const KEY = "moien-test-v1";
const empty = (): State => ({ profile: null, record: false, done: [], cards: {}, activity: [] });
let state = empty();
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { /* storage may be blocked: the page still works until it closes */ }
export const getState = () => state;
const set = (s: State) => { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* as above */ } };

export async function saveProfile(p: { lang: string; level: string; examDate: string | null; minutes: number }) {
  if (p.examDate && p.examDate < luxDay()) return "past_date" as const;
  set({ ...state, profile: p as State["profile"] });
  return "ok" as const;
}
export async function setConsent(kind: string, granted: boolean) { if (kind === "record") set({ ...state, record: granted }); }
export async function saveProgress(url: string, b: unknown) {
  const x = b as { lessonId: string; day: string; skill: string; score: number | null; textId: string; grade: Grade };
  if (url === "/api/progress") {
    const words = data.lessons.find((l) => l.id === x.lessonId)?.words ?? [];
    const cards = { ...state.cards };
    for (const w of words) cards[w] ??= { ...newCard(), due: Date.now() };
    const first = !state.done.includes(x.lessonId);
    set({ ...state, cards, done: first ? [...state.done, x.lessonId] : state.done, activity: first ? [...state.activity, { skill: "grammar", score: null, day: x.day }] : state.activity });
  } else if (url === "/api/activity") {
    set({ ...state, activity: [...state.activity, { skill: x.skill, score: x.score, day: x.day }] });
  } else if (url === "/api/review") {
    const r = review(state.cards[x.textId], x.grade, new Date());
    set({ ...state, cards: { ...state.cards, [x.textId]: { ...r.card, due: r.dueAt.getTime() } }, activity: [...state.activity, { skill: "vocabulary", score: x.grade === "again" ? 0 : 1, day: x.day }] });
  } else return false;
  return true;
}
export const reset = () => { set(empty()); };
export const canDownload = () => false;
export const flush = async () => {};
