"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { ConfirmSheet, errorCode, readStandard, usePurchaseReturn, type Pending } from "@/features/store/coins/CoinsSection";
import { countryName, formatUsd, startRealMoneyCheckout, type RealMoneyOffer } from "@/features/store/coins/realMoney";
import { RarityDot } from "@/features/store/rarity";
import { cn } from "@/lib/utils";
import { PassArt } from "./art/PassArt";
import { fill } from "./copy";
import { PASS_ITEMS, PASS_VALUE_COINS, passHighlights } from "./pass";
import { usePassCopy } from "./passCopy";
import { RewardFit } from "./RoadRewardArt";
import { PASS_DEV, PLACEHOLDER_PRICE_CENTS, setPassMoments, usePassMoments, useSeasonPass } from "./usePass";

const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 700, letterSpacing: "0", lineHeight: 1 } as const;

/** Opens the Season Pass sheet from anywhere on the page (the panel, a locked tile's hero, `?pass=buy`). */
export const openPassSheet = () => setPassMoments({ sheet: Date.now() });

function Highlights({ size, className }: { size: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {passHighlights(3).map(({ level, item }) => (
        <span key={item.id} className={cn("relative shrink-0 rounded-[10px] bg-white/[0.05] ring-1 ring-white/10", size)} data-pass-highlight={level}>
          <RewardFit reward={{ kind: "item", item }} className="absolute inset-1.5" />
          {item.rarity && (
            <span className="absolute right-1 top-1">
              <RarityDot rarity={item.rarity} inline />
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

/**
 * The Road's Season Pass band, under the season title. Locked: the card, what it unlocks (count, store value, the three
 * showpieces) and one gold call to action. Owned: the gold card and "all unlocked"; the free track carries on below.
 */
export function PassPanel({ className }: { className?: string }) {
  const { copy, locale } = usePassCopy();
  const pass = useSeasonPass();
  if (pass.state === "unavailable" || pass.loading) return null;
  const n = PASS_ITEMS.length;
  const owned = pass.state === "owned";
  if (owned) {
    return (
      <div className={cn("relative flex items-center gap-4 overflow-hidden rounded-[16px] bg-road-night px-4 py-3.5 ring-1 ring-brand-yellow/40 sm:px-5", className)} data-pass-panel="owned">
        <PassArt owned className="w-[44px] shrink-0 -rotate-6 sm:w-[52px]" />
        <div className="min-w-0 flex-1">
          <p className="font-poppins text-[10px] font-bold uppercase tracking-[0.18em] text-brand-yellow">{copy.tag}</p>
          <p className="mt-1.5 text-[17px] uppercase text-white sm:text-[20px]" style={HEAD}>{copy.active}</p>
          <p className="mt-1.5 font-poppins text-[12px] font-medium text-white/60">{fill(copy.activeLine, { n })} · {copy.freeTrackLine}</p>
        </div>
      </div>
    );
  }
  if (pass.state === "refunded") {
    return (
      <p className={cn("rounded-[14px] bg-white/[0.04] px-4 py-3 font-poppins text-[12px] font-medium text-white/60", className)} data-pass-panel="refunded">
        {copy.refunded}
      </p>
    );
  }
  return (
    <div
      className={cn("relative overflow-hidden rounded-[16px] bg-road-night ring-1 ring-white/10", className)}
      style={{ backgroundImage: "repeating-linear-gradient(135deg, rgba(255,255,255,0.03) 0 1px, transparent 1px 7px)" }}
      data-pass-panel="locked"
    >
      <span className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-brand-yellow to-transparent" aria-hidden />
      <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-6 sm:py-5">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <PassArt owned={false} className="w-[56px] shrink-0 -rotate-6 drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)] sm:w-[68px]" />
          <div className="min-w-0">
            <p className="font-poppins text-[10px] font-bold uppercase tracking-[0.18em] text-brand-yellow">{copy.name}<span className="hidden sm:inline"> · {copy.tag}</span></p>
            <p className="mt-2 text-[18px] uppercase leading-tight text-white sm:text-[22px]" style={HEAD}>{fill(copy.unlockAll, { n })}</p>
            <p className="mt-1.5 font-poppins text-[12px] font-medium text-white/55">{fill(copy.worth, { coins: PASS_VALUE_COINS.toLocaleString(locale) })}</p>
          </div>
        </div>
        <Highlights size="size-[52px] sm:size-[60px]" className="hidden md:flex" />
        <div className="flex flex-col gap-3">
          <Highlights size="size-[52px]" className="md:hidden" />
          <button
            type="button"
            onClick={openPassSheet}
            className="h-11 w-full shrink-0 rounded-full sm:w-auto bg-brand-yellow px-5 font-poppins text-[13px] font-bold uppercase tracking-[0.06em] text-road-ink transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-road-night"
            data-pass-get
          >
            {copy.get} · {formatUsd(pass.priceCents, locale)}
          </button>
        </div>
      </div>
    </div>
  );
}

/** A dev preview's stand-in offer (no server pass, or a forced state): paying is simulated. */
function mockOffer(): RealMoneyOffer {
  const quote = { v: 2, kind: "season_pass", productSlug: "s3_season_pass", productId: "00000000-0000-0000-0000-000000000000", tier: "standard", priceCents: PLACEHOLDER_PRICE_CENTS, currency: "usd", coins: 0, choice: null, items: [], converted: [], totalCoins: 0 };
  return { slug: "s3_season_pass", quote, quoteHash: "dev", standardPriceCents: PLACEHOLDER_PRICE_CENTS, storeValue: null, storeValueCents: null, limit: "season", claimed: false, claimRefunded: false, choices: null, contents: [] } as unknown as RealMoneyOffer;
}

/** What the sheet lists: every reward the pass unlocks, then one line on what stays with the Road level. */
function SheetBody() {
  const { copy, locale } = usePassCopy();
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between">
        <span className="font-poppins text-[11px] font-bold uppercase tracking-[0.08em] text-white/55">{copy.youGet}</span>
        <span className="font-poppins text-[11px] font-semibold text-brand-yellow">{fill(copy.worth, { coins: PASS_VALUE_COINS.toLocaleString(locale) })}</span>
      </div>
      <ul className="mt-2.5 grid grid-cols-5 gap-1.5 sm:gap-2" data-pass-sheet-items>
        {PASS_ITEMS.map(({ level, item }) => (
          <li key={item.id} className="relative aspect-square rounded-[10px] bg-white/[0.05] ring-1 ring-white/10">
            <RewardFit reward={{ kind: "item", item }} className="absolute inset-1.5 bottom-3.5" />
            <span className="absolute inset-x-0 bottom-0.5 text-center font-poppins text-[9px] font-semibold tabular-nums text-white/45">{fill(copy.level, { n: level })}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 font-poppins text-[12px] font-medium text-white/55">{copy.keeps}</p>
    </div>
  );
}

/**
 * The pass's checkout on the Road page: the store's confirm sheet (same quote, same Stripe Checkout, no fine print),
 * the return from Stripe (waits for the payment, then plays the unlock), and, in dev, a simulated purchase.
 */
export function PassCheckout() {
  const { t } = useLocale();
  const { copy, locale } = usePassCopy();
  const pass = useSeasonPass();
  const moments = usePassMoments();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const back = usePurchaseReturn();
  const mock = PASS_DEV && (pass.forced || !pass.offer);
  const offer = pass.offer ?? (mock ? mockOffer() : null);

  const linked = params?.get("pass") === "buy" || (PASS_DEV && params?.get("state") === "buy");
  const linkOpened = useRef(false);
  useEffect(() => {
    if (!linked || linkOpened.current || pass.loading) return;
    linkOpened.current = true;
    openPassSheet();
  }, [linked, pass.loading]);

  const open = moments.sheet !== null;
  useEffect(() => {
    if (!open) return;
    if (!signedIn && !mock) {
      toast.message(t("store.rm.signInToBuy"));
      setPassMoments({ sheet: null });
    } else if (pass.state === "owned" && !mock) setPassMoments({ sheet: null });
  }, [open, signedIn, mock, pass.state, t]);

  const pending = useMemo<Pending | null>(
    () => (open && offer ? { kind: "pass", offer, art: <PassArt owned={false} className="w-[84px] -rotate-6" />, title: copy.name, body: <SheetBody />, cta: copy.get } : null),
    [open, offer, copy.name, copy.get],
  );

  const close = () => setPassMoments({ sheet: null });
  const confirm = async () => {
    if (!offer || busy) return;
    if (mock) {
      close();
      setPassMoments({ forced: "owned", unlock: Date.now() });
      return;
    }
    setBusy(true);
    try {
      const { url } = await startRealMoneyCheckout({ productSlug: offer.slug, quoteHash: offer.quoteHash, standard: readStandard(), locale });
      window.location.assign(url);
    } catch (error) {
      setBusy(false);
      const code = errorCode(error);
      if (code === "price_changed") toast.error(t("store.rm.changed"));
      else if (code === "already_owned") toast.message(copy.allYours);
      else if (code === "already_claimed") toast.error(t("store.rm.claimedError"));
      else if (code === "CONFLICT") toast.error(t("store.rm.checkoutOpen"));
      else toast.error(t("store.rm.startFailed"));
      close();
    }
  };

  const purchase = back.purchase;
  const passReturn = purchase?.quote.kind === "season_pass";
  const { clear } = back;
  useEffect(() => {
    if (!back.sessionId || !purchase) return;
    if (purchase.status === "completed" && passReturn) {
      setPassMoments({ unlock: Date.now() });
      clear();
    } else if (purchase.voided) {
      toast.message(purchase.voided.reason === "tier_mismatch" ? t("store.rm.voidedTier", { country: countryName(purchase.voided.cardCountry, locale) || "?" }) : t("store.rm.failed"));
      clear();
    } else if (purchase.status === "refunded") {
      toast.message(copy.refunded);
      clear();
    }
  }, [back.sessionId, purchase, passReturn, clear, t, locale, copy.refunded]);

  return (
    <>
      <ConfirmSheet pending={pending} onClose={close} onConfirm={() => void confirm()} busy={busy} choice={null} setChoice={() => undefined} />
      {back.sessionId && !(purchase?.status === "completed") && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-x-4 bottom-24 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-[16px] bg-road-night px-4 py-3 ring-1 ring-brand-yellow/40 md:bottom-8" role="status" data-pass-processing>
          <PassArt owned={false} className="w-[22px] shrink-0 animate-pulse" />
          <span className="font-poppins text-[13px] font-medium text-white/85">{back.slow ? t("store.rm.processingSlow") : copy.processing}</span>
        </div>,
        document.body,
      )}
    </>
  );
}
