"use client";

import { useRouter } from "next/navigation";
import { WlLiveSimFlow } from "@/features/weekend-league/live/WlLiveSimFlow";

const DEMO_CHECKIN_MS = 8_000;

/**
 * Weekend League demo: one game of the live-game simulator with its invented
 * walkthrough questions (one per round type), so investors see what the event feels like.
 */
export function DemoWeekendLeague() {
  const router = useRouter();

  return (
    <WlLiveSimFlow
      onExit={() => router.push("/demos")}
      games={1}
      showControls={false}
      checkInWindowMs={DEMO_CHECKIN_MS}
    />
  );
}
