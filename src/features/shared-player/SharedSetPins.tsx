"use client";

/** Played for Both on the show set: the two crests drop onto it, and come together when someone names the player. */

import { useEffect, useRef, type RefObject } from "react";
import { motion } from "motion/react";
import { SetPin } from "@/features/stage/set/SetPin";
import { backOut, drop } from "@/features/stage/set/fx.ease";
import { SHOW, jolt, type ShowState } from "@/features/stage/set/show";
import { stageBurst } from "@/features/stage/stageExtras";
import { ClubCrest } from "@/features/wordgames/ClubTile";
import { cn } from "@/lib/utils";
import type { SharedPlayerView } from "./sharedPlayer.view";

/** When the crests fell and when they came together (performance.now()/1000); the 3D side reads it too. */
export const crestClock = { fall: -100, join: -100, open: false, joined: false };
export const FALL_S = 0.85;
const APART = 1.62;

/** A crest's distance from the middle. */
export const crestX = (now: number, reduced: boolean) => {
  if (!crestClock.joined) return APART;
  return APART - 0.52 * (reduced ? 1 : backOut((now - crestClock.join) / 0.45));
};

export function SharedSetPins({ view, order, state }: { view: SharedPlayerView; order: readonly number[]; state: RefObject<ShowState<SharedPlayerView>> }) {
  const clubs = view.clubs;
  const joined = view.reveal !== null && view.reveal.round === view.round && (view.phase === "reveal" || view.phase === "over");
  const key = clubs ? `${view.round}` : null;
  const seen = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const now = performance.now() / 1000;
    if (key !== seen.current) { crestClock.fall = seen.current === undefined ? -100 : now; seen.current = key; }
    // (On every run: a replayed effect clears it on the way out.)
    crestClock.open = key !== null;
    if (joined !== crestClock.joined) { crestClock.joined = joined; crestClock.join = now; }
    stageBurst(1.6);
  }, [key, joined]);
  useEffect(() => () => { Object.assign(crestClock, { fall: -100, join: -100, open: false, joined: false }); }, []);
  const winner = view.reveal?.winners.length === 1 ? view.reveal.winners[0] : null;
  const answer = view.reveal ? (winner !== null ? view.reveal.answers[winner] : view.reveal.answers.find((a) => a !== null)) ?? view.reveal.examples[0] ?? "" : "";
  return (
    <>
      {[0, 1].map((i) => {
        const club = clubs?.[i] ?? null;
        const side = i === 0 ? -1 : 1;
        return (
          <SetPin key={i} width={2.5} at={(now, out) => {
            const s = state.current;
            const t = (now - crestClock.fall - i * 0.14) / FALL_S;
            const k = !club || s.reduced ? 1 : drop(t);
            if (club && t < 0 && !s.reduced) return false;
            out.x = SHOW.x + side * crestX(now, s.reduced) + (s.reduced ? 0 : jolt(now, s.hits));
            out.y = SHOW.y + 0.35 + (1 - k) * 7;
            out.z = SHOW.z + 0.1;
            out.roll = crestClock.joined ? -side * 0.1 : 0;
            return true;
          }}>
            <div data-set-club={club?.key} className={cn("flex size-[200px] items-center justify-center rounded-[44px] border-[7px] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.5)]", club ? "border-brand-yellow bg-white" : "border-white/25 bg-slate-900")}>
              {club ? <ClubCrest club={club} className="size-full" /> : <span className="font-poppins text-[120px] font-black leading-none text-white/40">?</span>}
            </div>
          </SetPin>
        );
      })}
      {joined && answer && (
        <SetPin width={5.2} at={(_, out) => { out.x = SHOW.x; out.y = 2.35; out.z = SHOW.z + 0.9; return true; }}>
          <motion.div initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 18, delay: 0.2 }} className="flex w-[420px] justify-center">
            <span data-set-answer className={cn("max-w-full rounded-2xl border-4 border-white/40 px-5 py-2 text-center font-poppins text-[34px] font-black uppercase leading-tight text-white shadow-2xl", winner === null ? "bg-slate-600" : order.indexOf(winner) === 0 ? "bg-brand-green" : "bg-brand-blue")}>{answer}</span>
          </motion.div>
        </SetPin>
      )}
    </>
  );
}
