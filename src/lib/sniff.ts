/** Detects the audio type from the file's own bytes; the browser's claim is not trusted. */
export function sniffAudio(b: Uint8Array): string | null {
  const s = (a: number, z: number) => String.fromCharCode(...b.subarray(a, z));
  if (b.length < 12) return null;
  if (s(0, 4) === "OggS") return "audio/ogg";
  if (s(4, 8) === "ftyp") return "audio/mp4";
  if (s(0, 4) === "RIFF" && s(8, 12) === "WAVE") return "audio/wav";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "audio/webm";
  if (s(0, 3) === "ID3") return "audio/mpeg";
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return "audio/aac";
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return "audio/mpeg";
  return null;
}
