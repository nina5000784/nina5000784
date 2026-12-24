/**
 * LuxASR, University of Luxembourg (https://luxasr.uni.lu, "API access", read 2026-12-24).
 * The site asks anyone integrating the service into another application to obtain
 * permission first, so this stays off until LUXASR_PERMISSION_CONFIRMED=true.
 */
const BASE = "https://luxasr.uni.lu";
export const luxasrEnabled = () => process.env.LUXASR_PERMISSION_CONFIRMED === "true";

export async function transcribe(
  audio: ArrayBuffer, mime: string,
  { fetchFn = fetch, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), tries = 30 } = {},
): Promise<string> {
  const sub = await fetchFn(`${BASE}/asr2?language=lb&diarization=Disabled&hesitations=Hide&outfmt=text`, {
    method: "POST", headers: { "Content-Type": mime }, body: audio,
  });
  if (sub.status !== 202) throw new Error(`LuxASR refused the audio (${sub.status})`);
  const { job_id } = (await sub.json()) as { job_id: string };
  const job = `${BASE}/v3/asr/jobs/${encodeURIComponent(job_id)}`;
  for (let i = 0; i < tries; i++) {
    const s = await fetchFn(job);
    if (!s.ok) throw new Error(`LuxASR job status ${s.status}`);
    const { status } = (await s.json()) as { status: string };
    // The result can be fetched only once; LuxASR then deletes it.
    if (status === "completed") {
      const r = await fetchFn(`${job}/result`);
      if (!r.ok) throw new Error(`LuxASR result ${r.status}`);
      return (await r.text()).trim();
    }
    if (status === "failed") throw new Error("LuxASR could not transcribe the audio");
    await wait(1000);
  }
  throw new Error("LuxASR took too long");
}
