// End-to-end checks against a production build and a separate test database.
// usage: npm run build && npm run test:e2e
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import pg from "pg";
import { chromium } from "playwright-core";

const PORT = 3210, URL_ = `http://localhost:${PORT}`;
const DB = process.env.TEST_DATABASE_URL ?? "postgres://moien:moien@localhost:5432/moien_test";
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const env = { ...process.env, DATABASE_URL: DB, ADMIN_PASSWORD: "test-password-123", LUXASR_PERMISSION_CONFIRMED: "false", PORT: String(PORT) };
const run = (cmd, args) => new Promise((ok, no) => spawn(cmd, args, { env, stdio: "inherit" }).on("exit", (c) => (c ? no(new Error(`${cmd} ${c}`)) : ok())));
await run("npx", ["tsx", "scripts/seed.ts"]);
const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: ["ignore", "ignore", "inherit"] });
const db = new pg.Client({ connectionString: DB });
await db.connect();
let failed = 0;
const launch = (args = []) => chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--autoplay-policy=no-user-gesture-required", ...args] });
const mic = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];

async function session(name, fn, { args = [], lang = "English", level = /A1: a few/ } = {}) {
  const b = await launch(args);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/ERR_INTERNET_DISCONNECTED|Failed to load resource|Failed to fetch RSC/.test(m.text()) && errors.push(m.text()));
  const shot = (n) => SHOTS && p.screenshot({ path: `${SHOTS}/${n}.png` });
  try {
    if (lang) {
      await p.goto(URL_);
      if (name === "onboarding") await shot("01-onboarding");
      await p.getByLabel(lang).check();
      await p.getByLabel(level).check();
      const d = new Date(Date.now() + 100 * 86_400_000).toISOString().slice(0, 10);
      await p.locator('input[type="date"]').fill(d);
      await p.locator('button[type="submit"]').click();
      await p.getByTestId("streak").waitFor();
    }
    await fn(p, ctx, shot);
    assert.deepEqual(errors, [], "browser errors");
    console.log("ok   ", name);
  } catch (e) {
    failed++;
    console.log("FAIL ", name, "\n", e.message);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/fail-${name.replace(/\W+/g, "-")}.png`, fullPage: true });
  } finally { await b.close(); }
}
const next = (p) => p.getByRole("button", { name: "Continue", exact: true }).click();
async function toStep(p, id, n) { await p.goto(`${URL_}/lesson/${id}`); for (let i = 0; i < n; i++) { if (i === 3) await quiz(p); await next(p); } }
async function quiz(p) {
  const sets = p.locator("fieldset");
  for (let i = 0; i < (await sets.count()); i++) await sets.nth(i).locator("div.grid button").first().click();
}
/** Records every sound the page plays: its address, speed, and that time really advances. */
const spy = (p) => p.addInitScript(() => {
  window.played = [];
  const o = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { window.played.push(this); return o.call(this); };
});

try {
  for (let i = 0; ; i++) { try { await fetch(URL_); break; } catch { if (i > 60) throw new Error("server did not start"); await new Promise((r) => setTimeout(r, 250)); } }
  await Promise.all([
    session("onboarding", async (p, _c, shot) => {
      assert.match(await p.getByTestId("plan").innerText(), /(99|100|101) days until the exam/);
      assert.equal(await p.locator("html").getAttribute("lang"), "en");
      const bar = await p.locator("nav").evaluate((n) => getComputedStyle(n).position);
      assert.equal(bar, "fixed", "styles are not loaded");
      await shot("02-home");
      const m = await (await p.request.get(`${URL_}/manifest.webmanifest`)).json();
      assert.equal(m.display, "standalone");
    }),
    session("lesson audio", async (p, _c, shot) => {
      await spy(p);
      await p.goto(`${URL_}/lesson/a1-3`);
      await shot("03-lesson-words");
      await p.getByRole("button", { name: "Listen: Kaffi" }).click();
      await p.waitForFunction(() => window.played[0]?.currentTime > 0.1);
      const a = await p.evaluate(() => ({ d: window.played[0].duration, r: window.played[0].playbackRate, e: window.played[0].error }));
      assert.ok(a.d > 0.2 && a.r === 1 && !a.e, JSON.stringify(a));
      await p.getByRole("button", { name: "Slow: Kaffi" }).click();
      await p.waitForFunction(() => window.played.at(-1).playbackRate === 0.65 && !window.played.at(-1).paused);
      // Every recording in the database decodes in the browser.
      const { rows } = await db.query("select a.id from audio a join audio_file f on f.audio_id=a.id and f.mime='audio/ogg' join published_text t on t.audio_id=a.id");
      const bad = await p.evaluate(async (ids) => {
        const c = new OfflineAudioContext(1, 1, 44100), bad = [];
        await Promise.all(ids.map(async (id) => { try { const d = await c.decodeAudioData(await (await fetch(`/api/audio/${id}?t=audio/ogg`)).arrayBuffer()); if (d.duration < 0.3) bad.push(id); } catch { bad.push(id); } }));
        return bad;
      }, rows.map((r) => r.id));
      assert.ok(rows.length >= 72); assert.deepEqual(bad, []);
      const part = await p.request.get(`${URL_}/api/audio/${rows[0].id}?t=audio/ogg`, { headers: { range: "bytes=0-1" } });
      assert.equal(part.status(), 206); assert.equal((await part.body()).length, 2);
    }),
    session("lesson, recording, cards", async (p, _c, shot) => {
      await toStep(p, "a1-1", 2);
      await shot("04-lesson-grammar");
      await next(p); await quiz(p); await shot("05-lesson-quiz"); await next(p);
      assert.equal(await p.getByRole("button", { name: "Record my voice" }).count(), 0, "no recording before consent");
      await p.getByRole("button", { name: "I agree" }).click();
      const posts = []; p.on("request", (r) => r.method() === "POST" && posts.push(r.url()));
      await p.getByRole("button", { name: "Record my voice" }).click();
      await p.getByText("Recording", { exact: true }).waitFor();
      await p.waitForTimeout(700);
      await p.getByRole("button", { name: "Stop" }).click();
      const mine = p.getByTestId("my-recording");
      await mine.waitFor();
      assert.ok((await mine.getAttribute("src")).startsWith("blob:"));
      assert.deepEqual(posts, [], "the recording must stay on the device");
      await p.getByText("Automatic transcript not switched on").waitFor();
      await shot("06-lesson-speaking");
      await p.getByRole("button", { name: "Delete recording" }).click();
      assert.equal(await mine.count(), 0);
      await p.getByRole("button", { name: "Finish lesson" }).click();
      await p.getByText("Lesson finished").waitFor();
      await p.goto(`${URL_}/cards`);
      assert.match(await p.getByTestId("due").innerText(), /8 to review/);
      await p.getByRole("button", { name: "Show answer" }).click();
      await shot("07-cards");
      await p.getByRole("button", { name: "Good", exact: true }).click();
      await p.getByText("7 to review").waitFor();
      await p.reload();
      await p.getByText("7 to review").waitFor();
      await p.goto(URL_);
      assert.match(await p.getByTestId("streak").innerText(), /^1-day/);
    }, { args: mic }),
    session("speaking timer", async (p, _c, shot) => {
      await p.clock.install();
      await p.goto(`${URL_}/speaking`);
      const timer = p.getByRole("timer");
      assert.equal(await timer.innerText(), "5:00");
      await p.getByRole("button", { name: "Start", exact: true }).click();
      await p.clock.runFor(60_000);
      assert.match(await timer.innerText(), /^(4:00|3:59)$/);
      await p.getByRole("button", { name: "Pause" }).click();
      const held = await timer.innerText();
      await p.clock.runFor(30_000);
      assert.equal(await timer.innerText(), held);
      await p.getByRole("button", { name: "Resume" }).click();
      await p.clock.runFor(245_000);
      await p.getByText("Time is up").waitFor();
      await next(p);
      await p.getByRole("img", { name: /red umbrella/ }).waitFor();
      await shot("08-picture");
    }),
    session("mock exam", async (p, _c, shot) => {
      await p.clock.install();
      await p.goto(`${URL_}/exam`);
      await p.getByText("not verified on the official site").waitFor();
      await shot("09-exam");
      await p.getByRole("button", { name: "Start", exact: true }).click();
      await p.getByRole("timer").waitFor();
      await next(p); await next(p);
      for (const x of await p.getByRole("radio", { name: "Partly" }).all()) await x.check({ force: true });
      await next(p);
      const { rows } = await db.query("select body from exercise where kind='listening' order by position");
      for (const [i, r] of rows.entries()) if (i < 3) await p.getByRole("radio", { name: r.body.o.en[r.body.answer], exact: true }).check();
      await shot("10-mock-listening");
      await p.clock.runFor(361_000); // the timer submits by itself
      assert.match(await p.getByTestId("verdict").innerText(), /Above the pass threshold/);
      await p.getByText("3 out of 6").waitFor();
      await p.getByText("This is not an official result").waitFor();
      await shot("11-mock-result");
    }),
    session("offline lesson", async (p, ctx) => {
      await spy(p);
      await p.goto(URL_);
      await p.evaluate(() => navigator.serviceWorker.ready);
      await p.goto(`${URL_}/lesson/a1-4`);
      await p.waitForFunction(() => navigator.serviceWorker.controller);
      await p.getByRole("button", { name: "Keep offline" }).click();
      await p.getByText("Available offline").waitFor();
      await ctx.setOffline(true);
      await p.goto(`${URL_}/lesson/a1-4`);
      await p.getByRole("button", { name: "Listen: Zuch" }).click();
      await p.waitForFunction(() => window.played[0]?.currentTime > 0.1);
      await next(p); await next(p); await next(p); await quiz(p); await next(p);
      await p.getByRole("button", { name: "Finish lesson" }).click();
      await p.getByText("Lesson finished").waitFor();
      await p.goto(`${URL_}/exam`);
      await p.getByRole("heading", { name: "Offline" }).waitFor();
      await ctx.setOffline(false);
      await p.goto(`${URL_}/`);
      await p.waitForFunction(() => localStorage.getItem("moien-outbox") === "[]");
      await p.goto(`${URL_}/cards`);
      await p.getByText("8 to review").waitFor();
    }),
    session("four languages, phone width", async (p) => {
      for (const [name, lang] of [["Français", "fr"], ["Português", "pt"], ["Deutsch", "de"], ["English", "en"]]) {
        await p.goto(`${URL_}/more`);
        await p.getByLabel(name).check();
        await p.locator('button[type="submit"]').click();
        await p.waitForFunction((l) => document.documentElement.lang === l, lang);
        for (const path of ["/", "/lesson/a1-2", "/speaking", "/exam", "/more"]) {
          await p.setViewportSize({ width: 320, height: 700 });
          await p.goto(URL_ + path);
          const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          assert.ok(over <= 0, `${lang} ${path} overflows by ${over}px`);
        }
      }
    }),
    session("export and deletion", async (p) => {
      const id = (await p.context().cookies()).find((c) => c.name === "moien");
      assert.ok(id.httpOnly);
      const d = await (await p.request.get(`${URL_}/api/learner`)).json();
      assert.equal(d.profile.ui_lang, "en");
      await p.goto(`${URL_}/more`);
      await p.getByRole("button", { name: "Delete my profile" }).click();
      await p.getByRole("button", { name: "Delete permanently" }).click();
      await p.getByLabel("Votre langue").or(p.getByText("Votre langue")).first().waitFor();
      assert.equal((await p.request.get(`${URL_}/api/learner`)).status(), 401);
      const { createHash } = await import("node:crypto");
      const r = await db.query("select 1 from learner where token_hash=$1", [createHash("sha256").update(id.value).digest("hex")]);
      assert.equal(r.rowCount, 0);
    }),
    session("teacher review", async (p, _c, shot) => {
      const post = (path, method, data, headers) => p.request.fetch(URL_ + path, { method, data, headers });
      assert.equal((await post("/api/admin/text", "POST", {})).status(), 401);
      assert.equal((await post("/api/consent", "POST", { kind: "record", granted: true }, { origin: "https://evil.example" })).status(), 403);
      assert.equal((await p.request.fetch(`${URL_}/api/transcribe`, { method: "POST", data: Buffer.from("x"), headers: { "content-type": "audio/webm" } })).status(), 503);
      await p.goto(`${URL_}/admin`);
      await p.getByLabel("Password").fill("wrong"); await p.getByRole("button", { name: "Sign in" }).click();
      await p.getByText("Wrong password.").waitFor();
      await p.getByLabel("Password").fill("test-password-123"); await p.getByRole("button", { name: "Sign in" }).click();
      const text = `TEST ${Date.now()}`;
      const add = p.locator("form").filter({ has: p.getByRole("button", { name: "Add" }) });
      await add.getByLabel("Luxembourgish").fill(text);
      await add.getByLabel("Lesson").selectOption("a1-5");
      await add.getByRole("button", { name: "Add" }).click();
      const item = p.getByRole("region", { name: text });
      await item.waitFor();
      const shown = async () => (await (await p.request.get(`${URL_}/lesson/a1-5`)).text()).includes(text);
      assert.equal(await shown(), false, "unreviewed text must stay hidden");
      await item.getByRole("button", { name: "Approve" }).click();
      await item.getByText("Enter your name first.").waitFor();
      await item.getByText("Upload a recording").click();
      await item.getByLabel("Audio file").setInputFiles({ name: "x.ogg", mimeType: "audio/ogg", buffer: Buffer.from("<html>not audio</html>") });
      await item.getByLabel("Speaker or tool").fill("Test voice"); await item.getByRole("checkbox").check();
      await item.getByRole("button", { name: "Upload", exact: true }).click();
      await item.getByText("not a supported audio file").waitFor();
      await item.getByLabel("Audio file").setInputFiles("content/audio/merci2.ogg");
      await item.getByLabel("Voice").first().selectOption("synthetic");
      await item.getByRole("button", { name: "Upload", exact: true }).click();
      await item.getByText("Synthetic voice", { exact: true }).waitFor();
      await shot("12-teacher");
      await p.getByLabel(/Your name/).fill("Test teacher");
      await item.getByRole("button", { name: "Approve" }).click();
      await item.waitFor({ state: "detached" });
      assert.equal(await shown(), true);
      await db.query("delete from lb_text where lb=$1", [text]);
    }),
  ]);
} finally {
  await db.end();
  server.kill();
}
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
