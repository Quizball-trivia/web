"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { BoardIntro } from "./parts/BoardIntro";

/** The online table's seats. */
const SEATS = 4;

/** Football Treble's page: Play online (a table of four) or Play with friends (a room). */
export function TreblePage() {
  const { locale } = useLocale();
  const router = useRouter();
  const principal = useRealtimePrincipal();
  return (
    <BoardIntro locale={locale} seats={SEATS} onStart={() => router.push("/online/football-treble")} onBack={() => router.push("/play")}
      online={{ onFriends: () => router.push("/friend/room/new?room=football_treble"), guest: principal.kind === "guest" || principal.kind === "none" }} />
  );
}
