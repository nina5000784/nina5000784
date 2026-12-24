import { notFound } from "next/navigation";
import { LessonView } from "@/components/lesson-view";
import { consents, lesson } from "@/lib/content";
import { luxasrEnabled } from "@/lib/luxasr";
import { requireLearner } from "@/lib/page";

export default async function Page({ params }: PageProps<"/lesson/[id]">) {
  const l = await requireLearner();
  const [x, c] = await Promise.all([lesson((await params).id, l.ui_lang), consents(l.id)]);
  if (!x) notFound();
  return <LessonView lesson={x} lang={l.ui_lang} consents={c} asr={luxasrEnabled()} />;
}
