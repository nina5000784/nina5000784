import { describe, expect, it, vi } from "vitest";
import { estimate } from "@/config/exam";
import { transcribe } from "@/lib/luxasr";
import { parseRange } from "@/lib/range";
import { sniffAudio } from "@/lib/sniff";

describe("pass rule", () => {
  it("passes on speaking alone or on the average", () => {
    expect(estimate(50, 0).reached).toBe(true);
    expect(estimate(40, 60).reached).toBe(true);
    expect(estimate(40, 59).reached).toBe(false);
  });
});
describe("byte ranges", () => {
  it("handles the forms players send", () => {
    expect(parseRange(null, 100)).toBeNull();
    expect(parseRange("bytes=0-1", 100)).toEqual({ start: 0, end: 1 });
    expect(parseRange("bytes=90-", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=100-", 100)).toBe("invalid");
  });
});
describe("audio type", () => {
  it("trusts bytes, not names", () => {
    expect(sniffAudio(Buffer.from("OggS00000000"))).toBe("audio/ogg");
    expect(sniffAudio(Buffer.from([0xff, 0xf1, 0x50, 0x40, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("audio/aac");
    expect(sniffAudio(Buffer.from("<html><body>"))).toBeNull();
  });
});
describe("LuxASR client (network replaced, service not called)", () => {
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
  it("submits, polls, then fetches the result once", async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(json({ job_id: "j1", status: "queued" }, 202))
      .mockResolvedValueOnce(json({ status: "processing" }))
      .mockResolvedValueOnce(json({ status: "completed" }))
      .mockResolvedValueOnce(new Response(" text \n"));
    expect(await transcribe(new ArrayBuffer(4), "audio/webm", { fetchFn: f, wait: async () => {} })).toBe("text");
    expect(f).toHaveBeenCalledTimes(4);
    expect(f.mock.calls[3][0]).toMatch(/\/v3\/asr\/jobs\/j1\/result$/);
  });
  it("reports failure instead of inventing a transcript", async () => {
    const f = vi.fn().mockResolvedValueOnce(json({ job_id: "j" }, 202)).mockResolvedValueOnce(json({ status: "failed" }));
    await expect(transcribe(new ArrayBuffer(4), "audio/webm", { fetchFn: f, wait: async () => {} })).rejects.toThrow();
  });
});
