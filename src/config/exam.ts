/** The only place for Sproochentest rules. Re-check each source before changing `lastChecked`. */
const INLL = "https://www.inll.lu/fr/sproochentest/";
type Fact<T> = { value: T; source: string; lastChecked: string | null };
const inll = <T,>(value: T): Fact<T> => ({ value, source: INLL, lastChecked: "2026-12-24" });

export const exam = {
  speakingLevel: inll("A2"),
  listeningLevel: inll("B1"),
  speakingMinutes: inll(10), // interview 5 + picture 5
  speakingPartMinutes: inll(5),
  listeningMinutes: inll(35),
  /** Pass: speaking at least 50%, or the average of both parts at least 50%. */
  passPercent: inll(50),
  /** guichet.lu could not be opened when this was written; the figure comes from a search result only. */
  feeEuro: { value: 75, source: "https://guichet.public.lu/en/citoyens/citoyennete/nationalite-luxembourgeoise/acquisition-recouvrement/conditions-prealables.html", lastChecked: null } as Fact<number>,
};

/** Shorter timings for the version 1 mock exam. These are ours, not official. */
export const shortMock = { speakingPartSeconds: 120, listeningSeconds: 360 };

/** Practice estimate, 0-100 for each part. */
export function estimate(speaking: number, listening: number) {
  const average = (speaking + listening) / 2;
  const p = exam.passPercent.value;
  return { average, reached: speaking >= p || average >= p };
}
