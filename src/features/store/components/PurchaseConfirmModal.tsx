"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Loader2 } from "lucide-react";
import { AvatarPreview } from "@/components/AvatarPreview";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useModalFocus } from "@/features/awards/ceremony/modal";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { CoinIcon } from "./CoinIcon";
import { CoinTopUp } from "@/features/store/coins/CoinTopUp";
import { useLocale } from "@/contexts/LocaleContext";
import type { StorePlace } from "@/lib/analytics/game-events";
import type { AvatarCustomization } from "@/types/game";

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: "0",
  lineHeight: 1,
} as const;

const PURPLE = "#BA02E8";

export interface PurchaseConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending?: boolean;
  /** Item label, e.g. "Pouch" or "Slick Back". */
  name: string;
  /** Display price, e.g. "0.99$" or "500". Pass empty string for owned items (equip flow). */
  price: string;
  /** When true, the price is a coin amount — a coin icon is rendered next to it. */
  priceInCoins?: boolean;
  /** When provided, modal renders an equipped-on-avatar preview (used for avatar parts). */
  previewCustomization?: AvatarCustomization;
  /** Show the preview with shorts, socks and boots (kit purchases). */
  fullBody?: boolean;
  /** Any other picture of the item (a ball skin, a celebration), shown above its name. */
  preview?: ReactNode;
  /** A preview that needs room (a stadium to look round in): a broader window. */
  wide?: boolean;
  /** Confirm button label override (e.g. "Equip" when item is already owned). */
  confirmLabel?: string;
  /**
   * When false, the user can't afford the item — Cancel/Confirm are replaced
   * by a single disabled "Need more" button (modal stays preview-only).
   */
  affordable?: boolean;
  /** The balance and price behind an unaffordable item: says how many coins are missing and offers them, in place of the dead button. */
  shortfall?: { coins: number; price: number; slug?: string };
  /** Where the window stands, for the records. */
  place?: StorePlace;
  /** Another way on, under the buttons. */
  after?: ReactNode;
}

export function PurchaseConfirmModal({
  open,
  onClose,
  onConfirm,
  isPending,
  name,
  price,
  priceInCoins = false,
  previewCustomization,
  fullBody = false,
  preview,
  wide = false,
  confirmLabel,
  affordable = true,
  shortfall,
  place = "store",
  after,
}: PurchaseConfirmModalProps) {
  const { t } = useLocale();
  const hidePrice = !price.trim();
  const dialog = useRef<HTMLDivElement>(null);
  useModalFocus(dialog, open);
  const close = useRef<(() => void) | null>(null);
  useEffect(() => {
    close.current = isPending ? null : onClose;
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  // While the purchase is on its way the balance may already be the one after it.
  const tooDear = !affordable && !isPending;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => {
            if (!isPending) onClose();
          }}
        >
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={name}
            tabIndex={-1}
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            // Season 3 previews can be tall (a bundle): the dialog scrolls inside a short screen. Flag off: as before.
            className={`relative w-full outline-none ${wide ? "max-w-[680px]" : "max-w-[420px]"} rounded-[24px] border-[3px] border-store-accent bg-store-card p-6${SEASON_3_ENABLED ? " max-h-[calc(100dvh-2rem)] overflow-y-auto" : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            <ModalCloseButton
              onClose={() => {
                if (!isPending) onClose();
              }}
            />
            {/* Avatar preview (when applicable) */}
            {previewCustomization && (
              <div className="mb-5 flex justify-center">
                <div className={`flex items-center justify-center ${fullBody ? "h-[220px] w-[142px]" : "h-[142px] w-[142px]"}`}>
                  <AvatarPreview customization={previewCustomization} width={fullBody ? 106 : 130} fullBody={fullBody} />
                </div>
              </div>
            )}

            {/* Below the close button's row, so a wide preview (a bundle) never runs under it. */}
            {preview && <div className={`mb-5 flex justify-center ${wide ? "mt-11" : "mt-10"}`}>{preview}</div>}

            {/* Item name */}
            <div
              className="text-center text-[24px] uppercase text-white"
              style={poppins}
            >
              {name}
            </div>

            {/* Price (hidden in equip flow) */}
            {!hidePrice && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <span
                  className="text-[10px] uppercase tracking-[0.04em] text-white/55"
                  style={poppins}
                >
                  {t('profile.purchase.price')}
                </span>
                <span
                  className="text-[28px] tabular-nums text-white"
                  style={poppins}
                >
                  {price}
                </span>
                {priceInCoins && <CoinIcon size={28} />}
              </div>
            )}

            {/* Buttons */}
            {tooDear && SEASON_3_ENABLED && shortfall && shortfall.price > shortfall.coins ? (
              <div className="mt-5">
                <CoinTopUp short={shortfall.price - shortfall.coins} coins={shortfall.coins} itemSlug={shortfall.slug} place={place} onLeave={onClose} />
              </div>
            ) : tooDear ? (
              <div className="mt-6">
                <button
                  type="button"
                  disabled
                  className="flex h-[48px] w-full items-center justify-center rounded-[16px] text-[14px] uppercase opacity-50"
                  style={{ ...poppins, backgroundColor: PURPLE, color: "#FFFFFF" }}
                >
                  {t('store.needMoreCoins')}
                </button>
              </div>
            ) : (
            <div className="mt-6">
              <button
                type="button"
                disabled={isPending}
                onClick={onConfirm}
                className="flex h-[48px] w-full items-center justify-center gap-2 rounded-[16px] text-[14px] uppercase transition-transform active:translate-y-[1px] disabled:opacity-60"
                style={{ ...poppins, backgroundColor: PURPLE, color: "#FFFFFF" }}
              >
                {isPending && <Loader2 className="size-4 animate-spin" />}
                {isPending ? t('profile.purchase.processing') : (confirmLabel ?? t('profile.purchase.confirm'))}
              </button>
            </div>
            )}
            {after}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

