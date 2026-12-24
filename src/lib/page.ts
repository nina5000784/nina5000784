import { redirect } from "next/navigation";
import { getLearner } from "./learner";
export async function requireLearner() {
  const l = await getLearner();
  if (!l) redirect("/");
  return l;
}
export const luxToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Luxembourg", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
