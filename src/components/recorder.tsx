"use client";
import { useEffect, useRef, useState } from "react";
import { compare, type Diff } from "@/lib/compare";
import type { T } from "@/lib/i18n";
import { Button, Note } from "./ui";

export type Consents = { record: boolean; luxasr: boolean };
export const setConsent = (kind: "record" | "luxasr", granted: boolean) =>
  fetch("/api/consent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, granted }) }).then((r) => { if (!r.ok) throw new Error("consent"); });

/** Records to memory only. The sound is dropped when the learner deletes it or leaves the page. */
export function Recorder({ t, consents, asr, target, onRecorded }: { t: T; consents: Consents; asr: boolean; target?: string; onRecorded?: () => void }) {
  const [ok, setOk] = useState(consents);
  const [state, setState] = useState<"idle" | "recording">("idle");
  const [error, setError] = useState("");
  const [clip, setClip] = useState<{ url: string; blob: Blob } | null>(null);
  const [heard, setHeard] = useState<Diff[] | "wait" | "fail" | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);
  const url = useRef<string | null>(null);

  const drop = () => { if (url.current) URL.revokeObjectURL(url.current); url.current = null; setClip(null); setHeard(null); };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (rec.current?.state === "recording") rec.current.stop();
      if (url.current) URL.revokeObjectURL(url.current);
    };
  }, []);

  const start = async () => {
    setError("");
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { setError(t("micError")); return; }
    if (!alive.current) { stream.getTracks().forEach((x) => x.stop()); return; }
    drop();
    const parts: Blob[] = [];
    const r = (rec.current = new MediaRecorder(stream));
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => {
      stream.getTracks().forEach((x) => x.stop());
      if (!alive.current) return;
      setState("idle");
      if (!parts.length) { setError(t("micError")); return; }
      const blob = new Blob(parts, { type: r.mimeType });
      url.current = URL.createObjectURL(blob);
      setClip({ url: url.current, blob });
      onRecorded?.();
    };
    r.start();
    setState("recording");
  };
  const allow = async (kind: keyof Consents) => {
    try { await setConsent(kind, true); setOk((o) => ({ ...o, [kind]: true })); } catch { setError(t("error")); }
  };
  const check = async () => {
    if (!clip || !target) return;
    setHeard("wait");
    try {
      const r = await fetch("/api/transcribe", { method: "POST", headers: { "content-type": clip.blob.type }, body: clip.blob });
      if (!r.ok) throw new Error();
      setHeard(compare(target, (await r.json()).text).diff);
    } catch { setHeard("fail"); }
  };

  if (!ok.record) return (
    <div className="space-y-3 rounded-2xl bg-cream p-4">
      <p>{t("consentRec")}</p>
      <Button onClick={() => allow("record")}>{t("agree")}</Button>
      <p role="alert" className="text-brick-deep">{error}</p>
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {state === "recording"
          ? <Button kind="danger" onClick={() => rec.current?.stop()}><span className="size-3 rounded-sm bg-white" aria-hidden />{t("stop")}</Button>
          : <Button onClick={start}><span className="size-3 rounded-full bg-[#ff9d85]" aria-hidden />{t("record")}</Button>}
        <span role="status" className="font-semibold text-brick-deep">{state === "recording" ? t("recording") : ""}</span>
      </div>
      <p role="alert" className="text-brick-deep empty:hidden">{error}</p>
      {clip && (
        <div className="space-y-2">
          <p className="text-sm font-semibold" id="mine">{t("mine")}</p>
          <audio controls src={clip.url} aria-labelledby="mine" className="w-full" data-testid="my-recording" />
          <button type="button" onClick={drop} className="min-h-11 text-sm font-semibold text-brick-deep underline">{t("deleteRec")}</button>
        </div>
      )}
      {target && !asr && <Note>{t("asrOff")}</Note>}
      {target && asr && clip && (ok.luxasr
        ? <Button kind="soft" onClick={check} disabled={heard === "wait"}>{t(heard === "wait" ? "asrWait" : "asrRun")}</Button>
        : <div className="space-y-3 rounded-2xl bg-cream p-4"><p>{t("consentAsr")}</p><Button onClick={() => allow("luxasr")}>{t("agree")}</Button></div>)}
      {heard === "fail" && <p role="alert" className="text-brick-deep">{t("asrFail")}</p>}
      {Array.isArray(heard) && (
        <div role="status" className="space-y-2">
          <p lang="lb" className="flex flex-wrap gap-2 text-lg">
            {heard.map((d, i) => d.state === "same" ? <span key={i}>{d.word}</span>
              : <span key={i} className={`rounded px-1.5 font-semibold ${d.state === "missing" ? "bg-brick/15 text-brick-deep line-through" : "bg-honey/40"}`}>
                  {d.word}<span className="sr-only"> ({t(d.state === "missing" ? "missing" : "extra")})</span></span>)}
          </p>
          <Note>{t("asrMeaning")}</Note>
        </div>
      )}
    </div>
  );
}
