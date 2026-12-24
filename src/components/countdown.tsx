"use client";
import { useEffect, useRef, useState } from "react";
import type { T } from "@/lib/i18n";
import { createTimer, format, pause, remainingMs, start } from "@/lib/timer";
import { Button } from "./ui";

export function Countdown({ seconds, t, auto = false, onEnd }: { seconds: number; t: T; auto?: boolean; onEnd?: () => void }) {
  const [timer, setTimer] = useState(() => (auto ? start(createTimer(seconds), Date.now()) : createTimer(seconds)));
  const [left, setLeft] = useState(seconds * 1000);
  const end = useRef(onEnd);
  const fired = useRef(false);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    if (timer.startedAt === null) return;
    const tick = () => {
      const r = remainingMs(timer, Date.now());
      setLeft(r);
      if (r === 0 && !fired.current) { fired.current = true; clearInterval(h); end.current?.(); }
    };
    const h = setInterval(tick, 250);
    tick();
    return () => clearInterval(h);
  }, [timer]);
  const running = timer.startedAt !== null && left > 0;
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-pine-deep px-5 py-3 text-white">
      <div>
        <p className="text-sm">{t("timeLeft")}</p>
        <p role="timer" className="text-3xl font-bold tabular-nums">{format(left)}</p>
      </div>
      <span role="status" className="font-semibold">{left === 0 ? t("timeUp") : ""}</span>
      {!auto && left > 0 && (
        <Button kind="soft" onClick={() => setTimer((x) => (running ? pause(x, Date.now()) : start(x, Date.now())))}>
          {t(running ? "pause" : left === seconds * 1000 ? "start" : "resume")}
        </Button>
      )}
    </div>
  );
}
