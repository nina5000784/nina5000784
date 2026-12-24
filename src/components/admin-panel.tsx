"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Audio } from "@/lib/content";
import { LANGS, translator, type Lang } from "@/lib/i18n";
import { AudioButton } from "./audio";
import { Button, Card, H2, Note } from "./ui";

export type Row = { id: string; kind: string; lb: string; translations: Partial<Record<Lang, string>>; translation_origin: string; status: string; source: string | null; source_url: string | null; reviewed_by: string | null; audio: Audio | null };
const field = "mt-1 block min-h-11 w-full rounded-xl border-2 border-field bg-white px-3 font-normal";
const json = (url: string, method: string, b?: unknown) => fetch(url, { method, headers: { "content-type": "application/json" }, body: b === undefined ? undefined : JSON.stringify(b) });
const ERR: Record<string, string> = { reviewer: "Enter your name first.", password: "Wrong password.", wait: "Too many attempts. Wait 10 minutes.", voice: "Confirm that the voice is Luxembourgish.", type: "This is not a supported audio file.", size: "The file is larger than 10 MB.", teacher: "Your session has ended. Reload and sign in." };
const reason = async (r: Response) => ERR[(await r.json().catch(() => ({}))).error] ?? "Could not save. Try again.";

export function AdminLogin() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return <Card><form className="space-y-4" onSubmit={async (e) => {
    e.preventDefault();
    const r = await json("/api/admin/login", "POST", { password: new FormData(e.currentTarget).get("password") });
    if (r.ok) router.refresh(); else setMsg(await reason(r));
  }}><label className="block font-bold">Password<input name="password" type="password" autoComplete="current-password" required className={field} /></label>
    <Button type="submit">Sign in</Button><p role="alert" className="text-brick-deep">{msg}</p></form></Card>;
}

export function AdminPanel({ rows, lessons }: { rows: Row[]; lessons: { id: string; title: string }[] }) {
  const router = useRouter();
  const [reviewer, setReviewer] = useState("");
  const [filter, setFilter] = useState<"todo" | "translations" | "all">("todo");
  const [msg, setMsg] = useState("");
  const shown = rows.filter((r) => filter === "all" || (filter === "todo" ? r.status === "needs_review" : r.translation_origin === "app"));
  return <>
    <Card className="space-y-4">
      <p>Learners see only text marked “from source” or “approved”. Approving also confirms the translations. Changing the Luxembourgish wording removes its recording and sends it back to review.</p>
      <label className="block font-bold">Your name (stored with each approval)<input className={field} value={reviewer} onChange={(e) => setReviewer(e.target.value)} /></label>
      <label className="block font-bold">Show<select className={field} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
        <option value="todo">Needs review ({rows.filter((r) => r.status === "needs_review").length})</option>
        <option value="translations">Translations not reviewed ({rows.filter((r) => r.translation_origin === "app").length})</option>
        <option value="all">All ({rows.length})</option></select></label>
      <Button kind="soft" onClick={async () => { await json("/api/admin/login", "DELETE"); router.refresh(); }}>Sign out</Button>
    </Card>
    <Card><H2>Add text</H2><form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); const el = e.currentTarget, f = new FormData(el), g = (k: string) => String(f.get(k) ?? "");
      const r = await json("/api/admin/text", "POST", { kind: g("kind"), lb: g("lb"), lessonId: g("lesson") || null, translations: Object.fromEntries(LANGS.map((l) => [l, g(l)])) });
      setMsg(r.ok ? "Added as “needs review”." : await reason(r)); if (r.ok) { el.reset(); router.refresh(); }
    }}>
      <label className="block font-bold">Type<select name="kind" className={field}><option value="sentence">Sentence</option><option value="word">Word</option></select></label>
      <label className="block font-bold">Luxembourgish<input name="lb" lang="lb" required className={field} /></label>
      {LANGS.map((l) => <label key={l} className="block font-bold">{l.toUpperCase()}<input name={l} lang={l} className={field} /></label>)}
      <label className="block font-bold">Lesson<select name="lesson" className={field}><option value="">None</option>{lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></label>
      <Button type="submit">Add</Button><p role="status">{msg}</p></form></Card>
    {!shown.length && <Card><p>Nothing here.</p></Card>}
    {shown.map((r) => <Item key={`${r.id}-${r.status}-${r.audio?.id}`} r={r} reviewer={reviewer} />)}
  </>;
}

function Item({ r, reviewer }: { r: Row; reviewer: string }) {
  const router = useRouter();
  const [lb, setLb] = useState(r.lb);
  const [tr, setTr] = useState(r.translations);
  const [msg, setMsg] = useState("");
  const act = async (action: "save" | "approve" | "withdraw") => {
    const x = await json("/api/admin/text", "PATCH", { id: r.id, lb, action, reviewer, translations: Object.fromEntries(LANGS.map((l) => [l, tr[l] ?? ""])) });
    setMsg(x.ok ? "Saved." : await reason(x)); if (x.ok) router.refresh();
  };
  return <section aria-label={r.lb}><Card className="space-y-3">
    <Note>{r.status.replaceAll("_", " ")}{r.reviewed_by && ` by ${r.reviewed_by}`} · {r.source_url ? <a className="underline" href={r.source_url}>{r.source}</a> : r.source} · translations: {r.translation_origin === "app" ? "not reviewed" : r.translation_origin}</Note>
    <label className="block font-bold">Luxembourgish<input lang="lb" className={field} value={lb} onChange={(e) => setLb(e.target.value)} /></label>
    {LANGS.map((l) => <label key={l} className="block font-bold">{l.toUpperCase()}<input lang={l} className={field} value={tr[l] ?? ""} onChange={(e) => setTr({ ...tr, [l]: e.target.value })} /></label>)}
    <AudioButton clip={r.audio} label={r.lb} t={translator("en")} />
    <div className="flex flex-wrap gap-2"><Button onClick={() => act("approve")}>Approve</Button><Button kind="soft" onClick={() => act("save")}>Save</Button><Button kind="soft" onClick={() => act("withdraw")}>Withdraw</Button></div>
    <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">Upload a recording</summary><form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); const f = new FormData(e.currentTarget); f.set("textId", r.id);
      const x = await fetch("/api/admin/audio", { method: "POST", body: f }); setMsg(x.ok ? "Recording saved." : await reason(x)); if (x.ok) router.refresh();
    }}>
      <label className="block font-bold">Audio file<input type="file" name="file" accept="audio/*" required className={`${field} py-2`} /></label>
      <label className="block font-bold">Voice<select name="kind" className={field}><option value="native">Native speaker</option><option value="synthetic">Synthetic Luxembourgish voice</option></select></label>
      <label className="block font-bold">Speaker or tool<input name="speaker" required className={field} /></label>
      <label className="flex items-center gap-3"><input type="checkbox" name="luxembourgish" value="yes" required className="size-5" />This voice is Luxembourgish, and I have the right to use the recording</label>
      <Button type="submit" kind="soft">Upload</Button></form></details>
    <p role="status" className="font-semibold">{msg}</p></Card></section>;
}
