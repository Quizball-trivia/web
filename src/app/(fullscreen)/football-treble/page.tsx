import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SEASON_3_ENABLED } from "@/lib/config";
import { TrebleLocalPage } from "@/features/football-board/TrebleLocalPage";

export const metadata: Metadata = { title: "Football Treble · Quizball", robots: { index: false, follow: false } };

/** Football Treble: online table, friend rooms and practice against the computer (Season 3). */
export default function FootballTreblePage() {
  if (!SEASON_3_ENABLED) notFound();
  return <TrebleLocalPage />;
}
