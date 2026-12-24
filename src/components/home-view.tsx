import Link from "next/link";
import type { LessonHead } from "@/lib/content";
import { translator, type Lang } from "@/lib/i18n";
import { makePlan, type Level } from "@/lib/plan";
import { streak } from "@/lib/streak";
import { Card, H1, H2, Note } from "./ui";

type Stats = { days: string[]; skills: { skill: string; n: number; score: number | null }[]; due: number };
type Profile = { level: Level; exam_date: string | null; minutes_per_day: number };
export function HomeView({ lang, l, today, ls, st }: { lang: Lang; l: Profile; today: string; ls: LessonHead[]; st: Stats }) {
  const t = translator(lang);
  const past = l.exam_date !== null && l.exam_date < today;
  const plan = makePlan({ level: l.level, examDate: past ? null : l.exam_date, minutes: l.minutes_per_day, today });
  // Learners who already know A1 start with the A2 lessons.
  const known = l.level === "A2" || l.level === "B1";
  const next = ls.find((x) => !x.done && !(known && x.level === "A1")) ?? ls.find((x) => !x.done);
  return (
    <>
      <header className="flex items-end justify-between gap-3"><H1>Moien Lëtzebuerg</H1>
        <p className="shrink-0 rounded-full bg-honey px-3 py-1 text-sm font-bold" data-testid="streak">{t("streak", { n: streak(st.days, today) })}</p></header>
      <section className="rounded-3xl bg-pine-deep p-5 text-white">
        <h2 className="text-xl font-bold">{t("today")}</h2>
        <ul className="mt-3 space-y-2">
          {([["cards", "/cards", plan.daily.cards], ["lesson", next ? `/lesson/${next.id}` : "/", plan.daily.lesson], ["speaking", "/speaking", plan.daily.speaking]] as const).map(([k, href, n]) => (
            <li key={k}><Link href={href} className="flex min-h-13 items-center justify-between rounded-2xl bg-white/12 px-4 font-semibold hover:bg-white/20">
              <span>{t(k)}{k === "lesson" && next ? `: ${next.title}` : ""}{k === "cards" ? ` · ${t("due", { n: st.due })}` : ""}</span><span className="shrink-0 pl-3">{t("min", { n })}</span></Link></li>
          ))}
        </ul>
      </section>
      {(["A1", "A2"] as const).map((lv) => {
        const group = ls.filter((x) => x.level === lv);
        return group.length > 0 && (
          <Card key={lv}>
            <H2>{t("lessonsOf", { l: lv })}</H2>
            <ol>
              {group.map((x, i) => (
                <li key={x.id} className="border-b border-sand last:border-0"><Link href={`/lesson/${x.id}`} className="flex min-h-14 items-center gap-4 font-semibold">
                  <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full ${x.done ? "bg-pine text-white" : "bg-sand"}`}>{x.done ? "✓" : i + 1}</span>
                  {x.title}{x.done && <span className="ml-auto text-sm font-normal text-muted">{t("done")}</span>}</Link></li>
              ))}
            </ol>
            {lv === "A2" && <div className="mt-3"><Note>{t("moreLessons")}</Note></div>}
          </Card>
        );
      })}
      <Card>
        <H2>{t("plan")}</H2>
        <p className="mb-3 font-semibold" data-testid="plan">{past ? t("passed") : plan.daysLeft === null ? t("noDate") : t("daysLeft", { n: plan.daysLeft })}</p>
        {plan.short && <p className="mb-3 text-brick-deep">{t("short")}</p>}
        <ol className="space-y-1">{plan.phases.map((p) => <li key={p.id} className="flex justify-between"><span>{t(p.id)}</span><span className="tabular-nums">{t("days", { n: p.days })}</span></li>)}</ol>
      </Card>
      <Card>
        <H2>{t("skills")}</H2>
        <ul className="space-y-1">
          {(["vocabulary", "listening", "speaking", "grammar"] as const).map((k) => {
            const s = st.skills.find((x) => x.skill === k);
            return <li key={k} className="flex justify-between"><span>{t(k)}</span><span className="tabular-nums">{t("activities", { n: s?.n ?? 0 })}{s?.score != null && ` · ${Math.round(s.score * 100)} %`}</span></li>;
          })}
        </ul>
      </Card>
    </>
  );
}
