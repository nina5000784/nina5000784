import { HomeView } from "@/components/home-view";
import { Welcome } from "@/components/welcome";
import { lessons, stats } from "@/lib/content";
import { getLearner } from "@/lib/learner";
import { luxToday } from "@/lib/page";

export default async function Home() {
  const l = await getLearner();
  if (!l) return <Welcome />;
  const [ls, st] = await Promise.all([lessons(l.ui_lang, l.id), stats(l.id)]);
  return <HomeView lang={l.ui_lang} l={l} today={luxToday()} ls={ls} st={st} />;
}
