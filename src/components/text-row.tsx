import type { Text } from "@/lib/content";
import type { Lang, T } from "@/lib/i18n";
import { AudioButton } from "./audio";

export function TextRow({ x, t, lang }: { x: Text; t: T; lang: Lang }) {
  return (
    <li className="flex items-center justify-between gap-4 border-b border-sand py-4 last:border-0">
      <div className="min-w-0">
        <p lang="lb" className="text-xl font-bold text-ink [overflow-wrap:anywhere]">{x.lb}</p>
        {x.ipa && <p className="font-ipa text-muted">[{x.ipa}]</p>}
        <p lang={lang}>{x.tr}</p>
        <p className="mt-1 text-xs text-muted">
          {x.status === "approved" ? t("approved") : x.sourceUrl ? <a className="underline" href={x.sourceUrl} target="_blank" rel="noreferrer">{t("fromSource")}</a> : t("fromSource")}
          {x.audio?.kind === "native" && ` · ${t("native")}`}
        </p>
      </div>
      <AudioButton clip={x.audio} label={x.lb} t={t} />
    </li>
  );
}
