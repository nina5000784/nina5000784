import { Speaking } from "@/components/speaking";
import { exam } from "@/config/exam";
import { consents, speakingPhrases } from "@/lib/content";
import { requireLearner } from "@/lib/page";
export default async function Page() {
  const l = await requireLearner();
  const [p, c] = await Promise.all([speakingPhrases(l.ui_lang), consents(l.id)]);
  return <Speaking phrases={p} lang={l.ui_lang} minutes={exam.speakingPartMinutes.value} consents={c} />;
}
