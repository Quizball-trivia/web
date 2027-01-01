"use client";

import { useRouter } from "next/navigation";
import { QuitMatchModal } from "@/components/match/QuitMatchModal";
import { useLocale } from "@/contexts/LocaleContext";
import type { MatchKarma } from "@/features/karma/useMatchKarma";
import { useRoomHost } from "@/features/wordgames/roomHost";
import { useAuthStore } from "@/stores/auth.store";

/**
 * What the X of every online match opens: keep playing, leave for a moment (the match goes on; the Rejoin card on the
 * other pages leads back), or forfeit.
 */
export function LeaveMatchModal({ open, onStay, onForfeit, karma }: { karma?: MatchKarma | null; open: boolean; onStay: () => void; onForfeit: () => void }) {
  const { t } = useLocale();
  const router = useRouter();
  const host = useRoomHost();
  const club = useAuthStore((state) => state.user?.favorite_club ?? null);
  // The window stays clickable while it fades out: a tap after it closed (the match may just have ended) does nothing.
  const act = (run: () => void) => () => {
    if (!open) return;
    onStay();
    run();
  };
  return (
    <QuitMatchModal
      open={open}
      onOpenChange={(next) => { if (!next) onStay(); }}
      // (Nothing on a partner's pages leads back into a match that goes on.)
      onSecondaryConfirm={host ? undefined : act(() => router.push("/play"))}
      onConfirm={act(onForfeit)}
      description={host?.leaveText ?? t("quitMatch.onlineDescription")}
      playerClubId={club}
      karma={karma}
    />
  );
}
