"use client";

import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useResetDailyChallengeDev } from "@/lib/queries/dailyChallenges.queries";
import { queryKeys } from "@/lib/queries/queryKeys";
import type { DailyChallengeType } from "@/lib/domain/dailyChallenge";
import { useLocale } from "@/contexts/LocaleContext";

/** Admin-only "play it again" control, restored from the retired daily hub
 *  (PR #488 replaced that page with a redirect and the button went with it).
 *  Clears today's completion so the challenge can be replayed immediately. */
export function DailyDevResetButton({ challengeType, title }: { challengeType: DailyChallengeType; title: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const resetMutation = useResetDailyChallengeDev(challengeType);

  const handleReset = async (event: React.MouseEvent<HTMLButtonElement>) => {
    // The card is a Link; never navigate when the reset is tapped.
    event.preventDefault();
    event.stopPropagation();
    try {
      await resetMutation.mutateAsync();
      await queryClient.invalidateQueries({ queryKey: queryKeys.dailyChallenges.all });
      toast.success(t("dailyGames.hubResetSuccess", { title }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("dailyGames.hubResetError"));
    }
  };

  return (
    <button
      type="button"
      onClick={handleReset}
      disabled={resetMutation.isPending}
      className="absolute right-1.5 top-1.5 z-10 inline-flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 font-poppins text-[8px] font-black uppercase tracking-wide text-white transition-colors hover:bg-black/80 disabled:opacity-50 md:right-2 md:top-2 md:rounded-lg md:px-2 md:py-1 md:text-[10px]"
    >
      <RotateCcw className="size-2.5 md:size-3" />
      {resetMutation.isPending ? "…" : t("dailyGames.hubResetButton")}
    </button>
  );
}
