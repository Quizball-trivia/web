"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { useIsDesktop } from "@/hooks/useIsDesktop";
import { cn } from "@/lib/utils";

/**
 * Collection sections are collapsed by default (owner 12-02): a header row with progress and a short preview; open
 * shows the full grid. What's open is remembered on the device. On a phone one section is open at a time.
 */
const KEY = "qb.profile.collection.open";

function readOpen(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const v: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeOpen(ids: string[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Remembering is a convenience: private windows and blocked storage just start collapsed.
  }
}

interface OpenState {
  isOpen: (id: string) => boolean;
  toggle: (id: string, open?: boolean) => void;
}

const Ctx = createContext<OpenState>({ isOpen: () => false, toggle: () => undefined });

export function SectionsProvider({ children }: { children: ReactNode }) {
  const desktop = useIsDesktop();
  const [open, setOpen] = useState<string[]>(() => (typeof window === "undefined" ? [] : readOpen()));
  const toggle = useCallback((id: string, want?: boolean) => {
    setOpen((cur) => {
      const now = want ?? !cur.includes(id);
      // Region rows inside the album ("album:GEO") don't close the other sections.
      const nested = id.includes(":");
      const next = now ? [...(desktop || nested ? cur.filter((x) => x !== id) : cur.filter((x) => x.includes(":"))), id] : cur.filter((x) => x !== id);
      writeOpen(next);
      return next;
    });
  }, [desktop]);
  const value = useMemo<OpenState>(() => ({ isOpen: (id) => open.includes(id), toggle }), [open, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSections = () => useContext(Ctx);

/** "Frames · 2 / 9 · 7 to earn" + thin bar + chevron; the preview while closed, the body while open. */
export function Collapsible({ id, title, counts, toGoLabel, completeLabel, preview, children, small = false, className }: {
  id: string;
  title: ReactNode;
  counts: { owned: number; total: number } | null;
  toGoLabel: (n: number) => string;
  completeLabel: string;
  preview: ReactNode;
  children: ReactNode;
  /** A nested row (an album region): one line, no bar. */
  small?: boolean;
  className?: string;
}) {
  const { isOpen, toggle } = useSections();
  const open = isOpen(id);
  const left = counts ? counts.total - counts.owned : 0;
  return (
    <section id={`collection-${id.replace(":", "-")}`} data-collection-group={id} data-open={open || undefined} className={className}>
      <button type="button" onClick={() => toggle(id)} aria-expanded={open} aria-controls={`collection-body-${id}`}
        className={cn("group flex w-full items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70", small ? "rounded-[8px] py-1" : "rounded-[12px] py-1.5")}>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className={cn("font-poppins font-semibold uppercase text-white", small ? "text-[12px]" : "text-[14px] md:text-[15px]")}>{title}</span>
            {counts && (
              <span className="font-poppins text-[12px] font-semibold tabular-nums text-white/60" data-slot-progress>
                {counts.owned} / {counts.total}{!small && (left > 0 ? ` · ${toGoLabel(left)}` : ` · ${completeLabel}`)}
              </span>
            )}
          </span>
          {counts && !small && (
            <span className="mt-1.5 block h-1 max-w-[320px] overflow-hidden rounded-full bg-white/[0.08]" aria-hidden>
              <span className="block h-full rounded-full bg-brand-yellow" style={{ width: `${counts.total > 0 ? (100 * counts.owned) / counts.total : 0}%` }} />
            </span>
          )}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-white/50 transition-transform group-hover:text-white", open && "rotate-180")} aria-hidden />
      </button>
      {open ? <div id={`collection-body-${id}`} className={small ? "mt-1.5" : "mt-2.5"}>{children}</div> : <div className={small ? "mt-1" : "mt-2"}>{preview}</div>}
    </section>
  );
}
