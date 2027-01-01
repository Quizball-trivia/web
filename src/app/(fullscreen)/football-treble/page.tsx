import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SEASON_3_ENABLED } from "@/lib/config";
import { TreblePage } from "@/features/football-board/TreblePage";
import { isRoomGameEnabled } from "@/lib/lobby/lobbyModes";

export const metadata: Metadata = { title: "Football Treble · Quizball", robots: { index: false, follow: false } };

/** Football Treble: online table and friend rooms (Season 3). While the room-game kill switch has it off, its links lead to the Play page. */
export default function FootballTreblePage() {
  if (!SEASON_3_ENABLED) notFound();
  if (!isRoomGameEnabled("football_treble")) redirect("/play");
  return <TreblePage />;
}
