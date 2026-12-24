/** Word comparison between the target text and what speech recognition understood. Not an accent score. */
export type Diff = { word: string; state: "same" | "missing" | "extra" };
const norm = (w: string) =>
  w.normalize("NFC").toLocaleLowerCase("lb").replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}'-]/gu, "");
const words = (s: string) => s.split(/\s+/).filter((w) => norm(w));

export function compare(target: string, heard: string): { diff: Diff[]; understood: number } {
  const a = words(target), b = words(heard);
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = norm(a[i]) === norm(b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const diff: Diff[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && norm(a[i]) === norm(b[j])) { diff.push({ word: a[i], state: "same" }); i++; j++; }
    else if (i < a.length && (j >= b.length || L[i + 1][j] >= L[i][j + 1])) diff.push({ word: a[i++], state: "missing" });
    else diff.push({ word: b[j++], state: "extra" });
  }
  return { diff, understood: a.length ? L[0][0] / a.length : 0 };
}
