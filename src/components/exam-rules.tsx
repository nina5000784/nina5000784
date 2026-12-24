import { exam } from "@/config/exam";
import type { T } from "@/lib/i18n";
import { Card, H2 } from "./ui";

export function ExamRules({ t }: { t: T }) {
  const rows = [
    [t("rSpeaking", { l: exam.speakingLevel.value, n: exam.speakingMinutes.value }), exam.speakingMinutes],
    [t("rListening", { l: exam.listeningLevel.value, n: exam.listeningMinutes.value }), exam.listeningMinutes],
    [t("rPass", { n: exam.passPercent.value }), exam.passPercent],
    [t("rFee", { n: exam.feeEuro.value }), exam.feeEuro],
  ] as const;
  return <Card><H2>{t("rules")}</H2><ul className="space-y-3">{rows.map(([s, f]) => <li key={s}><p>{s}</p><p className="text-sm text-muted"><a className="underline" href={f.source} target="_blank" rel="noreferrer">{t("source")}: {new URL(f.source).hostname}</a> · {f.lastChecked ? t("checked", { d: f.lastChecked }) : <strong className="text-brick-deep">{t("unchecked")}</strong>}</p></li>)}</ul></Card>;
}
