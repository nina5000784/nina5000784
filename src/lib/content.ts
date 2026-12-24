import { db } from "./db";
import type { Lang } from "./i18n";

type Tr = Record<Lang, string>;
export type Audio = { id: string; kind: "native" | "synthetic"; types: string[] };
export type Text = {
  id: string; kind: "word" | "sentence"; lb: string; ipa: string | null; tr: string; trReviewed: boolean;
  status: "from_source" | "approved"; sourceUrl: string | null; audio: Audio | null;
};
const COLS = `t.id, t.kind, t.lb, t.ipa, t.translations, t.translation_origin, t.status, t.source_url,
  case when a.id is null then null else json_build_object('id',a.id,'kind',a.kind,
    'types',(select json_agg(f.mime order by f.mime desc) from audio_file f where f.audio_id=a.id)) end as audio`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toText = (r: any, lang: Lang): Text => ({
  id: r.id, kind: r.kind, lb: r.lb, ipa: r.ipa, tr: r.translations?.[lang] ?? "", trReviewed: r.translation_origin !== "app",
  status: r.status, sourceUrl: r.source_url, audio: r.audio?.types ? r.audio : null,
});

export type LessonHead = { id: string; level: string; title: string; done: boolean };
export async function lessons(lang: Lang, learnerId: string): Promise<LessonHead[]> {
  const r = await db().query(
    `select l.id, l.level, l.title, p.learner_id is not null as done from lesson l
     left join lesson_progress p on p.lesson_id=l.id and p.learner_id=$1 order by l.level, l.position`, [learnerId]);
  return r.rows.map((x) => ({ id: x.id, level: x.level, title: (x.title as Tr)[lang], done: x.done }));
}

export type Lesson = { id: string; title: string; grammar: string; words: Text[]; sentences: Text[]; sounds: { spelling: string; ipa: string; word: Text }[] };
export async function lesson(id: string, lang: Lang): Promise<Lesson | null> {
  const l = (await db().query("select title, body from lesson where id=$1", [id])).rows[0];
  if (!l) return null;
  const texts = (await db().query(
    `select ${COLS} from lesson_text lt join published_text t on t.id=lt.text_id left join audio a on a.id=t.audio_id
     where lt.lesson_id=$1 order by lt.position`, [id])).rows.map((r) => toText(r, lang));
  const sounds = (l.body.sounds as { spelling: string; ipa: string; word: string }[]).flatMap((s) => {
    const word = texts.find((t) => t.id === s.word);
    return word ? [{ ...s, word }] : [];
  });
  return {
    id, title: l.title[lang], grammar: l.body.grammar[lang], sounds,
    words: texts.filter((t) => t.kind === "word"), sentences: texts.filter((t) => t.kind === "sentence"),
  };
}

export async function dueCards(learnerId: string, lang: Lang): Promise<Text[]> {
  const r = await db().query(
    `select ${COLS} from card c join published_text t on t.id=c.text_id left join audio a on a.id=t.audio_id
     where c.learner_id=$1 and c.due_at<=now() order by c.due_at, t.id limit 30`, [learnerId]);
  return r.rows.map((x) => toText(x, lang));
}

export type Phrase = Text & { for: "interview" | "picture" };
export type Question = { id: string; audio: Audio; lb: string; q: string; options: string[]; answer: number };
export async function speakingPhrases(lang: Lang): Promise<Phrase[]> {
  const r = await db().query(
    `select ${COLS}, e.body from exercise e join published_text t on t.id=e.text_id left join audio a on a.id=t.audio_id
     where e.kind='speaking' order by e.position`);
  return r.rows.map((x) => ({ ...toText(x, lang), for: x.body.for }));
}
export async function listeningQuestions(lang: Lang): Promise<Question[]> {
  const r = await db().query(
    `select ${COLS}, e.id as eid, e.body from exercise e join published_text t on t.id=e.text_id join audio a on a.id=t.audio_id
     where e.kind='listening' order by e.position`);
  return r.rows.filter((x) => x.audio?.types).map((x) => ({ id: x.eid, audio: x.audio, lb: x.lb, q: x.body.q[lang], options: x.body.o[lang], answer: x.body.answer }));
}

export async function stats(learnerId: string) {
  const [days, skills, due] = await Promise.all([
    db().query("select distinct local_day::text d from activity where learner_id=$1", [learnerId]),
    db().query("select skill, count(*)::int n, avg(score)::float score from activity where learner_id=$1 group by skill", [learnerId]),
    db().query("select count(*)::int n from card c join published_text t on t.id=c.text_id where learner_id=$1 and due_at<=now()", [learnerId]),
  ]);
  return { days: days.rows.map((r) => r.d as string), skills: skills.rows as { skill: string; n: number; score: number | null }[], due: due.rows[0].n as number };
}
export async function consents(learnerId: string) {
  const r = await db().query("select kind, granted from consent where learner_id=$1", [learnerId]);
  const g = (k: string) => r.rows.some((x) => x.kind === k && x.granted);
  return { record: g("record"), luxasr: g("luxasr") };
}
