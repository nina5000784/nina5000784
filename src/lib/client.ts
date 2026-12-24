"use client";
/** Calendar day in Luxembourg, used for streaks. */
export const luxDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Luxembourg", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

const BOX = "moien-outbox";
type Item = { url: string; body: unknown };
const read = (): Item[] => { try { return JSON.parse(localStorage.getItem(BOX) ?? "[]"); } catch { return []; } };
const write = (x: Item[]) => localStorage.setItem(BOX, JSON.stringify(x));
const send = (i: Item) => fetch(i.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(i.body) });

/** Saves progress. Without a connection it is kept on the device and sent later. Returns false if the server refused it. */
export async function saveProgress(url: string, body: unknown): Promise<boolean> {
  try { return (await send({ url, body })).ok; } catch { write([...read(), { url, body }]); return true; }
}
let flushing = false;
export async function flush() {
  if (flushing) return;
  flushing = true;
  try {
    for (let q = read(); q.length; q = read()) {
      const r = await send(q[0]);
      if (r.status >= 500) break;
      write(read().slice(1));
    }
  } catch { /* still offline */ } finally { flushing = false; }
}
const json = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
export async function setConsent(kind: "record" | "luxasr", granted: boolean) {
  if (!(await json("/api/consent", { kind, granted })).ok) throw new Error("consent");
}
export type ProfileInput = { lang: string; level: string; examDate: string | null; minutes: number };
export async function saveProfile(p: ProfileInput): Promise<"ok" | "past_date" | "error"> {
  try {
    const r = await json("/api/learner", p);
    return r.ok ? "ok" : (await r.json()).error === "past_date" ? "past_date" : "error";
  } catch { return "error"; }
}
export const deleteProfile = async () => (await fetch("/api/learner", { method: "DELETE" }).catch(() => null))?.ok ?? false;
/** Lessons can be kept offline only where a service worker is allowed. */
export const canDownload = () => "caches" in window && "serviceWorker" in navigator;
export const clearLocal = async () => {
  localStorage.removeItem(BOX);
  if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k);
};
