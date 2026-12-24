// Stand-ins for the Next.js pieces that the shared screens use. Routes live in the page's #name.
import { useSyncExternalStore, type AnchorHTMLAttributes } from "react";

const toHash = (href: string) => "#" + (href === "/" ? "home" : href.slice(1).replace("/", "-"));
const sub = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
export const useHash = () => useSyncExternalStore(sub, () => location.hash.slice(1) || "home");
export default function Link({ href, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={toHash(href)} {...p} />;
}
export function usePathname() {
  const h = useHash();
  return h === "home" ? "/" : h.startsWith("lesson-") ? "/lesson/" + h.slice(7) : "/" + h;
}
export const useRouter = () => ({ refresh: () => dispatchEvent(new Event("moien-change")) });
