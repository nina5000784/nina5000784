import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

export async function migrate(url: string) {
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("create table if not exists migration (name text primary key)");
    const dir = join(process.cwd(), "db/migrations");
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
      if ((await c.query("select 1 from migration where name=$1", [f])).rowCount) continue;
      await c.query("begin");
      try {
        await c.query(readFileSync(join(dir, f), "utf8"));
        await c.query("insert into migration values ($1)", [f]);
        await c.query("commit");
      } catch (e) {
        await c.query("rollback");
        throw e;
      }
      console.log("applied", f);
    }
  } finally {
    await c.end();
  }
}

if (process.argv[1]?.endsWith("migrate.ts")) {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  migrate(process.env.DATABASE_URL).catch((e) => { console.error(e); process.exit(1); });
}
