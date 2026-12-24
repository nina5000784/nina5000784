"use client";
import { useEffect, useRef, useState } from "react";
import type { Audio as Clip } from "@/lib/content";
import type { T } from "@/lib/i18n";

let playing: HTMLAudioElement | null = null;
export function pickType(types: string[]) {
  const a = document.createElement("audio");
  return types.find((t) => a.canPlayType(t === "audio/ogg" ? 'audio/ogg; codecs="vorbis"' : t)) ?? types[0];
}
export const clipUrl = (id: string, type: string) => `/api/audio/${id}?t=${encodeURIComponent(type)}`;

export function AudioButton({ clip, label, t, big = false, onPlay }: { clip: Clip | null; label: string; t: T; big?: boolean; onPlay?: () => void }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<"idle" | "normal" | "slow" | "error">("idle");
  useEffect(() => () => ref.current?.pause(), []);
  if (!clip) return <p className="text-sm text-muted" data-testid="no-audio">{t("noAudio")}</p>;

  const play = async (mode: "normal" | "slow") => {
    playing?.pause();
    const a = (ref.current ??= new Audio(clipUrl(clip.id, pickType(clip.types))));
    playing = a;
    a.onended = a.onpause = () => setState((s) => (s === "error" ? s : "idle"));
    a.currentTime = 0;
    a.preservesPitch = true;
    a.playbackRate = mode === "slow" ? 0.65 : 1;
    try { await a.play(); setState(mode); onPlay?.(); }
    catch (e) { if ((e as Error).name !== "AbortError") { ref.current = null; setState("error"); } }
  };
  return (
    <div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => play("normal")} aria-label={`${t("play")}: ${label}`} data-state={state}
          className={`grid shrink-0 place-items-center rounded-full bg-brick text-white hover:bg-brick-deep ${big ? "size-20" : "size-14"} ${state === "normal" ? "ring-4 ring-brick/30" : ""}`}>
          <svg viewBox="0 0 24 24" className={big ? "size-9" : "size-6"} fill="currentColor" aria-hidden><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5Z" /></svg>
        </button>
        <button type="button" onClick={() => play("slow")} aria-label={`${t("slow")}: ${label}`}
          className={`min-h-11 rounded-full border-2 border-brick/40 px-4 text-sm font-semibold text-brick-deep hover:border-brick ${state === "slow" ? "bg-brick/10" : "bg-white"}`}>{t("slow")}</button>
      </div>
      {clip.kind === "synthetic" && <p className="mt-1 text-sm font-semibold text-brick-deep">{t("synthetic")}</p>}
      <p role="status" className="text-sm text-brick-deep">{state === "error" ? t("audioError") : ""}</p>
    </div>
  );
}
