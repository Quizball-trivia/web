"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { animate as tween, useAnimate, useReducedMotion } from "motion/react";

import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { TICKET_STRIPES } from "@/features/season-road/SeasonRoadBanners";
import type { AvatarCustomization } from "@/types/game";
import { cn } from "@/lib/utils";
import { useShowingMoment } from "@/stores/moment.store";
import { RARITY_COLOR, SPECIAL, fillerItem, type ReelTile } from "./chests";
import { SpecialMark } from "./SpecialTile";
import { CrateArt } from "./CrateArt";
import type { Crate, CrateItem } from "./crates.api";

const TILE = 132;
const GAP = 8;
const COUNT = 54;
const WIN_AT = 46;
const SPIN_S = 6.2;
/** The reel's night backdrop (#070D1F), as RGB channels so it takes an alpha. */
const NIGHT = "7 13 31";

/**
 * The spin (owner 12-04, "same spinning kind of animation"): a strip of items slides past a centre marker and slows
 * onto the prize. The strip is filled with honest draws at the published odds (no planted near-misses); the prize
 * tile is the real result.
 */
export function CrateReel({ crate, title, prize, nameOf, owner, skipLabel, specialLabel, onDone }: {
  crate: Crate;
  title: string;
  prize: CrateItem;
  nameOf: (item: CrateItem) => string;
  owner: AvatarCustomization | null;
  skipLabel: string;
  specialLabel: string;
  onDone: () => void;
}) {
  useShowingMoment("moment");
  const reduce = useReducedMotion() ?? false;
  const [scope, animate] = useAnimate();
  const [stopped, setStopped] = useState(false);
  const [lid, setLid] = useState(0);
  useEffect(() => {
    const c = tween(0, 1, { duration: reduce ? 0 : 0.45, ease: "easeOut", onUpdate: setLid });
    return () => c.stop();
  }, [reduce]);
  const frame = useRef<HTMLDivElement>(null);
  const strip = useMemo(() => {
    // A legendary prize lands on the secret tier's ★ tile; the reveal says which item it was.
    const won: ReelTile = prize.rarity === "legendary" ? SPECIAL : prize;
    const out: ReelTile[] = [];
    for (let i = 0; i < COUNT; i++) out.push(i === WIN_AT ? won : fillerItem(crate) ?? won);
    return out;
  }, [crate, prize]);

  useEffect(() => {
    const width = frame.current?.clientWidth ?? 800;
    // Land somewhere inside the prize tile, not always dead centre.
    const jitter = (Math.random() - 0.5) * TILE * 0.6;
    const end = -(WIN_AT * (TILE + GAP) + TILE / 2 - width / 2 + jitter);
    const run = animate(scope.current, { x: end }, reduce ? { duration: 0 } : { duration: SPIN_S, ease: [0.1, 0.7, 0.12, 1] });
    void run.then(() => setStopped(true));
    return () => run.stop();
  }, [animate, scope, reduce]);

  useEffect(() => {
    if (!stopped) return;
    const t = setTimeout(onDone, reduce ? 300 : 900);
    return () => clearTimeout(t);
  }, [stopped, onDone, reduce]);

  const skip = () => {
    const width = frame.current?.clientWidth ?? 800;
    void animate(scope.current, { x: -(WIN_AT * (TILE + GAP) + TILE / 2 - width / 2) }, { duration: 0.25, ease: "easeOut" });
    setStopped(true);
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[110] flex flex-col items-center justify-center font-poppins text-white" style={{ backgroundColor: `rgb(${NIGHT} / 0.95)`, backgroundImage: TICKET_STRIPES }} role="dialog" aria-modal="true" aria-label={title} data-crate-reel>
      <CrateArt id={crate.id} lidOpen={lid} className="mb-3 w-28" />
      <div className="mb-6 text-[12px] font-bold uppercase tracking-[0.24em] text-white/60">{title}</div>
      <div ref={frame} className="relative w-full max-w-[1100px] overflow-hidden py-3">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24" style={{ backgroundImage: `linear-gradient(to right, rgb(${NIGHT}), transparent)` }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24" style={{ backgroundImage: `linear-gradient(to left, rgb(${NIGHT}), transparent)` }} />
        {/* Centre marker */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-[3px] -translate-x-1/2 bg-brand-yellow" />
        <div className="pointer-events-none absolute left-1/2 top-0 z-20 size-0 -translate-x-1/2 border-x-[9px] border-t-[11px] border-x-transparent border-t-brand-yellow" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 size-0 -translate-x-1/2 border-x-[9px] border-b-[11px] border-x-transparent border-b-brand-yellow" />
        <div ref={scope} className="flex will-change-transform" style={{ gap: GAP }}>
          {strip.map((c, i) => {
            const color = RARITY_COLOR[c === SPECIAL ? "legendary" : c.rarity];
            const win = stopped && i === WIN_AT;
            return (
              <div key={i} className={cn("relative shrink-0 overflow-hidden rounded-[12px] bg-white/[0.06] transition-[box-shadow,opacity] duration-300", stopped && !win && "opacity-35")}
                style={{ width: TILE, height: TILE + 18, boxShadow: win ? `inset 0 0 0 3px ${color}` : undefined }} data-reel-tile={i === WIN_AT ? "prize" : undefined}>
                <div className="absolute inset-x-2 top-2 h-[104px]">{c === SPECIAL ? <SpecialMark className="size-full text-[34px]" /> : <ItemThumb entry={c} owner={owner} still />}</div>
                <div className="absolute inset-x-0 bottom-0 h-[30px] px-2 pt-1.5 text-center text-[10px] font-bold leading-tight text-white/80"><span className="line-clamp-1">{c === SPECIAL ? specialLabel : nameOf(c)}</span></div>
                <div className="absolute inset-x-0 bottom-0 h-[4px]" style={{ backgroundColor: color }} />
              </div>
            );
          })}
        </div>
      </div>
      {!stopped && (
        <button type="button" onClick={skip} autoFocus
          className="mt-8 h-10 rounded-full bg-white/10 px-5 text-[12px] font-bold uppercase tracking-wide text-white/80 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60" data-crate-skip>
          {skipLabel}
        </button>
      )}
    </div>,
    document.body,
  );
}
