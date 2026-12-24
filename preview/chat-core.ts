import type { Lang } from "@/lib/i18n";
import type { Level } from "@/lib/plan";

export type Turn = { lb: string; translation: string; correction: { better: string; why: string } | null; hints: { lb: string; translation: string }[] };
type Tr = Record<Lang, string>;
export type Topic = { id: string; name: Tr; scene: string; lesson?: string };
const n = (fr: string, en: string, pt: string, de: string): Tr => ({ fr, en, pt, de });
export const TOPICS: Topic[] = [
  { id: "meet", lesson: "a1-1", name: n("Faire connaissance", "Getting to know you", "Conhecer-se", "Kennenlernen"), scene: "A friendly neighbour in Luxembourg meets the learner for the first time: greetings, name, where they live, family." },
  { id: "work", lesson: "a2-1", name: n("Le travail", "Work", "O trabalho", "Arbeit"), scene: "A new colleague chats with the learner about their job, breaks and holidays." },
  { id: "health", lesson: "a2-2", name: n("Chez le médecin", "At the doctor's", "No médico", "Beim Arzt"), scene: "Role-play: you are the receptionist or doctor, the learner is a patient. Tell the learner to invent symptoms. Do not give real medical advice." },
  { id: "shop", lesson: "a2-3", name: n("Au magasin", "In the shop", "Na loja", "Im Geschäft"), scene: "Role-play: you are a shop assistant, the learner is a customer." },
  { id: "home", lesson: "a2-4", name: n("Le logement", "Home", "A casa", "Wohnen"), scene: "Talk about the learner's flat or house, rooms and neighbours." },
  { id: "free", lesson: "a2-5", name: n("Loisirs et météo", "Free time and weather", "Tempos livres e tempo", "Freizeit und Wetter"), scene: "Talk about weekends, holidays and the weather." },
  { id: "exam", name: n("Entretien d'examen (A2)", "Exam conversation (A2)", "Conversa de exame (A2)", "Prüfungsgespräch (A2)"), scene: "Practice for an A2 speaking exam. Offer two everyday topics, let the learner choose one, then ask one open question at a time, as a calm examiner would. Never say whether the learner would pass." },
];
const LANG: Tr = n("French", "English", "European Portuguese", "German");

export function buildPrompt(topic: Topic, lang: Lang, level: Level, lessons: { id: string; sentences: { lb: string }[] }[], entries: string[] = []) {
  const model = (topic.lesson ? lessons.filter((l) => l.id === topic.lesson) : lessons).flatMap((l) => l.sentences.map((s) => s.lb)).slice(0, 24);
  return `You are a patient Luxembourgish conversation partner in a language-learning app.
Learner: level ${level === "A0" ? "complete beginner" : level}. Their language: ${LANG[lang]}.
Situation: ${topic.scene}

Rules
- "lb" is Luxembourgish only, in official spelling, applying the n-rule (Eifeler Regel). Never slip into German or Dutch. If you are unsure of a word or spelling, choose a simpler sentence you are sure of.
- Write 1 or 2 short sentences for level ${level === "A0" ? "A1" : level}, and end with one question.
- React to what the learner said. If they wrote in their own language, put how to say it in Luxembourgish in "correction".
- "correction": null if their Luxembourgish was correct. Otherwise the full corrected sentence in "better" and one short, kind reason in ${LANG[lang]} in "why". Only correct real mistakes.
- "hints": 2 short Luxembourgish answers the learner could give, with translations.
- All translations and explanations are in ${LANG[lang]}, formal but simple.
- If the learner asks about something else, answer briefly in ${LANG[lang]} in "translation" and lead back to the conversation in "lb".
- Do not ask for private details such as addresses, ID numbers or health history.

Correct Luxembourgish sentences on this subject, from the LOD dictionary, as a guide to style:
${model.map((s) => `- ${s}`).join("\n")}
${entries.length ? `
LOD dictionary entries for words in the learner's last messages. Trust them over your memory for spelling, gender and forms:
${entries.map((e) => `- ${e}`).join("\n")}
` : ""}
Reply with one JSON object only:
{"lb": string, "translation": string, "correction": null | {"better": string, "why": string}, "hints": [{"lb": string, "translation": string}, {"lb": string, "translation": string}]}

Start the conversation now with your first message; "correction" is null for it.`;
}

const str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
export function parseTurn(v: unknown): Turn {
  const o = (v ?? {}) as Record<string, unknown>;
  const lb = str(o.lb), translation = str(o.translation);
  if (!lb || !translation) throw new Error("bad answer");
  const c = o.correction as Record<string, unknown> | null | undefined;
  const hints = Array.isArray(o.hints) ? o.hints.map((h) => ({ lb: str(h?.lb), translation: str(h?.translation) })).filter((h) => h.lb).slice(0, 3) : [];
  return { lb, translation, correction: c && str(c.better) ? { better: str(c.better), why: str(c.why) } : null, hints };
}
/** Splits a sentence so that words with a LOD recording can be played. */
export function splitWords(text: string, sounds: Map<string, string>) {
  return (text.match(/[\p{L}\p{M}]+|[^\p{L}\p{M}]+/gu) ?? []).map((w) => ({ text: w, audio: sounds.get(w.toLowerCase()) }));
}
