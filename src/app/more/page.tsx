import { Credits } from "@/components/credits";
import { DataControls } from "@/components/data-controls";
import { ProfileForm } from "@/components/profile-form";
import { Card, H1, H2 } from "@/components/ui";
import { consents } from "@/lib/content";
import { translator } from "@/lib/i18n";
import { luxasrEnabled } from "@/lib/luxasr";
import { requireLearner } from "@/lib/page";
export default async function Page() {
  const l = await requireLearner();
  const t = translator(l.ui_lang);
  return <div className="space-y-5"><H1>{t("more")}</H1>
    <Card><H2>{t("settings")}</H2><ProfileForm isNew={false} init={{ lang: l.ui_lang, level: l.level, examDate: l.exam_date, minutes: l.minutes_per_day }} /></Card>
    <Card><H2>{t("privacy")}</H2><p className="mb-4">{t("privacyText")}</p><DataControls lang={l.ui_lang} initial={await consents(l.id)} asr={luxasrEnabled()} /></Card>
    <Credits t={t} asr={luxasrEnabled()} /></div>;
}
