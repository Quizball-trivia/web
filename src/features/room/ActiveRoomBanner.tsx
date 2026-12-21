"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Swords } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { getSocket } from "@/lib/realtime/socket-client";
import { useRealtimeConnectionHealth } from "@/lib/realtime/connection-health";
import { peekGuestToken } from "@/lib/guest/guestSession";
import { ensureGuestPrincipal, useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useAuthStore } from "@/stores/auth.store";
import { remembersRoomMatch, useFriendRoomHandoffStore } from "@/stores/friendRoomHandoff.store";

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
 * Anywhere on the site, a player whose room match (Kick Off's ranked match) is still running gets one tap back to it:
 * a page left by accident goes on without them and is lost as inactivity. A pointer kept from earlier is never shown
 * on its own word: the server is asked first, and only its answer shows the banner.
 */
export function ActiveRoomBanner({ className }: { className?: string }) {
  const { t, locale } = useLocale();
  const pathname = usePathname();
  const { connected } = useRealtimeConnectionHealth();
  const owner = useRealtimePrincipal().userId;
  const authStatus = useAuthStore((state) => state.status);
  const matchId = useFriendRoomHandoffStore((state) => (state.found && state.found.matchId !== state.sittingOut?.matchId ? state.found.matchId : null));
  const answers = useFriendRoomHandoffStore((state) => state.answers);
  const confirmed = useFriendRoomHandoffStore((state) => (state.lastAnswerLive ? state.lastAnswerMatchId : null));
  const ownScreen = OWN_SCREENS.test(pathname);
  const reachable = Boolean(owner && connected && !ownScreen);
  // The answer count when this connection last asked; none while nothing has been asked on it.
  const [askedAt, setAskedAt] = useState<number | null>(null);

  // Guests resolve their identity on game and room pages only; one who was in a match gets it back here too.
  useEffect(() => {
    if (owner || ownScreen || authStatus !== "anonymous") return;
    // Only an existing guest: a visitor (or a member who signed out) never becomes one for this.
    const resolve = () => { if (peekGuestToken() && remembersRoomMatch()) void ensureGuestPrincipal(locale); };
    return repeatWhileOpen(resolve, () => false);
  }, [owner, ownScreen, authStatus, locale]);

  // A reopened tab knows no match yet, only that there was one: it asks too, in case the connect's own answer is lost.
  useEffect(() => {
    if (!reachable || (!matchId && !remembersRoomMatch())) return;
    const mark = useFriendRoomHandoffStore.getState().answers;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the mark must be taken with the request it belongs to
    setAskedAt(mark);
    const stop = repeatWhileOpen(() => getSocket().emit("room:pointer"), () => useFriendRoomHandoffStore.getState().answers > mark);
    return () => { stop(); setAskedAt(null); };
  }, [reachable, matchId, owner]);

  if (!reachable || !matchId || confirmed !== matchId || askedAt === null || answers <= askedAt) return null;
  return (
    <div className={className} data-active-room>
      <div className="flex items-center gap-3 rounded-2xl border-2 border-brand-blue/70 bg-brand-blue/20 px-3 py-3 sm:px-4">
        <span className="hidden size-9 shrink-0 min-[400px]:flex items-center justify-center rounded-full bg-brand-blue text-white"><Swords className="size-4" aria-hidden /></span>
        <p className="min-w-0 flex-1 text-sm font-semibold text-white">{t("appShell.returnToLiveMatch")}</p>
        <Link href={`/sala/${matchId}`} className="shrink-0 rounded-full bg-brand-blue px-4 py-2 text-xs font-black uppercase text-white hover:bg-brand-blue/85">
          {t("appShell.rejoin")}
        </Link>
      </div>
    </div>
  );
}
