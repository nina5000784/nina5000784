import { Mock } from "@/components/mock";
import { ExamRules } from "@/components/exam-rules";
import { H1 } from "@/components/ui";
import { consents, listeningQuestions } from "@/lib/content";
import { translator } from "@/lib/i18n";
import { requireLearner } from "@/lib/page";
export default async function Page() {
  const l = await requireLearner();
  const t = translator(l.ui_lang);
  const [q, c] = await Promise.all([listeningQuestions(l.ui_lang), consents(l.id)]);
  return <div className="space-y-5"><H1>{t("exam")}</H1>
    <Mock questions={q} lang={l.ui_lang} consents={c}>
      <ExamRules t={t} />
    </Mock></div>;
}
