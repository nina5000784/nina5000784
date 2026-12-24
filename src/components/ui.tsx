import type { ComponentProps, ReactNode } from "react";

const base = "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-base font-semibold transition-colors disabled:opacity-50";
const kinds = {
  primary: "bg-pine text-white hover:bg-pine-deep",
  soft: "bg-white text-pine-deep border-2 border-pine/25 hover:border-pine",
  danger: "bg-brick text-white hover:bg-brick-deep",
};
export function Button({ kind = "primary", className = "", ...p }: ComponentProps<"button"> & { kind?: keyof typeof kinds }) {
  return <button type="button" {...p} className={`${base} ${kinds[kind]} ${className}`} />;
}
export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-3xl bg-white p-5 shadow-[0_1px_0_#e6dccb] ring-1 ring-sand ${className}`}>{children}</section>
);
export const H1 = ({ children }: { children: ReactNode }) => <h1 className="text-3xl font-bold tracking-tight text-pine-deep text-balance">{children}</h1>;
export const H2 = ({ children }: { children: ReactNode }) => <h2 className="mb-3 text-xl font-bold text-pine-deep">{children}</h2>;
export const Note = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted">{children}</p>;
