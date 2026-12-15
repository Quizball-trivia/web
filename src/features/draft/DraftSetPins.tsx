"use client";

/**
 * Football Draft on the show set: the reels on the big screen, and both teams filling their pitches as they sign. The
 * players themselves are the 3D side's toy figures (DraftSetScene); their ratings, names and the free places are here.
 */

import { useEffect, useRef, useState, type RefObject } from "react";
import { motion } from "motion/react";
import { SetPin } from "@/features/stage/set/SetPin";
import { useStageSet, type StageSetLayout } from "@/features/stage/set/stageSet";
import type { ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { cn } from "@/lib/utils";
import type { DraftRoomView } from "./draft.room";
import { FORMATIONS, effective, type Slot } from "./draft.rules";

export const DRAFT_LAYOUT: StageSetLayout = {
  spots: [{ x: -4.5, z: -2.9 }, { x: 4.5, z: -2.9 }],
  frame: { x: 0, y: 1.5, z: 0.4, w: 13.7, h: 10.2, tilt: 0.46 },
  share: 0.46,
};

/** Each team's pitch on the grass: yours is the big one. `size` scales its figures. */
export const DRAFT_PITCHES = [
  { x: -2.15, z: 2.1, w: 7, d: 7.4, size: 1 },
  { x: 3.85, z: 0.9, w: 4, d: 5.2, size: 0.62 },
] as const;

/** A place in the formation, on its team's pitch (the attack is far from the camera). */
export function slotPoint(team: number, slot: Slot): { x: number; z: number } {
  const p = DRAFT_PITCHES[team];
  return { x: p.x + (slot.x / 100 - 0.5) * p.w * 0.94, z: p.z + (slot.y / 100 - 0.5) * p.d };
}

const surname = (name: string) => name.split(" ").slice(1).join(" ") || name;
const ROLL_MS = 900;

/** The two reels: they roll for a moment on every new spin and stop on the club and the season. */
function Reels({ club, season, league }: { club: string; season: string; league: string }) {
  const [tick, setTick] = useState<number | null>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const t = performance.now() - t0;
      setTick(t >= ROLL_MS ? null : Math.floor(t / 60));
      if (t >= ROLL_MS) window.clearInterval(id);
    }, 60);
    return () => { window.clearInterval(id); setTick(null); };
  }, [club, season]);
  const rolling = tick !== null;
  const year = 1995 + (((tick ?? 0) * 7) % 30);
  return (
    <div data-set-reels className="flex w-[430px] items-stretch gap-2 rounded-[26px] border-4 border-white/15 bg-slate-950/95 p-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.55)]">
      <motion.div key={rolling ? "rolling" : club} initial={rolling ? false : { scale: 1.14 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 460, damping: 16 }} className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-[18px] bg-brand-blue px-3 py-3 text-center text-white">
        <span className={cn("max-w-full break-words font-poppins font-black leading-tight", rolling && "blur-[2px]", club.length > 16 ? "text-[24px]" : "text-[31px]")}>{rolling ? ["— — —", "▲ ▲ ▲", "● ● ●"][tick % 3] : club}</span>
        <span className="text-[14px] font-bold text-white/75">{league}</span>
      </motion.div>
      <div className="flex w-[136px] items-center justify-center rounded-[18px] bg-brand-yellow font-poppins text-[29px] font-black tabular-nums text-black"><span className={rolling ? "blur-[2px]" : undefined}>{rolling ? `${year}/${String((year + 1) % 100).padStart(2, "0")}` : season}</span></div>
    </div>
  );
}

export function DraftSetPins({ view, order, state }: { view: DraftRoomView; order: readonly number[]; state: RefObject<ShowState<DraftRoomView>> }) {
  const link = useStageSet();
  const slots = FORMATIONS[view.formation];
  const hidden = view.variant === "knowledge";
  const mine = view.phase === "picking" && view.activeSeat === view.you;
  const target = useRef<HTMLDivElement>(null);
  // The place picked lives in the board; its ring here follows it without a render of the board's making.
  useEffect(() => {
    let on = true;
    const id = window.setInterval(() => {
      if (!on || !target.current) return;
      const picked = link?.local.get("target") ?? null;
      target.current.parentElement?.parentElement?.querySelectorAll<HTMLElement>("[data-draft-slot]").forEach((el) => { el.dataset.picked = el.dataset.draftSlot === picked ? "yes" : "no"; });
    }, 120);
    return () => { on = false; window.clearInterval(id); };
  }, [link]);
  useEffect(() => stageBurst(1.4), [view]);
  return (
    <>
      <SetPin width={5.3} at={(_, out) => { out.x = 0; out.y = 5.5; out.z = -3; return state.current.view.phase === "picking"; }}>
        <div ref={target}>{view.spin && <Reels club={view.spin.club} season={view.spin.season} league={view.league.name} />}</div>
      </SetPin>
      {order.slice(0, 2).flatMap((seat, team) => slots.map((slot, i) => {
        const pick = view.picks[seat]?.[i] ?? null;
        const at = slotPoint(team, slot);
        const size = DRAFT_PITCHES[team].size;
        const rating = pick ? effective(pick) : 0;
        if (!pick && team !== 0) return null;
        return (
          <SetPin key={`${team}-${slot.id}`} width={(pick ? 1.5 : 1.02) * size} className={!pick && mine ? "pointer-events-auto" : undefined} at={(_, out) => { out.x = at.x; out.y = pick ? 0.12 : 0.3; out.z = at.z + (pick ? 0.42 * size : 0); return true; }}>
            {pick ? (
              <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.25 }} className="flex w-[104px] flex-col items-center">
                <span className={cn("rounded-full border-2 border-white px-2.5 font-poppins text-[22px] font-black leading-[1.25] tabular-nums shadow-lg", hidden ? "bg-brand-green text-white" : pick.academy ? "bg-slate-500 text-white" : rating >= 85 ? "bg-brand-yellow text-black" : rating >= 75 ? "bg-brand-green text-white" : "bg-brand-blue text-white")}>{hidden ? "✓" : rating}</span>
                {team === 0 && !pick.academy && <span className="mt-0.5 max-w-full truncate rounded-full bg-black/75 px-2 text-[15px] font-bold leading-snug text-white">{surname(pick.player.name)}</span>}
              </motion.div>
            ) : (
              <button type="button" disabled={!mine} data-draft-slot={slot.id} onClick={() => link?.onTap?.(slot.id)} aria-label={slot.label}
                className="flex size-[72px] items-center justify-center rounded-full border-[3px] border-dashed border-white/80 bg-black/35 font-poppins text-[21px] font-black text-white transition-transform enabled:hover:scale-110 data-[picked=yes]:scale-125 data-[picked=yes]:border-solid data-[picked=yes]:border-brand-yellow data-[picked=yes]:bg-brand-yellow/30 data-[picked=yes]:text-brand-yellow">{slot.label}</button>
            )}
          </SetPin>
        );
      }))}
    </>
  );
}
