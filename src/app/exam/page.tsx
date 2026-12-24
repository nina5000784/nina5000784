import { Mock } from "@/components/mock";
import { Card, H1, H2 } from "@/components/ui";
import { exam } from "@/config/exam";
import { consents, listeningQuestions } from "@/lib/content";
import { translator } from "@/lib/i18n";
import { requireLearner } from "@/lib/page";
export default async function Page() {
  const l = await requireLearner();
  const t = translator(l.ui_lang);
  const [q, c] = await Promise.all([listeningQuestions(l.ui_lang), consents(l.id)]);
  const rows = [
    [t("rSpeaking", { l: exam.speakingLevel.value, n: exam.speakingMinutes.value }), exam.speakingMinutes],
    [t("rListening", { l: exam.listeningLevel.value, n: exam.listeningMinutes.value }), exam.listeningMinutes],
    [t("rPass", { n: exam.passPercent.value }), exam.passPercent],
    [t("rFee", { n: exam.feeEuro.value }), exam.feeEuro],
  ] as const;
  return <div className="space-y-5"><H1>{t("exam")}</H1>
    <Mock questions={q} lang={l.ui_lang} consents={c}>
      <Card><H2>{t("rules")}</H2><ul className="space-y-3">{rows.map(([s, f]) => <li key={s}><p>{s}</p><p className="text-sm text-muted"><a className="underline" href={f.source} target="_blank" rel="noreferrer">{t("source")}: {new URL(f.source).hostname}</a> · {f.lastChecked ? t("checked", { d: f.lastChecked }) : <strong className="text-brick-deep">{t("unchecked")}</strong>}</p></li>)}</ul></Card>
    </Mock></div>;
}
