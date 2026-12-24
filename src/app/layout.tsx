import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { Nav, Startup } from "@/components/nav";
import { getLearner } from "@/lib/learner";
import "./globals.css";

const font = Atkinson_Hyperlegible_Next({ variable: "--font-body", subsets: ["latin", "latin-ext"] });
export const metadata: Metadata = { title: "Moien Lëtzebuerg", description: "Learn Luxembourgish for the Sproochentest and everyday life", appleWebApp: { capable: true, title: "Moien" } };
export const viewport: Viewport = { themeColor: "#0b4a47" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const l = await getLearner();
  return (
    <html lang={l?.ui_lang ?? "fr"} className={font.variable}>
      <body>
        <Startup />
        <main className="mx-auto max-w-xl space-y-5 px-4 pt-6 pb-28">{children}</main>
        {l && <Nav lang={l.ui_lang} />}
      </body>
    </html>
  );
}
