"use client";
import Link from "next/link";
import { useState } from "react";
import { luxDay, saveProgress } from "@/lib/client";
import type { Text } from "@/lib/content";
import { translator, type Lang } from "@/lib/i18n";
import type { Grade } from "@/lib/srs";
import { AudioButton } from "./audio";
import { Button, Card, H1 } from "./ui";

export function Flashcards({ initial, lang }: { initial: Text[]; lang: Lang }) {
  const t = translator(lang);
  const [queue, setQueue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const x = queue[0];
  const grade = async (g: Grade) => {
    setBusy(true); setError(false);
    if (await saveProgress("/api/review", { textId: x.id, grade: g, day: luxDay() })) {
      // A forgotten card comes back at the end of this session.
      setQueue(g === "again" ? [...queue.slice(1), x] : queue.slice(1));
      setOpen(false);
    } else setError(true);
    setBusy(false);
  };
  return (
    <div className="space-y-5">
      <H1>{t("cards")}</H1>
      {!x ? <Card><p className="mb-4 text-lg">{t(initial.length ? "allDone" : "noCards")}</p><Link href="/" className="font-semibold text-pine-deep underline">{t("home")}</Link></Card> : (
        <>
          <p className="font-semibold text-muted" data-testid="due">{t("due", { n: queue.length })}</p>
          <Card className="flex min-h-80 flex-col items-center justify-center gap-4 text-center">
            <p lang="lb" className="text-4xl font-bold">{x.lb}</p>
            {x.ipa && <p className="font-ipa text-lg text-muted">[{x.ipa}]</p>}
            <AudioButton key={x.id} clip={x.audio} label={x.lb} t={t} big />
            <p aria-live="polite" className="min-h-8 text-2xl">{open ? x.tr : ""}</p>
          </Card>
          {error && <p role="alert" className="text-brick-deep">{t("error")}</p>}
          {!open ? <Button className="w-full" onClick={() => setOpen(true)}>{t("reveal")}</Button>
            : <div className="grid grid-cols-2 gap-2">{(["again", "hard", "good", "easy"] as const).map((g) => <Button key={g} kind={g === "good" ? "primary" : "soft"} disabled={busy} onClick={() => grade(g)}>{t(g)}</Button>)}</div>}
        </>
      )}
    </div>
  );
}
