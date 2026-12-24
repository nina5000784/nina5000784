import { readFileSync } from "node:fs";
import { Client } from "pg";
import { migrate } from "./migrate";

const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
type Lod = { id: string; kind: string; lb: string; ipa: string | null; translations: Record<string, string>; source: string; source_url: string; audio: string };
type Tr = { lb: string; fr: string; en: string; pt: string; de: string };

/** Loads the sourced content. Safe to run again: teacher edits (approved texts) are kept. */
export async function seed(url: string) {
  await migrate(url);
  const spec = read("content/lessons.json");
  const lod: Lod[] = read("content/lod.json");
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("begin");
    const tr = new Map<string, Tr>();
    for (const s of [...spec.lessons.flatMap((l: { sentences: Tr[] }) => l.sentences), ...spec.speaking] as Tr[]) tr.set(s.lb, s);
    const id = new Map(lod.filter((x) => x.kind === "sentence").map((x) => [x.lb, x.id]));
    for (const x of lod) {
      if ((await c.query("select 1 from lb_text where id=$1", [x.id])).rowCount) continue;
      const a = await c.query("insert into audio(kind,voice,source,source_url) values ('native','lb',$1,$2) returning id", [x.source, x.source_url]);
      for (const ext of ["ogg", "m4a"]) {
        const b = readFileSync(`content/audio/${x.audio}.${ext}`);
        const mime = ext === "ogg" ? "audio/ogg" : b.subarray(4, 8).toString() === "ftyp" ? "audio/mp4" : "audio/aac";
        await c.query("insert into audio_file values ($1,$2,$3)", [a.rows[0].id, mime, b]);
      }
      const t = tr.get(x.lb);
      const translations = x.kind === "word" ? x.translations : t ? { fr: t.fr, en: t.en, pt: t.pt, de: t.de } : {};
      await c.query(
        `insert into lb_text(id,kind,lb,ipa,translations,translation_origin,status,source,source_url,audio_id)
         values ($1,$2,$3,$4,$5,$6,'from_source',$7,$8,$9)`,
        [x.id, x.kind, x.lb, x.ipa, translations, x.kind === "word" ? "lod" : "app", x.source, x.source_url, a.rows[0].id]);
    }
    for (const [n, l] of spec.lessons.entries()) {
      await c.query(
        `insert into lesson(id,level,position,title,body) values ($1,$5,$2,$3,$4)
         on conflict (id) do update set title=excluded.title, body=excluded.body`,
        [l.id, n + 1, l.title, { grammar: l.grammar, sounds: l.sounds }, l.level]);
      const ids = [...l.words, ...l.sentences.map((s: Tr) => id.get(s.lb))];
      for (const [i, t] of ids.entries())
        await c.query("insert into lesson_text values ($1,$2,$3) on conflict do nothing", [l.id, t, i]);
    }
    for (const kind of ["speaking", "listening"] as const)
      for (const [i, s] of spec[kind].entries()) {
        const body = kind === "speaking" ? { for: s.for } : { q: s.q, o: s.o, answer: s.answer };
        await c.query(
          `insert into exercise values ($1,$2,$3,$4,$5) on conflict (id) do update set text_id=excluded.text_id, body=excluded.body`,
          [`${kind}-${i + 1}`, kind, i + 1, id.get(s.lb), body]);
      }
    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
}

if (process.argv[1]?.endsWith("seed.ts")) {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  seed(process.env.DATABASE_URL).then(() => console.log("seeded")).catch((e) => { console.error(e); process.exit(1); });
}
