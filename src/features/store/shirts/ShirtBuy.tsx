"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { usePlayer } from "@/contexts/PlayerContext";
import { useSaveAvatar } from "@/features/profile/useSaveAvatar";
import { maybeOwned } from "@/features/store/maybeOwned";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { ApiError } from "@/lib/api/api";
import { trackCoinItemOpened, trackItemPurchased, trackPurchaseCancelled, trackShirtGoalSet } from "@/lib/analytics/game-events";
import { encodeAvatarCustomization, resolveAvatarCustomization } from "@/lib/avatars";
import { translatePartName } from "@/lib/avatars/partNames";
import { useStoreTest } from "@/lib/experiments/storeTests";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreInventory } from "@/lib/queries/store.queries";
import { purchaseStoreWithCoins } from "@/lib/repositories/store.repo";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { readGoal, writeGoal } from "./goal";
import type { Shirt } from "./shirts";

/** The buy window of a shirt or another look. Bought, it is put on at once. */
export function ShirtBuy({ shirt, coins, place, onClose, onPaid, onBought }: {
  shirt: Shirt;
  coins: number | undefined;
  place: "play" | "result";
  onClose: () => void;
  /** Paid for, not on yet: the balance about to drop says nothing about this shirt any more. */
  onPaid?: () => void;
  /** Theirs, and the window is done. */
  onBought: () => void;
}) {
  const { t, locale } = useLocale();
  const { player } = usePlayer();
  const userId = useAuthStore((s) => s.user?.id);
  const saveAvatar = useSaveAvatar();
  const client = useQueryClient();
  const look: AvatarCustomization = { ...resolveAvatarCustomization(player.avatarCustomization ?? ({ base: player.avatar } as AvatarCustomization)), [shirt.part.slot]: shirt.part.id };
  const name = translatePartName(shirt.part.name, t);
  const [bought, setBought] = useState(false);
  const { data: inventory } = useStoreInventory(Boolean(userId));
  // Also when the answer to the purchase was lost on the way: what is owned is only put on.
  const paid = bought || Boolean(inventory?.items.some((item) => item.slug === shirt.slug));

  useEffect(() => {
    trackCoinItemOpened(shirt.slug, shirt.price, coins, place);
    // Once per window: the balance may refresh while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shirt.slug]);

  // What they own is asked for last: the shirt leaves the list with it, and this window with the shirt.
  const finish = () => {
    void client.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    onBought();
  };
  // The window stays until the shirt is on: Customise, opened in between, would save the old look over it.
  const wear = useMutation({ mutationFn: () => saveAvatar(encodeAvatarCustomization(look), userId), onSuccess: (on) => { if (on) finish(); } });
  const own = () => {
    setBought(true);
    onPaid?.();
    if (userId && readGoal(userId)?.partId === shirt.part.id) writeGoal(userId, null);
    void client.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    wear.mutate();
  };
  const sameUser = () => useAuthStore.getState().user?.id === userId;

  const buy = useMutation({
    // Never more than the price on screen, and never from another account's coins.
    mutationFn: () => purchaseStoreWithCoins({ productSlug: shirt.slug, maxPrice: shirt.price }, userId),
    onSuccess: (result) => {
      if (!sameUser()) return;
      trackItemPurchased(shirt.slug, shirt.slug, result?.receipt?.coinsSpent ?? shirt.price, "coins", place);
      toast.success(t("store.purchaseCompleted"));
      own();
    },
    onError: (error) => {
      if (!sameUser()) return;
      const code = error instanceof ApiError ? (error.data as { code?: unknown } | null)?.code : null;
      // An earlier try went through after all, its answer lost on the way.
      if (code === "already_owned") return own();
      void client.invalidateQueries({ queryKey: queryKeys.store.wallet() });
      if (code === "price_changed") void client.invalidateQueries({ queryKey: queryKeys.store.products() });
      else void client.invalidateQueries({ queryKey: queryKeys.store.inventory() });
      toast.error(t(code === "price_changed" ? "store.priceChanged" : error instanceof ApiError && error.status === 400 ? "profile.notEnoughCoins" : "profile.purchaseFailedRetry"));
    },
  });

  // While the purchase is on its way, or may have gone through unheard, the balance may already be the one after it: the server says.
  const short = !paid && !buy.isPending && !maybeOwned(shirt.slug) && coins !== undefined && coins < shirt.price;
  // Here, too, both halves of the other test meet the difference: with and without "Save for it".
  const canSave = useStoreTest("save_shirt", short && place === "play" ? userId : undefined) === "test";

  // Out of the page's own boxes: a sized container would hold the window inside itself.
  return createPortal(
    <PurchaseConfirmModal open name={name} price={paid ? "" : shirt.price.toLocaleString(locale)} priceInCoins confirmLabel={paid ? t("store.equip") : undefined} previewCustomization={look} fullBody place={place}
      isPending={buy.isPending || wear.isPending} affordable={!short} shortfall={short ? { coins, price: shirt.price, slug: shirt.slug } : undefined}
      onConfirm={() => (paid ? wear.mutate() : buy.mutate())}
      onClose={() => {
        if (paid) return finish();
        if (!short) trackPurchaseCancelled(shirt.slug);
        onClose();
      }}
      after={canSave ? (
        <button type="button" data-shirt-save className="mt-2 flex min-h-[48px] w-full items-center justify-center rounded-[16px] bg-white/10 px-4 font-poppins text-[15px] font-semibold text-white transition-colors hover:bg-white/15"
          onClick={() => {
            if (!userId || coins === undefined) return;
            writeGoal(userId, { partId: shirt.part.id, seenCoins: coins });
            trackShirtGoalSet({ itemSlug: shirt.slug, price: shirt.price, coins, place });
            toast.success(`${t("store.shirt.savingFor")}: ${name}`);
            onClose();
          }}>
          {t("store.shirt.saveFor")}
        </button>
      ) : null} />,
    document.body,
  );
}
