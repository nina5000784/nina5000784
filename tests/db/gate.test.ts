import { afterAll, beforeAll, expect, it } from "vitest";
import { Client } from "pg";
import { migrate } from "../../scripts/migrate";

const url = process.env.TEST_DATABASE_URL ?? "postgres://moien:moien@localhost:5432/moien_test";
const c = new Client({ connectionString: url });
beforeAll(async () => { await migrate(url); await c.connect(); await c.query("begin"); });
afterAll(async () => { await c.query("rollback"); await c.end(); });
const fails = async (sql: string) => {
  await c.query("savepoint s");
  await expect(c.query(sql)).rejects.toThrow();
  await c.query("rollback to s");
};

it("publishes only sourced or reviewed text", async () => {
  await c.query(`insert into lb_text(id,kind,lb) values ('t1','word','xxx')`);
  expect((await c.query("select 1 from published_text where id='t1'")).rowCount).toBe(0);
  await fails(`update lb_text set status='from_source' where id='t1'`);
  await fails(`update lb_text set status='approved' where id='t1'`);
  await c.query(`update lb_text set status='approved', reviewed_by='r', reviewed_at=now() where id='t1'`);
  expect((await c.query("select 1 from published_text where id='t1'")).rowCount).toBe(1);
});
it("refuses audio from a non-Luxembourgish voice", async () => {
  await fails(`insert into audio(kind,voice,source) values ('synthetic','de','x')`);
});
it("deletes everything belonging to a deleted learner", async () => {
  const { rows } = await c.query(`insert into learner(token_hash,ui_lang,level,minutes_per_day) values ('h','fr','A1',20) returning id`);
  await c.query(`insert into consent(learner_id,kind,granted) values ($1,'record',true)`, [rows[0].id]);
  await c.query("delete from learner where id=$1", [rows[0].id]);
  expect((await c.query("select 1 from consent where learner_id=$1", [rows[0].id])).rowCount).toBe(0);
});
