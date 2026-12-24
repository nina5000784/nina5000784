// Builds the server-free test version into dist-preview/. Run after `npm run build` (it reuses the compiled styles).
import { execFile } from "node:child_process";
import { copyFileSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { build } from "esbuild";

const out = "dist-preview";
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/a`, { recursive: true });
const alias = { "@/lib/client": "preview/client.ts", "@/lib/clip": "preview/clip.ts", "next/link": "preview/shims.tsx", "next/navigation": "preview/shims.tsx" };
await build({
  entryPoints: ["preview/main.tsx"], outfile: `${out}/app.js`, bundle: true, format: "iife", target: "es2022", jsx: "automatic", charset: "utf8",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "stand-ins", setup(b) { b.onResolve({ filter: /^(@\/lib\/(client|clip)|next\/(link|navigation))$/ }, (a) => ({ path: resolve(alias[a.path]) })); } }],
});
const css = globSync(".next/static/**/*.css").map((f) => readFileSync(f, "utf8")).join("\n").replace(/@font-face\s*\{[^}]*\}/g, "");
if (!css.includes("bg-pine")) throw new Error("run npm run build first");
writeFileSync(`${out}/app.css`, css + '\n:root{--font-body:"Atkinson Hyperlegible Next";color-scheme:light}\n');
writeFileSync(`${out}/index.html`, `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Moien Lëtzebuerg</title>
<meta name="claude:search" content="Test version of a phone app for learning Luxembourgish and practising for the Sproochentest. Ten lessons with native recordings, flashcards, a speaking exercise with a timer and a short mock exam, in French, English, Portuguese and German. Warm cream page with green and red buttons and a bottom menu, like a language-learning app.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;700&display=swap">
<link rel="stylesheet" href="app.css"></head>
<body><div id="app"></div><script src="app.js"></script></body></html>
`);
copyFileSync("content/dictionary.json", `${out}/dictionary.json`);
const run = promisify(execFile);
const clips = JSON.parse(readFileSync("content/lod.json", "utf8")).map((x, i) => [x.audio, i + 1]);
for (let i = 0; i < clips.length; i += 8)
  await Promise.all(clips.slice(i, i + 8).map(([a, n]) => run("ffmpeg", ["-v", "error", "-y", "-i", `content/audio/${a}.ogg`, "-ac", "1", "-b:a", "64k", `${out}/a/${n}.mp3`])));
console.log("built", out);
