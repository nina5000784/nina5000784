import lod from "../content/lod.json";
// Recordings are numbered in the order of content/lod.json (see scripts/build_preview.mjs).
const n = new Map(lod.map((x, i) => [x.audio, i + 1]));
export const clipUrl = (id: string) => `a/${n.get(id)}.mp3`;
