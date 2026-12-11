"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";

import { openPassSheet } from "./PassPanel";
import { useRoad, useRoadFixture } from "./useRoad";
import { setPassMoments, usePassMoments } from "./usePass";

/** Item levels the dev Road has reached. */
function useReachedItemLevels(): number[] {
  const { road } = useRoad();
  return road ? road.itemLevels.filter((l) => l <= road.level) : [];
}

/**
 * /dev only (English, never shipped; needs the dev Road fixture): watch the Season Pass states without paying. In the URL:
 *   ?state=locked     the Road for a non-buyer          ?state=unlocked   the Road with the pass
 *   ?state=buy        the buy sheet (paying is simulated, then the unlock plays)
 *   ?state=unlocked&replay=1   the unlock moment and the tile cascade
 *   ?state=levelup&replay=1    the free player's unlock for the last reward reached
 */
export function PassDevUrl() {
  const params = useSearchParams();
  const dev = useRoadFixture();
  const reached = useReachedItemLevels();
  const last = reached[reached.length - 1];
  const done = useRef<string | null>(null);
  const state = params?.get("state") ?? null;
  const replay = params?.get("replay") === "1";
  useEffect(() => {
    if (!dev || !state) return;
    const key = `${state}|${replay}`;
    if (done.current === key) return;
    done.current = key;
    if (state === "locked") setPassMoments({ forced: "locked" });
    else if (state === "unlocked") setPassMoments(replay ? { forced: "owned", unlock: Date.now() } : { forced: "owned" });
    else if (state === "buy") {
      setPassMoments({ forced: "locked" });
      openPassSheet();
    } else if (state === "levelup") {
      setPassMoments({ forced: "locked", ...(replay && last ? { levelUp: { levels: [last], at: Date.now() } } : {}) });
    }
  }, [dev, state, replay, last]);
  return null;
}

/** The dev panel's pass row: force a state, replay a moment. */
export function PassDevControls() {
  const { forced } = usePassMoments();
  const dev = useRoadFixture();
  const reached = useReachedItemLevels();
  if (!dev) return null;
  const btn = "rounded-full bg-white/[0.08] px-2.5 py-1 hover:bg-white/[0.16]";
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5" data-pass-dev>
      <span className="mr-1 font-semibold text-white">Season Pass: {forced ?? "server"}</span>
      <button type="button" className={btn} onClick={() => setPassMoments({ forced: null })}>Server</button>
      <button type="button" className={btn} onClick={() => setPassMoments({ forced: "locked" })}>Locked</button>
      <button type="button" className={btn} onClick={() => setPassMoments({ forced: "owned" })}>Owned</button>
      <button type="button" className={btn} onClick={() => { setPassMoments({ forced: "locked" }); openPassSheet(); }}>Buy sheet</button>
      <button type="button" className={btn} onClick={() => setPassMoments({ forced: "owned", unlock: Date.now() })}>Replay unlock</button>
      <button type="button" className={btn} onClick={() => setPassMoments({ forced: "owned", cascade: Date.now() })}>Replay cascade</button>
      <button
        type="button"
        className={btn}
        disabled={reached.length === 0}
        onClick={() => setPassMoments({ levelUp: { levels: [reached[reached.length - 1]!], at: Date.now() } })}
      >
        Replay level-up
      </button>
    </div>
  );
}
