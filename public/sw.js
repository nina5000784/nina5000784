// Pages come from the network first; a downloaded lesson is used when there is no connection.
const LESSONS = "moien-lessons-v1", STATIC = "moien-static-v1";
self.addEventListener("install", (e) => e.waitUntil(caches.open(STATIC).then((c) => c.add("/offline")).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (![LESSONS, STATIC].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/_next/static/")) {
    e.respondWith((async () => {
      const hit = await caches.match(u.href);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(STATIC).then((c) => c.put(u.href, copy))); }
      return r;
    })());
  } else if (u.pathname.startsWith("/api/audio/")) {
    e.respondWith((async () => {
      const hit = await caches.match(u.href);
      return hit ? ranged(e.request, hit) : fetch(e.request);
    })());
  } else if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(u.origin + u.pathname)) ?? (await caches.match("/offline"))));
  }
});
// Players ask for byte ranges; answer them from the stored full file.
async function ranged(req, res) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (!m) return res;
  const b = await res.arrayBuffer(), start = Number(m[1]), end = m[2] ? Math.min(Number(m[2]), b.byteLength - 1) : b.byteLength - 1;
  if (start >= b.byteLength) return new Response(null, { status: 416 });
  return new Response(b.slice(start, end + 1), { status: 206, headers: { "content-type": res.headers.get("content-type"), "content-range": `bytes ${start}-${end}/${b.byteLength}`, "content-length": String(end - start + 1), "accept-ranges": "bytes" } });
}
