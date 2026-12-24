// Checks the server-free test version. usage: npm run build && npm run build:preview && npm run test:preview
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { chromium } from "playwright-core";

const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const TYPES = { json: "application/json", html: "text/html", js: "text/javascript", css: "text/css", mp3: "audio/mpeg" };
const srv = createServer((q, r) => {
  const f = q.url === "/" ? "/index.html" : q.url;
  try { const b = readFileSync("dist-preview" + f); r.writeHead(200, { "content-type": TYPES[f.split(".").pop()] }).end(b); } catch { r.writeHead(404).end(); }
});
await new Promise((ok) => srv.listen(0, ok));
const U = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });
const errors = [];
const open = async () => {
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => r.status() >= 400 && errors.push(r.url()));
  return p;
};
const fits = async (p, n) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} is too wide`);
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const p = await open();
const shot = (n) => SHOTS && p.screenshot({ path: `${SHOTS}/p-${n}.png` });
try {
  await p.goto(U);
  await fits(p, "welcome");
  await p.getByLabel("English").check(); await p.getByLabel(/A1: a few/).check();
  await p.locator('button[type="submit"]').click();
  await p.getByTestId("streak").waitFor();
  assert.equal(await p.locator("nav").evaluate((n) => getComputedStyle(n).position), "fixed", "styles are not loaded");
  await fits(p, "home"); await shot("home");
  const ids = JSON.parse(readFileSync("content/lessons.json", "utf8")).lessons.map((l) => l.id);
  assert.equal(await p.locator('a[href^="#lesson-"]').evaluateAll((a) => new Set(a.map((x) => x.hash)).size), ids.length);
  const bad = await p.evaluate(async (fs) => {
    const c = new OfflineAudioContext(1, 1, 44100), bad = [];
    await Promise.all(fs.map(async (f) => { try { if ((await c.decodeAudioData(await (await fetch("a/" + f)).arrayBuffer())).duration < 0.3) bad.push(f); } catch { bad.push(f); } }));
    return bad;
  }, readdirSync("dist-preview/a"));
  assert.deepEqual(bad, []);
  // Each numbered file is the recording it claims to be (same length as the original).
  const lod = JSON.parse(readFileSync("content/lod.json", "utf8"));
  const len = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]));
  for (const [i, x] of lod.entries()) { const d = len(`dist-preview/a/${i + 1}.mp3`) - len(`content/audio/${x.audio}.ogg`); assert.ok(Math.abs(d) < 0.15, `${x.lb}: ${d}`); }
  console.log("ok    home and all recordings");
  for (const id of ids) {
    await p.goto(`${U}#lesson-${id}`);
    await p.getByText("Step 1 of 5").waitFor();
    if (id === "a2-2") {
      await p.evaluate(() => { const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.last = this; return o.call(this); }; });
      await click(p, "Listen: Apdikt");
      await p.waitForFunction(() => window.last?.currentTime > 0.1);
      await shot("lesson");
    }
    await fits(p, id);
    for (let i = 0; i < 4; i++) {
      if (i === 3) for (const f of await p.locator("fieldset").all()) await f.locator("div.grid button").first().click();
      await click(p, "Continue"); await fits(p, id);
    }
    if (id === "a1-1") {
      await click(p, "I agree"); await click(p, "Record my voice");
      await p.waitForTimeout(500); await click(p, "Stop");
      await p.getByTestId("my-recording").waitFor();
    }
    await click(p, "Finish lesson");
    await p.getByText("Lesson finished").waitFor();
  }
  console.log("ok    ten lessons");
  await p.setViewportSize({ width: 320, height: 640 });
  for (const lang of ["Français", "Português", "Deutsch", "English"]) {
    await p.goto(`${U}#more`); await p.getByLabel(lang).check(); await p.locator('button[type="submit"]').click();
    for (const id of ids) {
      await p.goto(`${U}#lesson-${id}`); await p.locator(`h1`).waitFor(); await fits(p, `${lang} ${id} 1`);
      for (let i = 2; i < 6; i++) {
        if (i === 5) for (const f of await p.locator("fieldset").all()) await f.locator("div.grid button").first().click();
        await p.locator("main button").last().click(); await fits(p, `${lang} ${id} ${i}`);
        if (lang === "Deutsch" && id === "a2-4" && i === 3) await shot("de-320");
      }
    }
  }
  await p.setViewportSize({ width: 360, height: 740 });
  console.log("ok    every step fits at 320 px in four languages");
  await p.goto(`${U}#cards`);
  await p.getByTestId("due").waitFor();
  assert.match(await p.getByTestId("due").innerText(), /30 to review/);
  await click(p, "Show answer"); await click(p, "Good");
  await p.getByText("29 to review").waitFor();
  await p.goto(`${U}#speaking`); await p.getByRole("timer").waitFor(); await fits(p, "speaking");
  await p.goto(`${U}#exam`); await click(p, "Start"); await p.getByRole("timer").waitFor(); await fits(p, "exam");
  // Conversation: Claude is replaced by fixed answers here.
  await p.goto(`${U}#chat`); await p.getByText("compared with LOD").waitFor(); await click(p, "In the shop");
  await p.getByText("Claude is not available here").waitFor();
  await p.evaluate(() => {
    window.asked = [];
    const turn = (lb, correction) => ({ lb, translation: "T", correction, hints: [{ lb: "Jo, e Kaffi", translation: "Yes" }] });
    window.claude = { use: async () => ({ json: async (m) => {
      window.asked.push(m);
      if (window.asked.length === 2) throw { code: "rate_limited" };
      return m.length === 1 ? turn("Moien! Wat ass de Präis?", null) : turn("Merci! Xyzwort", { better: "Ech kafen <b>Brout</b>.", why: "Why" });
    } }) };
  });
  await click(p, "Try again");
  await p.getByRole("button", { name: "Listen: Präis" }).waitFor();
  await p.getByText("Help me answer").click(); await p.getByRole("button", { name: /^Jo/ }).click();
  await click(p, "Send"); await p.getByText("Limit reached").waitFor(); await click(p, "Try again");
  await p.getByText("Ech kafen <b>Brout</b>.").waitFor(); await fits(p, "chat"); await shot("chat");
  await p.getByText("Not found in LOD").waitFor(); assert.match(await p.locator("main").innerText(), /mistake\): Xyzwort\n/);
  assert.match(await p.evaluate(() => window.asked.at(-1)[0].content), /LOD dictionary entries[^]*\n- Kaffi \(/);
  const roles = await p.evaluate(() => window.asked.at(-1).map((m) => m.role).join());
  assert.equal(roles, "user,assistant,user");
  const q = await open();
  await q.goto(U);
  assert.match(await q.getByTestId("streak").innerText(), /^1-day/, "progress is kept");
  await q.goto(`${U}#more`); await fits(q, "more");
  await click(q, "Delete my profile"); await click(q, "Delete permanently");
  await q.getByText("Votre langue").first().waitFor();
  assert.deepEqual(errors, []);
  console.log("ok    cards, speaking, exam, conversation, saved progress, deletion\nall passed");
} catch (e) {
  console.log("FAIL ", e.message, errors); if (SHOTS) await p.screenshot({ path: `${SHOTS}/p-fail.png` });
  process.exitCode = 1;
} finally { await b.close(); srv.close(); }
