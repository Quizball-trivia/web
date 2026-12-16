"use client";

/** The daily Countdown and Career Path sets, drawing a match between two players. */

import { useEffect, useMemo, useState, type RefObject } from "react";
import { CareerSetPins } from "@/features/daily/stage/CareerSetPins";
import { CountdownSetPins } from "@/features/daily/stage/CountdownSetPins";
import type { ShowState } from "@/features/stage/set/show";
import { careerSetView, type CareerDuelView } from "./careerDuel.view";
import { countdownSetView, type CountdownDuelView } from "./countdownDuel.view";
import { secondsOn, stateAs } from "./stageView";

interface PinsProps<V> { view: V; order: readonly number[]; state: RefObject<ShowState<V>> }

export function CountdownDuelPins({ view, order, state }: PinsProps<CountdownDuelView>) {
  const [seconds, setSeconds] = useState(0);
  // The giant clock's own second hand: the server's view does not change every second.
  useEffect(() => {
    const id = window.setInterval(() => setSeconds(secondsOn(state.current.clock)), 200);
    return () => window.clearInterval(id);
  }, [state]);
  const seen = useMemo(() => stateAs(state, countdownSetView), [state]);
  if (view.phase === "intro") return null;
  return <CountdownSetPins view={countdownSetView(view, seconds, order)} order={order} state={seen} />;
}

export function CareerDuelPins({ view, order, state }: PinsProps<CareerDuelView>) {
  const seen = useMemo(() => stateAs(state, careerSetView), [state]);
  const shown = useMemo(() => careerSetView(view), [view]);
  if (view.phase === "intro") return null;
  return <CareerSetPins view={shown} order={order} state={seen} />;
}
