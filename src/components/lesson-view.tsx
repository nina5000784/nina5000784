"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { canDownload, luxDay, saveProgress } from "@/lib/client";
import { clipUrl } from "@/lib/clip";
import type { Lesson, Text } from "@/lib/content";
import { translator, type Lang } from "@/lib/i18n";
import { AudioButton } from "./audio";
import { Recorder, type Consents } from "./recorder";
import { TextRow } from "./text-row";
import { Button, Card, H1, H2, Note } from "./ui";

/** Quiz options are chosen by position, so the server and browser render the same thing. */
function quiz(words: Text[]) {
  return words.filter((w) => w.audio).slice(0, 5).map((w, i) => {
    const others = words.filter((o) => o.id !== w.id && o.tr !== w.tr);
    const o = [others[i % others.length], others[(i + 3) % others.length]];
    o.splice(i % 3, 0, w);
    return { word: w, options: o };
  });
}

export function LessonView({ lesson, lang, consents, asr }: { lesson: Lesson; lang: Lang; consents: Consents; asr: boolean }) {
  const t = translator(lang);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [error, setError] = useState(false);
  const [done, setDone] = useState(false);
  const [spoke, setSpoke] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const qs = useMemo(() => quiz(lesson.words), [lesson.words]);
  const STEPS = 5;
  useEffect(() => { if (first.current) { first.current = false; return; } top.current?.focus(); window.scrollTo(0, 0); }, [step, done]);

  const finish = async () => {
    setError(false);
    const day = luxDay();
    const right = qs.filter((q) => picked[q.word.id] === q.word.id).length;
    const r = await Promise.all([
      saveProgress("/api/progress", { lessonId: lesson.id, day }),
      saveProgress("/api/activity", { skill: "listening", score: right / qs.length, day }),
      ...(spoke ? [saveProgress("/api/activity", { skill: "speaking", score: null, day })] : []),
    ]);
    if (r.every(Boolean)) setDone(true); else setError(true);
  };
  const say = lesson.sentences[0];
  return (
    <div className="space-y-5">
      <div ref={top} tabIndex={-1} className="space-y-3 outline-none">
        <H1>{lesson.title}</H1>
        <p className="text-sm font-semibold text-muted">{t("step", { n: step + 1, m: STEPS })}</p>
        <div className="h-2 rounded-full bg-sand" aria-hidden><div className="h-2 rounded-full bg-brick" style={{ width: `${((step + 1) / STEPS) * 100}%` }} /></div>
      </div>
      {done ? (
        <Card><p role="status" className="mb-4 text-lg font-semibold">{t("finished")}</p>
          <div className="flex gap-3"><Link href="/cards" className="inline-flex min-h-12 items-center rounded-2xl bg-pine px-5 font-semibold text-white">{t("cards")}</Link>
            <Link href="/" className="inline-flex min-h-12 items-center rounded-2xl border-2 border-pine/25 px-5 font-semibold text-pine-deep">{t("home")}</Link></div></Card>
      ) : (
        <>
          {step === 0 && <><Card><H2>{t("words")}</H2><ul>{lesson.words.map((x) => <TextRow key={x.id} x={x} t={t} lang={lang} />)}</ul></Card><Offline lesson={lesson} lang={lang} /></>}
          {step === 1 && <Card><H2>{t("sentences")}</H2><ul>{lesson.sentences.map((x) => <TextRow key={x.id} x={x} t={t} lang={lang} />)}</ul><Note>{t("trUnreviewed")}</Note></Card>}
          {step === 2 && <>
            <Card><H2>{t("grammar")}</H2><p className="mb-3 text-lg">{lesson.grammar}</p><Note>{t("noteUnreviewed")}</Note></Card>
            <Card><H2>{t("sounds")}</H2><p className="mb-2">{t("soundsHint")}</p>
              <ul>{lesson.sounds.map((s) => <li key={s.spelling} className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 border-b border-sand py-3 last:border-0">
                <span className="w-14 shrink-0 text-2xl font-bold text-brick-deep"><span lang="lb">{s.spelling}</span><span className="block font-ipa text-base text-muted">[{s.ipa}]</span></span>
                <span lang="lb" className="flex-1 text-xl font-bold">{s.word.lb}</span><AudioButton clip={s.word.audio} label={s.word.lb} t={t} /></li>)}</ul></Card>
          </>}
          {step === 3 && <Card><H2>{t("listening")}</H2><ol className="space-y-6">
            {qs.map((q, n) => { const p = picked[q.word.id]; return (
              <li key={q.word.id}><fieldset disabled={!!p}><legend className="mb-2 font-semibold">{n + 1}. {t("quizAsk")}</legend>
                <AudioButton clip={q.word.audio} label={t("question", { n: n + 1 })} t={t} />
                <div className="mt-2 grid gap-2">{q.options.map((o) => <button key={o.id} type="button" onClick={() => setPicked({ ...picked, [q.word.id]: o.id })}
                  className={`min-h-12 rounded-2xl border-2 px-4 text-left ${p && o.id === q.word.id ? "border-pine bg-pine/10 font-semibold" : p === o.id ? "border-brick bg-brick/10" : "border-sand bg-white"}`}>{o.tr}</button>)}</div>
                <p role="status" className="mt-1 font-semibold">{p ? (p === q.word.id ? t("correct") : t("wrong", { a: q.word.tr })) + ` · ${q.word.lb}` : ""}</p></fieldset></li>); })}
          </ol></Card>}
          {step === 4 && say && <Card><H2>{t("sayIt")}</H2><p className="mb-2">{t("sayHint")}</p><ul><TextRow x={say} t={t} lang={lang} /></ul>
            <div className="mt-4"><Recorder t={t} consents={consents} asr={asr} target={say.lb} onRecorded={() => setSpoke(true)} /></div></Card>}
          {error && <p role="alert" className="text-brick-deep">{t("error")}</p>}
          <div className="flex justify-between gap-3">
            <Button kind="soft" disabled={step === 0} onClick={() => setStep(step - 1)}>{t("back")}</Button>
            {step < STEPS - 1 ? <Button disabled={step === 3 && Object.keys(picked).length < qs.length} onClick={() => setStep(step + 1)}>{t("next")}</Button> : <Button onClick={finish}>{t("finish")}</Button>}
          </div>
        </>
      )}
    </div>
  );
}

function Offline({ lesson, lang }: { lesson: Lesson; lang: Lang }) {
  const t = translator(lang);
  const [s, setS] = useState<"idle" | "busy" | "ok" | "error">("idle");
  const [able, setAble] = useState(false);
  useEffect(() => {
    if (!canDownload()) return;
    caches.open("moien-lessons-v1").then((c) => c.match(location.origin + location.pathname)).then((r) => { setAble(true); if (r) setS("ok"); });
  }, []);
  const save = async () => {
    setS("busy");
    try {
      const c = await caches.open("moien-lessons-v1"), st = await caches.open("moien-static-v1");
      const page = await fetch(location.pathname, { headers: { accept: "text/html" } });
      if (!page.ok) throw new Error();
      const html = await page.clone().text();
      const assets = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\\\s<>)]+/g)].map((m) => m[0].replaceAll("&amp;", "&")))];
      // Fonts are named only inside the style sheets.
      const loaded = performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.startsWith(`${location.origin}/_next/static/`));
      await st.addAll([...new Set([...assets.map((a) => new URL(a, location.origin).href), ...loaded])]);
      const clips = [...lesson.words, ...lesson.sentences].flatMap((x) => x.audio ? x.audio.types.map((y) => clipUrl(x.audio!.id, y)) : []);
      await c.addAll([...new Set(clips)]);
      await c.put(location.origin + location.pathname, page); // last, so a partial download never looks complete
      setS("ok");
    } catch { setS("error"); }
  };
  if (!able) return null;
  return <div className="flex items-center gap-3">
    {s !== "ok" && <Button kind="soft" onClick={save} disabled={s === "busy"}>{t(s === "busy" ? "downloading" : "download")}</Button>}
    <p role="status" className="font-semibold">{s === "ok" ? `✓ ${t("downloaded")}` : s === "error" ? t("dlError") : ""}</p></div>;
}
