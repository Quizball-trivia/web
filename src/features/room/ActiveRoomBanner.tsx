"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { getSocket } from "@/lib/realtime/socket-client";
import { useRealtimeConnectionHealth } from "@/lib/realtime/connection-health";
import { peekGuestToken } from "@/lib/guest/guestSession";
import { ensureGuestPrincipal, useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useAuthStore } from "@/stores/auth.store";
import { remembersRoomMatch, useFriendRoomHandoffStore } from "@/stores/friendRoomHandoff.store";
import { remembersLiveMatch } from "@/stores/liveMatchHint";
import { RejoinCard } from "./RejoinCard";

/** The room screens follow the pointer themselves; a banner there would repeat them. */
const OWN_SCREENS = /^\/(sala|friend\/room)(\/|$)/;
const ASK_RETRY_MS = 5_000;
const ASK_TRIES = 4;

/** Runs `ask` now and a few more times, until `done` or the returned stop. */
function repeatWhileOpen(ask: () => void, done: () => boolean): () => void {
  let tries = 1;
  ask();
  const timer = window.setInterval(() => {
    if (tries >= ASK_TRIES || done()) {
      window.clearInterval(timer);
      return;
    }
    tries += 1;
    ask();
  }, ASK_RETRY_MS);
  return () => window.clearInterval(timer);
}

/**
 * Anywhere on the site, a player whose room match (Kick Off, every online game, a friend room) is still running gets one tap back:
 * a page left by accident goes on without them and is lost as inactivity. A pointer kept from earlier is never shown
 * on its own word: the server is asked first, and only its answer shows the banner.
 */
export function ActiveRoomBanner({ className }: { className?: string }) {
  const { t, locale } = useLocale();
  const pathname = usePathname();
  const { connected } = useRealtimeConnectionHealth();
  const owner = useRealtimePrincipal().userId;
  const authStatus = useAuthStore((state) => state.status);
  const matchId = useFriendRoomHandoffStore((state) => state.live?.matchId ?? null);
  const answers = useFriendRoomHandoffStore((state) => state.answers);
  const confirmed = useFriendRoomHandoffStore((state) => (state.lastAnswerLive ? state.lastAnswerMatchId : null));
  const ownScreen = OWN_SCREENS.test(pathname);
  const reachable = Boolean(owner && connected && !ownScreen);
  // Who is connected here, and how many answers there were before: only a later one vouches for a match.
  const [since, setSince] = useState<{ owner: string; answers: number } | null>(null);
  const answered = since !== null && since.owner === owner && answers > since.answers;

  // Guests resolve their identity on game and room pages only; one who was in a match (of any game: this banner is
  // everywhere the others are) gets it back here too.
  useEffect(() => {
    if (owner || ownScreen || authStatus !== "anonymous") return;
    // Only an existing guest: a visitor (or a member who signed out) never becomes one for this.
    const resolve = () => { if (peekGuestToken() && (remembersRoomMatch() || remembersLiveMatch())) void ensureGuestPrincipal(locale); };
    return repeatWhileOpen(resolve, () => false);
  }, [owner, ownScreen, authStatus, locale]);

  useEffect(() => {
    if (!reachable || !owner) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the mark belongs to the moment this connection starts
    setSince({ owner, answers: useFriendRoomHandoffStore.getState().answers });
    return () => setSince(null);
  }, [reachable, owner]);

  // A reopened tab knows no match yet, only that there was one: it asks too, in case the connect's own answer is lost.
  useEffect(() => {
    if (!since || (!matchId && !remembersRoomMatch())) return;
    const now = useFriendRoomHandoffStore.getState();
    // The answer that named this match is enough; it is not asked for twice.
    if (matchId && now.answers > since.answers && now.lastAnswerLive && now.lastAnswerMatchId === matchId) return;
    return repeatWhileOpen(() => getSocket().emit("room:pointer"), () => useFriendRoomHandoffStore.getState().answers > now.answers);
  }, [since, matchId]);

  if (!reachable || !matchId || !answered || confirmed !== matchId) return null;
  return <RejoinCard className={className} href={`/sala/${matchId}`} title={t("appShell.returnToLiveMatch")} action={t("appShell.rejoin")} />;
}
