import type { Lang } from "@/lib/i18n";

export type Entry = { l: string; p: string; f: string[]; t: Partial<Record<Lang, string[]>>; x: string[] };
const wordsIn = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
const bare = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/^(to|le|la|les|l'|der|die|das|o|a|se)\s+/, "").trim();

/** LOD in memory: finds entries by Luxembourgish word or by translation, and knows which word forms exist. */
export class Dictionary {
  private lb = new Map<string, Entry[]>();
  private tr = new Map<string, Entry[]>();
  private known = new Set<string>();
  constructor(entries: Entry[], private lang: Lang) {
    const add = (m: Map<string, Entry[]>, k: string, e: Entry) => { const a = m.get(k); if (!a) m.set(k, [e]); else if (!a.includes(e)) a.push(e); };
    for (const e of entries) {
      for (const s of [e.l, ...e.f, ...e.x]) for (const w of wordsIn(s)) this.known.add(w);
      if (!e.l) continue;
      for (const s of [e.l, ...e.f]) add(this.lb, s.toLowerCase(), e);
      for (const s of e.t[lang] ?? []) add(this.tr, bare(s), e);
    }
  }
  /** Entries for the words of a message, best first, short enough to put in a prompt. */
  lookup(message: string, max = 14): string[] {
    const out = new Set<Entry>();
    for (const w of new Set(wordsIn(message))) {
      if (w.length < 3) continue;
      const lb = this.lb.get(w) ?? [], exact = lb.filter((e) => e.l.toLowerCase() === w);
      for (const e of [...(exact.length ? exact : lb).slice(0, 2), ...(this.tr.get(w) ?? []).slice(0, 2)]) out.add(e);
    }
    return [...out].slice(0, max).map((e) => `${e.l} (${e.p}) = ${(e.t[this.lang] ?? []).join(", ")}${e.f.length ? ` | forms: ${e.f.slice(0, 8).join(", ")}` : ""}${e.x[0] ? ` | example: ${e.x[0]}` : ""}`);
  }
  /** Words that appear nowhere in LOD: a name, a rare compound or a mistake. */
  unknown(text: string) {
    return [...new Set((text.match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => w.length > 1 && !this.known.has(w.toLowerCase())))];
  }
}
let loading: Promise<Entry[] | null> | null = null;
export const loadEntries = () => (loading ??= fetch("dictionary.json").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((x) => { if (!x) loading = null; return x; }));
