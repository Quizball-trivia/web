"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { dailyChallengePlayPath } from "@/lib/domain/dailyChallengeSlugs";
import type { DailyChallengeType } from "@/lib/domain/dailyChallenge";
import { useLocale } from "@/contexts/LocaleContext";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { storage, STORAGE_KEYS } from "@/utils/storage";
import { STAT_SNIPER_ROOMS } from "@/features/play/playCards";
import { lazyModal } from "@/components/shared/lazyModal";

const MissingXiModeModal = lazyModal(() => import("@/features/missing-xi/components/MissingXiModeModal").then((m) => m.MissingXiModeModal));
const StatSniperModeModal = lazyModal(() => import("@/features/aproximado/StatSniperModeModal").then((m) => m.StatSniperModeModal));

/** The dialogs a catalog card opens instead of navigating (Missing XI, Stat Sniper). */
export function usePlayCardModals({ completedByType, unlockLabel }: { completedByType: Map<DailyChallengeType, boolean>; unlockLabel: string }) {
  const { locale } = useLocale();
  const isGuest = useIsGuest();
  const router = useRouter();
  const [missingXiOpen, setMissingXiOpen] = useState(false);
  const [statSniperOpen, setStatSniperOpen] = useState(false);
  const openMode = useCallback((slug: string) => {
    if (slug === "lab-missing-xi") setMissingXiOpen(true);
    if (slug === "daily-statSniper") setStatSniperOpen(true);
  }, []);

  const modals = (
    <>
      <MissingXiModeModal
        isOpen={missingXiOpen}
        onOpenChange={setMissingXiOpen}
        onPlaySolo={() => {
          setMissingXiOpen(false);
          // Solo runs on the prototype until the real route ships.
          router.push(dailyChallengePlayPath("missingXi"));
        }}
      />
      {STAT_SNIPER_ROOMS && !isGuest && (
        <StatSniperModeModal
          isOpen={statSniperOpen}
          onOpenChange={setStatSniperOpen}
          completed={completedByType.get("statSniper") ?? false}
          unlockLabel={unlockLabel}
          onPlaySolo={() => { setStatSniperOpen(false); router.push(dailyChallengePlayPath("statSniper")); }}
          onPlayWithFriends={() => {
            setStatSniperOpen(false);
            // App routes read the stored language: keep the room in the language the player is reading.
            storage.set(STORAGE_KEYS.LOCALE, locale);
            router.push("/friend/room/new?room=aproximado");
          }}
        />
      )}
    </>
  );

  return { openMode, modals };
}
