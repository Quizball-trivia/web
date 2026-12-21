"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Swords } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { getSocket } from "@/lib/realtime/socket-client";
import { useRealtimeConnectionHealth } from "@/lib/realtime/connection-health";
import { useFriendRoomHandoffStore } from "@/stores/friendRoomHandoff.store";

/** The room screens follow the pointer themselves; a banner there would repeat them. */
const OWN_SCREENS = /^\/(sala|friend\/room)(\/|$)/;

/**
 * Anywhere on the site, a player whose room match (Kick Off's ranked match) is still running gets one tap back to it:
 * a page left by accident goes on without them and is lost as inactivity. A pointer kept from earlier is never shown
 * on its own word: the server is asked first, and only its answer shows the banner.
 */
export function ActiveRoomBanner({ className }: { className?: string }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const { connected } = useRealtimeConnectionHealth();
  const matchId = useFriendRoomHandoffStore((state) => (state.found && state.found.matchId !== state.sittingOut?.matchId ? state.found.matchId : null));
  const answers = useFriendRoomHandoffStore((state) => state.answers);
  const live = useFriendRoomHandoffStore((state) => state.lastAnswerLive);
  const hidden = !matchId || OWN_SCREENS.test(pathname);
  const [asked, setAsked] = useState<{ matchId: string; answers: number } | null>(null);
  useEffect(() => {
    if (hidden || !connected) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the mark must be taken with the request it belongs to
    setAsked({ matchId, answers: useFriendRoomHandoffStore.getState().answers });
    getSocket().emit("room:pointer");
  }, [hidden, connected, matchId]);
  if (hidden || !live || asked?.matchId !== matchId || answers <= asked.answers) return null;
  return (
    <div className={className} data-active-room>
      <div className="flex items-center gap-3 rounded-2xl border-2 border-brand-blue/70 bg-brand-blue/20 px-4 py-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white"><Swords className="size-4" aria-hidden /></span>
        <p className="min-w-0 flex-1 text-sm font-semibold text-white">{t("appShell.returnToLiveMatch")}</p>
        <Link href={`/sala/${matchId}`} className="shrink-0 rounded-full bg-brand-blue px-4 py-2 text-xs font-black uppercase text-white hover:bg-brand-blue/85">
          {t("appShell.rejoin")}
        </Link>
      </div>
    </div>
  );
}
