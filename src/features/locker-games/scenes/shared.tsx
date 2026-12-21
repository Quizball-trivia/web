"use client";

import { useCallback, useRef } from "react";

import type { Celebration } from "@/features/zone-match/zoneMatch.celebrations";
import { CELEBRATIONS, celebrationSignature, itemName } from "../items";
import { celebrationRigFrame, type LockerRigApi } from "../LockerRig";

const poppins = { fontFamily: "'Poppins', sans-serif" };

/** The moment a move looks most like itself (Short shows it, Off holds it). */
const PEAK: Record<string, number> = { classic: 0.42, heart: 1.5, aeroplane: 1.6, shaka: 1.4, samba: 1.2, dab: 0.8, zen: 1.9, sky: 1.6, siu: 1.9 };
export const peakTime = (c: Celebration) => Math.min(c.length - 0.2, PEAK[c.id] ?? c.length * 0.45);

/** The move's name with its mark, so a buyer knows it is theirs in every game. */
export function MoveChip({ id, className }: { id: string; className?: string }) {
  const sig = celebrationSignature(id);
  const Icon = sig.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-black/75 py-0.5 pl-1 pr-2 text-[10px] font-black uppercase tracking-wide text-white shadow-lg ${className ?? ""}`} style={poppins}>
      <span className="flex size-4 items-center justify-center rounded-full" style={{ background: sig.accent }}>
        <Icon className="size-2.5 text-black" strokeWidth={3} />
      </span>
      {itemName(CELEBRATIONS, id)}
    </span>
  );
}

/** A rig handle with a stable setter (an inline `onRig` would re-pose the figure on every render). */
export function useRig() {
  const ref = useRef<LockerRigApi | null>(null);
  const set = useCallback((api: LockerRigApi | null) => {
    ref.current = api;
  }, []);
  return [ref, set] as const;
}

/** Poses a figure on the move at `t` (seconds into it), only while it is visible. */
export function poseMove(rig: LockerRigApi | null, c: Celebration, t: number, visible: boolean) {
  if (visible) rig?.apply(celebrationRigFrame(c.frame(Math.max(0, Math.min(c.length, t)))));
}

/** The beat a moment lives in, as the game's own code sets it (a Full move longer than this is cut to its peak). */
export const BEATS = {
  tenableIntro: 3, tenableListEnd: 5,
  dartsIntro: 3, dartsLegEnd: 4,
  raceIntro: 4, raceFinale: 3.5,
  tttHold: 1.8,
  auctionReveal: 4.5,
} as const;
