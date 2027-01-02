"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import { GUEST_LOBBIES_ENABLED } from "@/lib/config";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { BoardIntro } from "./parts/BoardIntro";

/** The online table's seats. */
const SEATS = 4;

/** Football Treble's page: Play online (a table of four) or Play with friends (a room). */
export function TreblePage() {
  const { locale } = useLocale();
  const router = useRouter();
  const principal = useRealtimePrincipal();
  const guest = principal.kind === "guest" || principal.kind === "none";
  // Where guests may not play in rooms, both ways ask them to sign in first.
  const open = (path: string) => router.push(guest && !GUEST_LOBBIES_ENABLED ? "/play?signin=1&signup=1&next=%2Fplay" : path);
  return (
    <BoardIntro locale={locale} seats={SEATS} onStart={() => open("/online/football-treble")} onBack={() => router.push("/play")}
      online={{ onFriends: () => open("/friend/room/new?room=football_treble"), guest }} />
  );
}
