"use client";
import { useState } from "react";
import { luxDay, saveProgress } from "@/lib/client";
import type { Phrase } from "@/lib/content";
import { translator, type Lang, type T } from "@/lib/i18n";
import { Countdown } from "./countdown";
import { Recorder, type Consents } from "./recorder";
import { Scene } from "./scene";
import { TextRow } from "./text-row";
import { Button, Card, H1, H2, Note } from "./ui";

export function Task({ part, t, seconds, consents, auto }: { part: "interview" | "picture"; t: T; seconds: number; consents: Consents; auto?: boolean }) {
  return (
    <Card className="space-y-4">
      <H2>{t(part)}</H2>
      <Countdown seconds={seconds} t={t} auto={auto} />
      {part === "picture" && <Scene alt={t("pictureAlt")} />}
      <div><p className="font-semibold">{t("promptsHint")}</p>
        <ul className="list-disc space-y-1 pl-5">{(part === "interview" ? (["p1", "p2", "p3"] as const) : (["p4", "p5"] as const)).map((p) => <li key={p}>{t(p)}</li>)}</ul></div>
      <Recorder t={t} consents={consents} asr={false} />
    </Card>
  );
}

const CRITERIA = ["c1", "c2", "c3", "c4", "c5"] as const;
export function SelfCheck({ t, onDone }: { t: T; onDone: (score: number) => void }) {
  const [v, setV] = useState<Record<string, number>>({});
  return (
    <Card className="space-y-4">
      <H2>{t("selfCheck")}</H2><p>{t("selfHint")}</p>
      {CRITERIA.map((c) => (
        <fieldset key={c}><legend className="mb-1 font-semibold">{t(c)}</legend>
          <div className="grid grid-cols-3 gap-2">{([0, 1, 2] as const).map((n) => (
            <label key={n} className="flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-sand px-2 text-center text-sm has-checked:border-pine has-checked:bg-pine/10 has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-brick">
              <input type="radio" name={c} className="sr-only" checked={v[c] === n} onChange={() => setV({ ...v, [c]: n })} />{t(`r${n}`)}</label>))}</div></fieldset>
      ))}
      <Button className="w-full" disabled={Object.keys(v).length < CRITERIA.length} onClick={() => onDone(CRITERIA.reduce((a, c) => a + v[c], 0) / (2 * CRITERIA.length))}>{t("next")}</Button>
    </Card>
  );
}

export function Speaking({ phrases, lang, minutes, consents }: { phrases: Phrase[]; lang: Lang; minutes: number; consents: Consents }) {
  const t = translator(lang);
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [score, setScore] = useState(0);
  const [error, setError] = useState(false);
  const part = step === 0 ? "interview" : "picture";
  return (
    <div className="space-y-5">
      <H1>{t("speaking")}</H1>
      {step < 2 && <>
        <p>{t("spIntro", { n: minutes })}</p>
        <Task key={part} part={part} t={t} seconds={minutes * 60} consents={consents} />
        <Card><H2>{t("usePhrases")}</H2><ul>{phrases.filter((p) => p.for === part).map((p) => <TextRow key={p.id} x={p} t={t} lang={lang} />)}</ul>
          <div className="mt-3 space-y-2"><Note>{t("trUnreviewed")}</Note><Note>{t("noModel")}</Note></div></Card>
        <Button className="w-full" onClick={() => { setStep(step === 0 ? 1 : 2); window.scrollTo(0, 0); }}>{t("next")}</Button>
      </>}
      {step === 2 && <SelfCheck t={t} onDone={async (s) => {
        setScore(s);
        const ok = await saveProgress("/api/activity", { skill: "speaking", score: s, day: luxDay() });
        setError(!ok); setStep(3);
      }} />}
      {step === 3 && <Card><p className="text-sm font-semibold">{t("estimate")}</p><p className="text-4xl font-bold">{Math.round(score * 100)} %</p><p className="my-3">{t("notOfficial")}</p>
        {error && <p role="alert" className="text-brick-deep">{t("error")}</p>}<Button onClick={() => setStep(0)}>{t("retry")}</Button></Card>}
    </div>
  );
}
