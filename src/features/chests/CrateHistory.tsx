"use client";

import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useQuery } from "@tanstack/react-query";

import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { useLocale } from "@/contexts/LocaleContext";
import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import type { MessageKey } from "@/lib/i18n/messages";
import type { AvatarCustomization } from "@/types/game";
import { RARITY_COLOR } from "./chests";
import { fetchCrateHistory, type CrateItem } from "./crates.api";

export const CRATE_HISTORY_QUERY_KEY = ["store", "crates", "history"] as const;

/** One account's crate receipts (keyed by account, so another account's never show). */
export const useCrateHistory = (account: string | null, enabled: boolean) =>
  useQuery({
    queryKey: [...CRATE_HISTORY_QUERY_KEY, account],
    queryFn: () => fetchCrateHistory(account!, 50),
    enabled: enabled && !!account,
    staleTime: 15_000,
    retry: false,
  });

const coins = (n: number): string => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

/** "Your last opens": the member's own crate receipts, newest first, as the server recorded them. */
export function CrateHistory({ account, open, onClose, crateName, nameOf, owner }: {
  account: string | null;
  open: boolean;
  onClose: () => void;
  crateName: (id: string) => string;
  nameOf: (item: CrateItem) => string;
  owner: AvatarCustomization | null;
}) {
  const { t, locale } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const history = useCrateHistory(account, open);
  const when = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  if (typeof document === "undefined") return null;
  // Keyed by viewer: when another account signs in, the old sheet goes at once instead of playing its exit.
  return createPortal(
    <AnimatePresence key={account ?? "signed-out"}>
      {open && account && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 sm:items-center sm:p-4"
          initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduce ? undefined : { opacity: 0 }} onClick={onClose}>
          <motion.section role="dialog" aria-modal="true" aria-labelledby="crate-history-title"
            className="relative flex max-h-[85vh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[24px] bg-store-card font-poppins text-white sm:rounded-[24px]"
            initial={reduce ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduce ? undefined : { y: 24, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }} onClick={(e) => e.stopPropagation()} data-crate-history>
            <ModalCloseButton onClose={onClose} />
            <h2 id="crate-history-title" className="px-6 pb-3 pr-16 pt-6 text-[20px] font-semibold leading-tight">{t("crates.history.title" as MessageKey)}</h2>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
              {history.isPending ? (
                <div className="space-y-2 px-3 py-2" aria-hidden>
                  {[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-[12px] bg-white/[0.05]" />)}
                </div>
              ) : history.isError ? (
                <p className="px-3 py-6 text-center text-[13px] font-semibold text-white/60">{t("crates.history.failed" as MessageKey)}</p>
              ) : history.data.opens.length === 0 ? (
                <p className="px-3 py-6 text-center text-[13px] font-semibold text-white/60">{t("crates.history.empty" as MessageKey)}</p>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {history.data.opens.map((o) => (
                    <li key={o.requestId} className="flex items-center gap-3 px-3 py-2.5" data-crate-history-row={o.requestId}>
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-white/[0.06]">
                        <span className="absolute inset-1"><ItemThumb entry={o.prize} owner={owner} still /></span>
                        <span className="absolute inset-x-0 bottom-0 h-[2px]" style={{ backgroundColor: RARITY_COLOR[o.prize.rarity] }} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 text-[14px] font-bold">{nameOf(o.prize)}</span>
                        <span className="line-clamp-1 text-[11px] font-semibold text-white/50">
                          <span style={{ color: RARITY_COLOR[o.prize.rarity] }}>{t(`store.rarity.${o.prize.rarity}` as MessageKey)}</span>
                          {" · "}{crateName(o.crateId)}{" · "}{when.format(new Date(o.openedAt))}
                        </span>
                        {o.duplicate && (
                          <span className="block text-[11px] font-semibold text-white/60">
                            {t("crates.history.duplicateBack" as MessageKey, { back: coins(o.coinsBack) })}
                            {o.coinsToDebt > 0 && <>{" · "}{t("crates.history.toDebt" as MessageKey, { debt: coins(o.coinsToDebt) })}</>}
                          </span>
                        )}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold tabular-nums text-white/80">
                        −{coins(o.coinsSpent)}<CoinIcon size={14} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
