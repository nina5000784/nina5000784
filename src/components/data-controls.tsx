"use client";
import { useState } from "react";
import { clearLocal } from "@/lib/client";
import { translator, type Lang } from "@/lib/i18n";
import { setConsent, type Consents } from "./recorder";
import { Button } from "./ui";

export function DataControls({ lang, initial, asr }: { lang: Lang; initial: Consents; asr: boolean }) {
  const t = translator(lang);
  const [c, setC] = useState(initial);
  const [ask, setAsk] = useState(false);
  const [msg, setMsg] = useState("");
  const toggle = async (k: keyof Consents) => {
    setMsg("");
    try { await setConsent(k, !c[k]); setC({ ...c, [k]: !c[k] }); } catch { setMsg(t("error")); }
  };
  const remove = async () => {
    const r = await fetch("/api/learner", { method: "DELETE" }).catch(() => null);
    if (!r?.ok) { setMsg(t("error")); return; }
    await clearLocal();
    // A full load, so nothing from the deleted profile stays in memory.
    window.location.assign(new URL("/", window.location.origin));
  };
  return (
    <div className="space-y-4">
      {(asr ? (["record", "luxasr"] as const) : (["record"] as const)).map((k) => (
        <label key={k} className="flex min-h-12 items-start gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-pine" checked={c[k]} onChange={() => toggle(k)} />
          <span><strong>{k === "record" ? t("micConsent") : "LuxASR"}</strong><br />{t(k === "record" ? "consentRec" : "consentAsr")}</span></label>
      ))}
      <a href="/api/learner" download className="inline-flex min-h-12 items-center rounded-2xl border-2 border-pine/25 px-5 font-semibold text-pine-deep">{t("export")}</a>
      {!ask ? <div><Button kind="danger" onClick={() => setAsk(true)}>{t("del")}</Button></div>
        : <div role="alertdialog" aria-label={t("del")} aria-describedby="del" className="space-y-3 rounded-2xl bg-brick/10 p-4"><p id="del">{t("delSure")}</p>
            <div className="flex flex-wrap gap-3"><Button kind="danger" onClick={remove}>{t("delYes")}</Button><Button kind="soft" autoFocus onClick={() => setAsk(false)}>{t("cancel")}</Button></div></div>}
      <p role="alert" className="text-brick-deep">{msg}</p>
    </div>
  );
}
