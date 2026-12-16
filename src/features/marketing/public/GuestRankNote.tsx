"use client";

import { useRankedOpen } from "@/features/online-kit/useRankState";

/** The Kick Off queue can run unrated while its Season 3 ranking switch is off. */
export function GuestRankNote({ fallback, provisional }: { fallback: string; provisional: string }) {
  return <>{useRankedOpen("zone_match") ? provisional : fallback}</>;
}
