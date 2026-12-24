"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LANGS, LANG_NAMES, translator, type Lang } from "@/lib/i18n";
import type { Level } from "@/lib/plan";
import { Button, Note } from "./ui";

type Init = { lang: Lang; level: Level; examDate: string | null; minutes: number };
export function ProfileForm({ init, isNew }: { init: Init; isNew: boolean }) {
  const [f, setF] = useState(init);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const t = translator(f.lang);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/learner", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
      if (!r.ok) setMsg(t((await r.json()).error === "past_date" ? "pastDate" : "error"));
      else { if (!isNew) setMsg(t("saved")); router.refresh(); }
    } catch { setMsg(t("error")); }
    setBusy(false);
  };
  const radio = "flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 border-sand bg-white px-4 has-checked:border-pine has-checked:bg-pine/8 has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-brick";
  return (
    <form onSubmit={submit} className="space-y-6" lang={f.lang}>
      <fieldset>
        <legend className="mb-2 font-bold">{t("yourLang")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {LANGS.map((l) => <label key={l} lang={l} className={radio}><input type="radio" name="lang" className="size-5 accent-pine" checked={f.lang === l} onChange={() => setF({ ...f, lang: l })} />{LANG_NAMES[l]}</label>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-bold">{t("yourLevel")}</legend>
        <div className="grid gap-2">
          {(["A0", "A1", "A2", "B1"] as const).map((l) => <label key={l} className={radio}><input type="radio" name="level" className="size-5 accent-pine" checked={f.level === l} onChange={() => setF({ ...f, level: l })} />{t(l)}</label>)}
        </div>
      </fieldset>
      <label className="block font-bold">{t("examDate")}
        <input type="date" value={f.examDate ?? ""} onChange={(e) => setF({ ...f, examDate: e.target.value || null })} className="mt-2 block min-h-12 w-full rounded-2xl border-2 border-field bg-white px-4 font-normal" />
      </label>
      <label className="block font-bold">{t("minutes")}
        <select value={f.minutes} onChange={(e) => setF({ ...f, minutes: Number(e.target.value) })} className="mt-2 block min-h-12 w-full rounded-2xl border-2 border-field bg-white px-4 font-normal">
          {[10, 15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{t("min", { n: m })}</option>)}
        </select>
      </label>
      <Button type="submit" disabled={busy} className="w-full">{t(isNew ? "createPlan" : "save")}</Button>
      <p role="status" className="font-semibold text-brick-deep">{msg}</p>
      {isNew && <Note>{t("anon")}</Note>}
    </form>
  );
}
