"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

import type { MatchBadge } from "../FlairCards";
import type { FixtureBadge } from "./fixtures";

export const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, lineHeight: 1 } as const;

export const MotionCtx = createContext(true);
export const useMotion = () => useContext(MotionCtx);

// Without matchMedia (jsdom between test stubs, very old browsers) the query reads as its server value.
const hasMedia = () => typeof window !== "undefined" && typeof window.matchMedia === "function";

function useMedia(query: string, server: boolean) {
  return useSyncExternalStore(
    (cb) => {
      if (!hasMedia()) return () => undefined;
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => (hasMedia() ? window.matchMedia(query).matches : server),
    () => server,
  );
}

export const useWide = () => useMedia("(min-width: 640px)", true);
export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)", false);

/** The page's Motion toggle and the OS reduced-motion setting, combined. */
export function useAnimate() {
  const motion = useMotion();
  const reduced = useReducedMotion();
  return motion && !reduced;
}

export const toBadge = (b: FixtureBadge): MatchBadge => ({ art: b.art, grade: b.grade, name: b.name });

export function Section({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} data-section={id} className="scroll-mt-16 border-t border-white/[0.06] py-8 first:border-t-0">
      <h2 className="text-[18px] uppercase text-white sm:text-[22px]" style={HEAD}>{title}</h2>
      {note && <p className="mt-2 max-w-[720px] font-poppins text-[12px] leading-relaxed text-white/55 sm:text-[13px]">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function SubHead({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 mt-6 font-poppins text-[11px] font-bold uppercase tracking-[0.12em] text-white/45 first:mt-0">{children}</h3>;
}
