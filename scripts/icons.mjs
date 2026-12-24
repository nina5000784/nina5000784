// Draws the app icon: a speech bubble with a sound wave.
import { chromium } from "playwright-core";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%"><path fill="#0b4a47" d="M0 0h512v512H0z"/><path fill="#fbf5ea" d="M146 130h220a48 48 0 0 1 48 48v124a48 48 0 0 1-48 48H262l-70 62v-62h-46a48 48 0 0 1-48-48V178a48 48 0 0 1 48-48Z"/><path stroke="#c0432b" stroke-width="26" stroke-linecap="round" d="M160 222v36M208 190v100M256 210v60M304 176v128M352 222v36"/></svg>`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium" });
for (const [f, s] of [["public/icon-192.png", 192], ["public/icon-512.png", 512], ["src/app/icon.png", 64], ["src/app/apple-icon.png", 180]]) {
  const p = await b.newPage({ viewport: { width: s, height: s } });
  await p.setContent(`<body style="margin:0">${svg}`);
  await p.screenshot({ path: f });
}
await b.close();
