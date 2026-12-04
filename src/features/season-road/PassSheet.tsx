"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Loader2, X } from "lucide-react";

import { useFlairCopy } from "@/features/flair/copy";
import { cn } from "@/lib/utils";
import { ChevronIcon, TickIcon } from "./art/RoadArt";
import { fill, useRoadCopy } from "./copy";
import { PASS_ITEMS } from "./pass";
import { usePassCopy } from "./passCopy";
import type { RoadItemId } from "./road";
import { RewardFit, itemName } from "./RoadRewardArt";
import { TICKET_STRIPES } from "./SeasonRoadBanners";

const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 800, letterSpacing: "0", lineHeight: 1 } as const;
const NAVY = "#0E1B3D";
const CREAM = "#F2EAD3";

/** Items with motion of their own (titles and the badge are still pictures). */
const MOVES: ReadonlySet<RoadItemId> = new Set(PASS_ITEMS.map((r) => r.item.id).filter((id) => !["season-regular", "halfway-hero", "road-finisher", "road-badge"].includes(id)));

/** Notches where the cream stub tears off, like the Premium band's ticket. `--stub` is the stub's height. */
const STUB_NOTCHES =
  "[mask:radial-gradient(circle_10px_at_0_calc(100%-var(--stub)),transparent_98%,#000_100%)_left/51%_100%_no-repeat,radial-gradient(circle_10px_at_100%_calc(100%-var(--stub)),transparent_98%,#000_100%)_right/51%_100%_no-repeat]";

/**
 * The Season Pass buy window (owner 12-04: the ticket look with the spotlight layout): the Premium ticket opened up, one
 * item big and moving, every item as a picker beside it, and the cream stub as the pay strip.
 */
export function PassSheet({ open, price, reached, busy, onClose, onConfirm }: { open: boolean; price: string; reached: number; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, busy, onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] flex items-end justify-center bg-black/85 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className={cn("relative flex max-h-[92vh] w-full max-w-[880px] flex-col overflow-hidden rounded-t-[20px] [--stub:calc(88px+env(safe-area-inset-bottom))] sm:rounded-[20px] sm:[--stub:88px]", STUB_NOTCHES)}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            data-pass-sheet
          >
            <SheetContent price={price} reached={reached} busy={busy} onClose={onClose} onConfirm={onConfirm} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function SheetContent({ price, reached, busy, onClose, onConfirm }: { price: string; reached: number; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  const { copy } = usePassCopy();
  const { copy: road } = useRoadCopy();
  const { copy: flair } = useFlairCopy();
  const reduce = useReducedMotion();
  const rows = PASS_ITEMS.map(({ level, item }) => ({ level, item, owned: level <= reached, name: itemName(item.id, road, flair), moves: !reduce && MOVES.has(item.id) }));
  const ownedCount = rows.filter((r) => r.owned).length;
  // Opens on the first item still to unlock: that is what the price buys.
  const [pick, setPick] = useState<RoadItemId>(() => (rows.find((r) => !r.owned) ?? rows[rows.length - 1]).item.id);
  const row = rows.find((r) => r.item.id === pick) ?? rows[0];
  return (
    <>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-3 top-3 z-20 grid size-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <X className="size-4" strokeWidth={2.5} />
      </button>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto sm:flex-row" style={{ backgroundColor: NAVY, backgroundImage: TICKET_STRIPES }}>
        <div className="flex shrink-0 flex-col px-5 pb-4 pt-5 sm:w-[44%] sm:border-r sm:border-white/10 sm:p-7">
          <p className="font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
            {copy.name} · <span className="text-brand-yellow">{copy.premium}</span>
          </p>
          <div className="relative mx-auto mt-3 aspect-[4/3] w-full max-w-[240px] sm:my-auto sm:max-w-none" data-pass-spotlight={row.item.id}>
            <RewardFit key={row.item.id} reward={{ kind: "item", item: row.item }} playing={row.moves ? true : undefined} className="size-full" />
          </div>
          <div className="mt-3 flex items-end justify-between gap-3">
            <p className="text-[18px] uppercase leading-tight text-white sm:text-[22px]" style={HEAD}>{row.name}</p>
            <span className={cn("inline-flex shrink-0 items-center gap-1 pb-0.5 font-poppins text-[12px] font-semibold tabular-nums", row.owned ? "text-brand-yellow" : "text-white/60")}>
              {row.owned && <TickIcon className="size-2.5" />}
              {row.owned ? copy.owned : fill(copy.freeAt, { n: row.level })}
            </span>
          </div>
        </div>
        <div className="flex flex-col px-5 pb-5 pt-2 sm:min-w-0 sm:flex-1 sm:p-7">
          <h2 className="pr-10 text-[18px] uppercase leading-tight text-white sm:text-[22px]" style={HEAD}>{fill(copy.sheetTitle, { n: rows.length })}</h2>
          <p className="mt-1.5 font-poppins text-[12px] font-semibold text-white/55">
            {ownedCount > 0 ? fill(copy.ownedSplit, { owned: ownedCount, left: rows.length - ownedCount }) : fill(copy.included, { n: rows.length })}
          </p>
          <ul className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-4" data-pass-sheet-items>
            {rows.map((r) => (
              <li key={r.item.id}>
                <button
                  type="button"
                  onClick={() => setPick(r.item.id)}
                  aria-label={r.name}
                  aria-pressed={r.item.id === pick}
                  className={cn("relative block aspect-square w-full rounded-[12px] bg-white/[0.03] p-1 ring-inset transition-shadow", r.item.id === pick ? "ring-2 ring-brand-yellow" : "ring-1 ring-white/10 hover:ring-white/30")}
                  data-pass-sheet-item={r.item.id}
                >
                  <RewardFit reward={{ kind: "item", item: r.item }} className={cn("size-full", r.owned && r.item.id !== pick && "opacity-60")} />
                  {r.owned && <TickIcon className="absolute right-1.5 top-1.5 size-2.5 text-brand-yellow" />}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-poppins text-[11px] font-medium text-white/45">{copy.keeps}</p>
        </div>
      </div>
      <div className="relative flex h-[var(--stub)] shrink-0 items-center justify-between gap-4 px-5 pb-[env(safe-area-inset-bottom)] sm:px-7 sm:pb-0" style={{ backgroundColor: CREAM, color: NAVY }}>
        <span className="absolute inset-x-4 top-0 border-t-2 border-dashed border-[#0E1B3D]/30" aria-hidden />
        <span className="flex flex-col">
          <span className="font-poppins text-[9px] font-bold uppercase tracking-[0.2em] text-[#0E1B3D]/55">{copy.premium}</span>
          <span className="mt-1 text-[28px]" style={HEAD}>{price}</span>
        </span>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full px-6 font-poppins text-[13px] font-bold uppercase tracking-[0.08em] transition-colors hover:bg-brand-blue disabled:opacity-60"
          style={{ backgroundColor: NAVY, color: CREAM }}
          data-pass-buy
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {copy.unlock}
          <ChevronIcon dir="right" className="size-3.5" />
        </button>
      </div>
    </>
  );
}
