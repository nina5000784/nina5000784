import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Credits } from "@/components/credits";
import { ExamRules } from "@/components/exam-rules";
import { Flashcards } from "@/components/flashcards";
import { HomeView } from "@/components/home-view";
import { LessonView } from "@/components/lesson-view";
import { Mock } from "@/components/mock";
import { Nav } from "@/components/nav";
import { ProfileForm } from "@/components/profile-form";
import { Speaking } from "@/components/speaking";
import { Button, Card, H1, H2 } from "@/components/ui";
import { Welcome } from "@/components/welcome";
import { exam } from "@/config/exam";
import type { Lesson, Phrase, Question, Text } from "@/lib/content";
import { translator, type Lang } from "@/lib/i18n";
import spec from "../content/lessons.json";
import lod from "../content/lod.json";
import { getState, luxDay, reset } from "./client";
import { Chat, ChatCard } from "./chat";
import { useHash } from "./shims";

type Tr = Record<Lang, string>;
type Src = Tr & { lb: string };
const byId = new Map(lod.map((x) => [x.id, x]));
const byText = new Map(lod.filter((x) => x.kind === "sentence").map((x) => [x.lb, x]));
const text = (x: (typeof lod)[number], tr: string, reviewed: boolean): Text => ({
  id: x.id, kind: x.kind as Text["kind"], lb: x.lb, ipa: x.ipa, tr, trReviewed: reviewed, status: "from_source", sourceUrl: x.source_url,
  audio: { id: x.audio, kind: "native", types: ["audio/mpeg"] },
});
const word = (id: string, l: Lang) => { const x = byId.get(id)!; return text(x, (x.translations as Tr)[l], true); };
const sentence = (s: Src, l: Lang) => text(byText.get(s.lb)!, s[l], false);

function App() {
  const hash = useHash();
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); addEventListener("moien-change", f); return () => removeEventListener("moien-change", f); }, []);
  const s = getState();
  const lang = s.profile?.lang ?? "fr";
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { scrollTo(0, 0); }, [hash]);
  return <><main className="mx-auto max-w-xl space-y-5 px-4 pt-6 pb-28">{s.profile ? <Screen key={`${hash}-${lang}`} hash={hash} lang={lang} /> : <Welcome />}</main>{s.profile && <Nav lang={lang} />}</>;
}

function Screen({ hash, lang }: { hash: string; lang: Lang }) {
  const t = translator(lang);
  // Read once per visit: the screens keep their own state while they are open.
  const [s] = useState(getState);
  const [now] = useState(() => Date.now());
  const consents = { record: s.record, luxasr: false };
  const lesson = useMemo<Lesson | null>(() => {
    const l = spec.lessons.find((x) => `lesson-${x.id}` === hash);
    return l ? { id: l.id, title: l.title[lang], grammar: l.grammar[lang], words: l.words.map((w) => word(w, lang)), sentences: l.sentences.map((x) => sentence(x, lang)), sounds: l.sounds.map((x) => ({ ...x, word: word(x.word, lang) })) } : null;
  }, [hash, lang]);
  const due = Object.entries(s.cards).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
  if (lesson) return <LessonView lesson={lesson} lang={lang} consents={consents} asr={false} />;
  if (hash === "cards") return <Flashcards initial={due.slice(0, 30).map((id) => word(id, lang))} lang={lang} />;
  if (hash === "speaking") return <Speaking lang={lang} consents={consents} minutes={exam.speakingPartMinutes.value} phrases={spec.speaking.map((x): Phrase => ({ ...sentence(x, lang), for: x.for as Phrase["for"] }))} />;
  if (hash === "exam") return <div className="space-y-5"><H1>{t("exam")}</H1><Mock lang={lang} consents={consents} questions={spec.listening.map((x, i): Question => ({ id: `q${i}`, lb: x.lb, q: x.q[lang], options: x.o[lang], answer: x.answer, audio: sentence(x as unknown as Src, lang).audio! }))}><ExamRules t={t} /></Mock></div>;
  if (hash === "chat") return <Chat lang={lang} level={s.profile!.level} />;
  if (hash === "more") return <More lang={lang} />;
  const skills = [...new Set(s.activity.map((a) => a.skill))].map((skill) => {
    const a = s.activity.filter((x) => x.skill === skill), sc = a.flatMap((x) => (x.score === null ? [] : [x.score]));
    return { skill, n: a.length, score: sc.length ? sc.reduce((p, c) => p + c, 0) / sc.length : null };
  });
  const p = s.profile!;
  return <><p className="text-sm text-muted">{t("testNotice")}</p><ChatCard lang={lang} /><HomeView lang={lang} l={{ level: p.level, exam_date: p.examDate, minutes_per_day: p.minutes }} today={luxDay()}
    ls={spec.lessons.map((l) => ({ id: l.id, level: l.level, title: l.title[lang], done: s.done.includes(l.id) }))}
    st={{ days: s.activity.map((a) => a.day), skills, due: due.length }} /></>;
}

function More({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const [ask, setAsk] = useState(false);
  return <div className="space-y-5"><H1>{t("more")}</H1>
    <Card><H2>{t("settings")}</H2><ProfileForm isNew={false} init={getState().profile!} /></Card>
    <Card className="space-y-4"><H2>{t("privacy")}</H2><p>{t("testNotice")}</p>
      {ask ? <><p>{t("delSure")}</p><div className="flex flex-wrap gap-3"><Button kind="danger" onClick={() => { reset(); location.hash = "home"; dispatchEvent(new Event("moien-change")); }}>{t("delYes")}</Button><Button kind="soft" onClick={() => setAsk(false)}>{t("cancel")}</Button></div></>
        : <Button kind="danger" onClick={() => setAsk(true)}>{t("del")}</Button>}</Card>
    <Credits t={t} asr={false} /></div>;
}
createRoot(document.getElementById("app")!).render(<App />);
