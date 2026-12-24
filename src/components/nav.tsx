"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { flush } from "@/lib/client";
import { translator, type Lang } from "@/lib/i18n";

const icons = {
  home: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8Z",
  cards: "M7 4h11a2 2 0 0 1 2 2v9M4 9h11a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z",
  speaking: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5 11a7 7 0 0 0 14 0M12 18v3",
  exam: "M6 3h9l4 4v14H6V3ZM9 12l2 2 4-4M9 18h6",
  more: "M4 7h16M4 12h16M4 17h16",
};
export function Nav({ lang }: { lang: Lang }) {
  const path = usePathname();
  const t = translator(lang);
  return (
    <nav aria-label="Moien Lëtzebuerg" className="fixed inset-x-0 bottom-0 z-10 border-t border-sand bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-xl">
        {(["home", "cards", "speaking", "exam", "more"] as const).map((k) => {
          const href = k === "home" ? "/" : `/${k}`;
          const on = k === "home" ? path === "/" || path.startsWith("/lesson") : path.startsWith(href);
          return (
            <li key={k} className="flex-1">
              <Link href={href} aria-current={on ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${on ? "text-brick-deep" : "text-muted"}`}>
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={icons[k]} /></svg>
                {t(k)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
export function Startup() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
    flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, []);
  return null;
}
