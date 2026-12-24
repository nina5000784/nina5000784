import { Pool } from "pg";

const g = globalThis as unknown as { moienPool?: Pool };

export function db(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  return (g.moienPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 10 }));
}
