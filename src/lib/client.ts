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
export const clearLocal = async () => {
  localStorage.removeItem(BOX);
  if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k);
};
