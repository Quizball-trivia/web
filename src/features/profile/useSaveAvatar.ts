"use client";

import { toast } from "sonner";
import { usePlayer } from "@/contexts/PlayerContext";
import { useLocale } from "@/contexts/LocaleContext";
import { updateMe } from "@/lib/api/endpoints";
import { decodeAvatarCustomization } from "@/lib/avatars";
import { useAuthStore } from "@/stores/auth.store";

/** Saves the avatar chosen in the avatar picker to the account and the live player, with the profile's toasts. */
export function useSaveAvatar() {
  const { t } = useLocale();
  const { updateStats } = usePlayer();
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);

  return async (avatarUrl: string, owner?: string): Promise<boolean> => {
    const ownerId = owner ?? useAuthStore.getState().user?.id;
    // A save that finishes after a switch to another account belongs to the old one: nothing is applied or announced.
    const switched = () => useAuthStore.getState().user?.id !== ownerId;
    try {
      const avatarCustomization = decodeAvatarCustomization(avatarUrl);
      const updated = await updateMe({ avatar_url: null, avatar_customization: avatarCustomization ?? null }, undefined, ownerId);
      if (switched() || (updated.id && updated.id !== ownerId)) return false;
      updateStats({ avatarCustomization: avatarCustomization ?? undefined });
      const authUser = useAuthStore.getState().user;
      if (authUser) {
        setAuthenticated({
          ...authUser,
          avatar_url: updated.avatar_url,
          avatar_customization: updated.avatar_customization ?? avatarCustomization,
        });
      }
      toast.success(t("profile.avatarUpdated"));
      return true;
    } catch (error) {
      if (switched()) return false;
      toast.error(t("profile.avatarUpdateFailed"), {
        description: error instanceof Error ? error.message : t("profile.pleaseTryAgain"),
      });
      return false;
    }
  };
}
