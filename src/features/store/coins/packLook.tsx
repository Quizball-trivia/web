"use client";

import { createContext, useContext } from "react";

import type { ChestTier } from "./realMoney";

/** A bundle's colours, and for the Fan Kit what is printed on its pack: the club's crest and the country's flag. */
export interface PackLook {
  main: string;
  deep: string;
  floor: string;
  band: string;
  edge: string;
  /** Under the bundle's name on the card: "Boca Juniors × Argentina". */
  subtitle?: string;
  crest?: string | null;
  /** Flag code (CountryFlag). */
  flag?: string | null;
}

/** The Fan Kit is dressed per player: whoever draws its card or opening provides the look. Other bundles ignore it. */
export const PackLookContext = createContext<PackLook | null>(null);

export function usePackLook(tier: ChestTier): PackLook | null {
  const look = useContext(PackLookContext);
  return tier === "fan_kit" ? look : null;
}
