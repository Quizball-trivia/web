"use client";

import type { ReactNode } from "react";
import { useStageSet } from "./stageSet";

/** What the set already shows in big: drawn in the game's own column only while no set is on screen. */
export const OffSet = ({ children }: { children: ReactNode }) => (useStageSet() === null ? children : null);
/** What the column says instead while the set is on screen. */
export const OnSet = ({ children }: { children: ReactNode }) => (useStageSet() === null ? null : children);
