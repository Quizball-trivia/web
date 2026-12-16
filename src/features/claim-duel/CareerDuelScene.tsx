"use client";

import { useMemo, type RefObject } from "react";
import CareerSetScene from "@/features/daily/stage/CareerSetScene";
import type { ShowState } from "@/features/stage/set/show";
import { careerSetView, type CareerDuelView } from "./careerDuel.view";
import { stateAs } from "./stageView";

export default function CareerDuelScene({ state }: { state: RefObject<ShowState<CareerDuelView>> }) {
  return <CareerSetScene state={useMemo(() => stateAs(state, careerSetView), [state])} />;
}
