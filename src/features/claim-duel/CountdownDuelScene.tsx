"use client";

import { useMemo, type RefObject } from "react";
import CountdownSetScene from "@/features/daily/stage/CountdownSetScene";
import type { ShowState } from "@/features/stage/set/show";
import { countdownSetView, type CountdownDuelView } from "./countdownDuel.view";
import { stateAs } from "./stageView";

export default function CountdownDuelScene({ state }: { state: RefObject<ShowState<CountdownDuelView>> }) {
  return <CountdownSetScene state={useMemo(() => stateAs(state, countdownSetView), [state])} />;
}
