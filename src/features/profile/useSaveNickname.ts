"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePlayer } from "@/contexts/PlayerContext";
import { useLocale } from "@/contexts/LocaleContext";
import { ApiError } from "@/lib/api/api";
import { getMe, updateMe } from "@/lib/api/endpoints";
import { isAccountMismatch } from "@/lib/auth/expectedUser";
import { trackNicknameChanged } from "@/lib/analytics/game-events";
import { formatCooldownDate, getNicknameCooldown, getNicknameRejection, type NicknameRejection } from "@/lib/api/nicknameErrors";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useAuthStore } from "@/stores/auth.store";
import type { User } from "@/lib/types";

/**
 * Renames the signed-in player, with the profile's toasts: the profile page and the Play hero share it. Rejects when the
 * server refuses, so an open editor keeps what was typed.
 */
// Renames from the hero and the profile run one at a time, so the last response to land is the last one asked for.
let renameQueue: Promise<unknown> = Promise.resolve();

export function useSaveNickname() {
  const { t, locale } = useLocale();
  const { updateStats } = usePlayer();
  const queryClient = useQueryClient();
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);

  // Every rejection used to collapse into one "failed to update" toast, leaving
  // the user unsure whether to pick another name, wait, or retry.
  const describe = (rejection: NicknameRejection | null, error: unknown): string => {
    switch (rejection) {
      case "taken":
        return t("profile.nicknameTaken");
      case "recently_released":
        return t("profile.nicknameRecentlyReleased");
      case "prohibited_content":
        return t("profile.nicknameProhibited");
      case "empty":
        return t("profile.nicknameEmpty");
      case "cooldown": {
        const nextAvailableAt = getNicknameCooldown(error)?.nextAvailableAt;
        return nextAvailableAt
          ? t("profileScreen.nicknameCooldownUntil", { date: formatCooldownDate(new Date(nextAvailableAt), locale) })
          : t("profileScreen.nicknameNoChangesLeft");
      }
      default:
        return t("profile.pleaseTryAgain");
    }
  };

  return (name: string): Promise<void> => {
    // The account that asked, fixed now: a queued rename never runs for whoever is signed in once its turn comes.
    const ownerId = useAuthStore.getState().user?.id;
    const run = renameQueue.then(() => rename(name, ownerId));
    renameQueue = run.catch(() => undefined);
    return run;
  };

  async function rename(name: string, ownerId: string | undefined): Promise<void> {
    if (!ownerId || useAuthStore.getState().user?.id !== ownerId) throw new Error("account changed");
    // Bound to the account for the whole request: a switch mid-flight aborts it, and the server refuses it if the
    // session that signs it (a refresh-and-retry included) is someone else's, so it never spends another account's rename.
    const controller = new AbortController();
    const unsubscribe = useAuthStore.subscribe((state) => {
      if (state.user?.id !== ownerId) controller.abort();
    });
    const switched = () => controller.signal.aborted || useAuthStore.getState().user?.id !== ownerId;
    // Only the name and its quota, onto the user as it is now: a save of something else (the avatar) that finished
    // meanwhile is kept, and the decremented quota locks the editor on the last change.
    const applyName = (fresh: Pick<User, "id" | "nickname" | "nickname_changes_remaining" | "nickname_changes_total" | "nickname_next_change_at">) => {
      const latest = useAuthStore.getState().user;
      if (!latest || latest.id !== ownerId || (fresh.id && fresh.id !== ownerId)) return false;
      setAuthenticated({
        ...latest,
        nickname: fresh.nickname,
        nickname_changes_remaining: fresh.nickname_changes_remaining,
        nickname_changes_total: fresh.nickname_changes_total,
        nickname_next_change_at: fresh.nickname_next_change_at,
      });
      return true;
    };
    try {
      const updated = await updateMe({ nickname: name }, controller.signal, ownerId);
      if (switched() || !applyName(updated)) return;
      updateStats({ username: name });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.publicProfile(ownerId) });
      try {
        trackNicknameChanged();
      } catch (analyticsError) {
        console.error("Analytics tracking failed", analyticsError);
      }
      toast.success(t("profile.nicknameUpdated"));
    } catch (error) {
      if (switched() || accountMismatch(error)) throw error;
      const rejection = getNicknameRejection(error);
      if (rejection === "cooldown") {
        // Pull the authoritative quota so the editor switches to the locked
        // state instead of still offering an edit the server keeps rejecting.
        void getMe()
          .then((fresh) => applyName(fresh))
          .catch(() => undefined);
      }
      toast.error(t("profile.nicknameUpdateFailed"), { description: describe(rejection, error) });
      throw error;
    } finally {
      unsubscribe();
    }
  }
}

function accountMismatch(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  const data = error.data as { code?: string; error?: { code?: string } } | null;
  return isAccountMismatch(error.status, data?.code ?? data?.error?.code ?? null);
}
