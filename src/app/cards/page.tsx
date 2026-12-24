import { Flashcards } from "@/components/flashcards";
import { dueCards } from "@/lib/content";
import { requireLearner } from "@/lib/page";
export default async function Page() {
  const l = await requireLearner();
  return <Flashcards initial={await dueCards(l.id, l.ui_lang)} lang={l.ui_lang} />;
}
