import type { T } from "@/lib/i18n";
import { Card, H2 } from "./ui";

export const Credits = ({ t, asr }: { t: T; asr: boolean }) => (
  <Card className="space-y-3"><H2>{t("credits")}</H2><p>{t("creditLod")}</p>
      <ul className="list-disc pl-5"><li><a className="underline" href="https://lod.lu">lod.lu</a></li><li><a className="underline" href="https://data.public.lu/en/datasets/6407416d041911a8915b1071/">data.public.lu</a></li><li><a className="underline" href="https://www.inll.lu/fr/sproochentest/">inll.lu</a></li></ul>
      {asr ? <p><a className="underline" href="https://luxasr.uni.lu">LuxASR</a>, University of Luxembourg</p> : <p>{t("asrOff")}</p>}<p className="font-semibold">{t("independent")}</p></Card>
);
