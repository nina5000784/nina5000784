"use client";
import { useEffect, useState } from "react";
import { estimate, shortMock } from "@/config/exam";
import { luxDay, saveProgress } from "@/lib/client";
import type { Question } from "@/lib/content";
import { translator, type Lang } from "@/lib/i18n";
import { AudioButton } from "./audio";
import { Countdown } from "./countdown";
import type { Consents } from "./recorder";
import { SelfCheck, Task } from "./speaking";
import { Button, Card, H2 } from "./ui";

type Step = "intro" | "interview" | "picture" | "self" | "listening" | "result";
export function Mock({ questions, lang, consents, children }: { questions: Question[]; lang: Lang; consents: Consents; children: React.ReactNode }) {
  const t = translator(lang);
  const [step, setStep] = useState<Step>("intro");
  const [speaking, setSpeaking] = useState(0);
  const [ans, setAns] = useState<Record<string, number>>({});
  const [error, setError] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  const right = questions.filter((q) => ans[q.id] === q.answer).length;
  const submit = async () => {
    setStep("result");
    const day = luxDay();
    const r = await Promise.all([
      saveProgress("/api/activity", { skill: "listening", score: right / questions.length, day }),
      saveProgress("/api/activity", { skill: "speaking", score: speaking, day }),
    ]);
    setError(!r.every(Boolean));
  };
  if (step === "intro") return <>
    <Card className="space-y-3"><H2>{t("mockTitle")}</H2><p>{t("mockIntro", { a: shortMock.speakingPartSeconds / 60, b: shortMock.listeningSeconds / 60 })}</p>
      <p className="font-semibold">{t("notOfficial")}</p><Button className="w-full" onClick={() => setStep("interview")}>{t("start")}</Button></Card>
    {children}</>;
  if (step === "interview" || step === "picture") return <>
    <Task key={step} part={step} t={t} seconds={shortMock.speakingPartSeconds} consents={consents} auto />
    <Button className="w-full" onClick={() => setStep(step === "interview" ? "picture" : "self")}>{t("next")}</Button></>;
  if (step === "self") return <SelfCheck t={t} onDone={(s) => { setSpeaking(s); setStep("listening"); }} />;
  if (step === "listening") return <>
    <div className="sticky top-2 z-10"><Countdown seconds={shortMock.listeningSeconds} t={t} auto onEnd={submit} /></div>
    {questions.map((q, n) => (
      <Card key={q.id}><fieldset><legend className="mb-3 font-bold">{t("question", { n: n + 1 })}</legend>
        <AudioButton clip={q.audio} label={t("question", { n: n + 1 })} t={t} />
        <p className="my-3 font-semibold">{q.q}</p>
        <div className="grid gap-2">{q.options.map((o, i) => (
          <label key={i} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 border-sand px-4 py-2 has-checked:border-pine has-checked:bg-pine/10 has-focus-visible:outline-3 has-focus-visible:outline-brick">
            <input type="radio" name={q.id} className="size-5 shrink-0 accent-pine" checked={ans[q.id] === i} onChange={() => setAns({ ...ans, [q.id]: i })} />{o}</label>))}</div></fieldset></Card>
    ))}
    <Button className="w-full" onClick={submit}>{t("submit")}</Button></>;
  const l = questions.length ? (right / questions.length) * 100 : 0;
  const e = estimate(speaking * 100, l);
  return <>
    <Card><p className="font-bold text-brick-deep">{t("estimate")}</p><p className="text-2xl font-bold" data-testid="verdict">{t(e.reached ? "reached" : "notReached")}</p>
      <dl className="my-4 space-y-1">{([["speaking", speaking * 100], ["listening", l], ["average", e.average]] as const).map(([k, v]) => <div key={k} className="flex justify-between"><dt>{t(k)}</dt><dd className="font-bold tabular-nums">{Math.round(v)} %</dd></div>)}</dl>
      <p>{t("notOfficial")}</p>{error && <p role="alert" className="mt-2 text-brick-deep">{t("error")}</p>}</Card>
    <Card><H2>{t("listening")}: {t("result", { n: right, m: questions.length })}</H2>
      <ol className="space-y-4">{questions.map((q) => <li key={q.id}><p lang="lb" className="text-lg font-bold">{q.lb}</p><p>{q.q}</p>
        <p className="font-semibold">{ans[q.id] === q.answer ? `✓ ${t("correct")}: ${q.options[q.answer]}` : `✗ ${t("wrong", { a: q.options[q.answer] })}`}</p></li>)}</ol></Card>
    <Button className="w-full" onClick={() => { setAns({}); setStep("intro"); }}>{t("retry")}</Button></>;
}
