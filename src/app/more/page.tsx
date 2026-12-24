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
    <Card className="space-y-3"><H2>{t("credits")}</H2><p>{t("creditLod")}</p>
      <ul className="list-disc pl-5"><li><a className="underline" href="https://lod.lu">lod.lu</a></li><li><a className="underline" href="https://data.public.lu/en/datasets/6407416d041911a8915b1071/">data.public.lu</a></li><li><a className="underline" href="https://www.inll.lu/fr/sproochentest/">inll.lu</a></li></ul>
      {luxasrEnabled() ? <p><a className="underline" href="https://luxasr.uni.lu">LuxASR</a>, University of Luxembourg</p> : <p>{t("asrOff")}</p>}<p className="font-semibold">{t("independent")}</p></Card></div>;
}
