"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { errorCode, readStandard, usePurchaseReturn } from "@/features/store/coins/CoinsSection";
import { countryName, formatUsd, startRealMoneyCheckout, type RealMoneyOffer } from "@/features/store/coins/realMoney";
import { cn } from "@/lib/utils";
import { ChevronIcon } from "./art/RoadArt";
import { fill } from "./copy";
import type { RoadItemId } from "./road";
import type { RoadModel } from "./model";
import { usePassCopy } from "./passCopy";
import { PassShowcase } from "./PassShowcase";
import { PassSheet } from "./PassSheet";
import { RewardFit } from "./RoadRewardArt";
import { TICKET_STRIPES } from "./SeasonRoadBanners";
import { ROAD_QUERY_KEY, accountChanged, useRoad } from "./useRoad";
import { PLACEHOLDER_PRICE_CENTS, setPassMoments, usePassMoments, useSeasonPass } from "./usePass";

const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 800, letterSpacing: "0", lineHeight: 1 } as const;

/** A taste of the rest under the headline (the fan shows three cards): ball, tifo, celebration, stadium, balls. */
const STRIP: readonly RoadItemId[] = ["road-ball", "road-tifo-live", "road-celebration-live", "road-stadium", "season3-road", "road-celebration"];

/** Opens the Season Pass sheet from anywhere on the page (the panel, a locked tile's hero, `?pass=buy`). */
export const openPassSheet = () => {
  const auth = useAuthStore.getState();
  setPassMoments({ sheet: { at: Date.now(), owner: auth.status === "authenticated" ? auth.user?.id ?? null : null } });
};

/**
 * The Season Pass's Premium band, under the level header. The picture is the contents (PassShowcase: the real skins
 * standing on the band's floor line), no lock art. Locked: what Premium is and one yellow action; owned: a slim
 * "Premium active" line, the free track carries on below.
 */
export function PassPanel({ className }: { className?: string }) {
  const { copy, locale } = usePassCopy();
  const pass = useSeasonPass();
  const { road } = useRoad();
  if (!road || road.passItems.length === 0 || pass.state === "unavailable" || pass.loading) return null;
  const n = road.passItems.length;
  if (pass.state === "refunded") {
    return (
      <p className={cn("rounded-[14px] bg-white/[0.04] px-4 py-3 font-poppins text-[12px] font-medium text-white/60", className)} data-pass-panel="refunded">
        {copy.refunded}
      </p>
    );
  }
  if (pass.state === "owned") {
    return (
      <div className={cn("flex items-end gap-4 overflow-hidden rounded-[14px] bg-[#0E1B3D] pl-2 pr-4 pt-2", className)} style={{ backgroundImage: TICKET_STRIPES }} data-pass-panel="owned">
        <PassShowcase layout="compact" className="w-[84px] shrink-0 sm:w-[96px]" />
        <div className="min-w-0 flex-1 self-center pb-2">
          <p className="font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-white/70">{copy.name}</p>
          <p className="mt-1.5 text-[16px] uppercase text-brand-yellow sm:text-[18px]" style={HEAD}>{copy.active}</p>
          <p className="mt-1 font-poppins text-[12px] font-medium text-white/80">{fill(copy.activeLine, { n })}</p>
        </div>
      </div>
    );
  }
  return <LockedBand road={road} price={formatUsd(pass.priceCents, locale)} className={className} />;
}

/**
 * The Premium offer as a matchday ticket, like the Season Pass ticket above it (owner 12-03: no "Get Premium" pill): the
 * price sits on the cream stub behind a perforation, and the whole stub is the button. The stub is the right end on a
 * wide screen and the bottom strip on a phone; `--stub` is its width / height.
 */
const TICKET_NOTCHES =
  "[mask:radial-gradient(circle_8px_at_0_calc(100%-var(--stub)),transparent_98%,#000_100%)_left/51%_100%_no-repeat,radial-gradient(circle_8px_at_100%_calc(100%-var(--stub)),transparent_98%,#000_100%)_right/51%_100%_no-repeat] " +
  "sm:[mask:radial-gradient(circle_8px_at_calc(100%-var(--stub))_0,transparent_98%,#000_100%)_top/100%_51%_no-repeat,radial-gradient(circle_8px_at_calc(100%-var(--stub))_100%,transparent_98%,#000_100%)_bottom/100%_51%_no-repeat]";

function PriceStub({ price }: { price: string }) {
  const { copy } = usePassCopy();
  return (
    <button
      type="button"
      onClick={openPassSheet}
      className="group/stub relative flex h-[var(--stub)] shrink-0 items-center justify-between gap-3 bg-[#F2EAD3] px-5 text-[#0E1B3D] transition-colors hover:bg-[#F8F1DE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-blue sm:h-auto sm:w-[var(--stub)] sm:flex-col sm:justify-center sm:gap-2.5 sm:px-4"
      data-pass-get
    >
      <span className="absolute inset-x-3 top-0 border-t-2 border-dashed border-[#0E1B3D]/30 sm:inset-x-auto sm:inset-y-3 sm:left-0 sm:border-l-2 sm:border-t-0" aria-hidden />
      <span className="flex flex-col items-start sm:items-center">
        <span className="font-poppins text-[9px] font-bold uppercase tracking-[0.2em] text-[#0E1B3D]/55">{copy.premium}</span>
        <span className="text-[24px] leading-none sm:mt-1 sm:text-[32px]" style={HEAD}>{price}</span>
      </span>
      <span className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0E1B3D] pl-4 pr-3 font-poppins text-[12px] font-bold uppercase tracking-[0.08em] text-[#F2EAD3] transition-colors group-hover/stub:bg-brand-blue">
        {copy.unlock}
        <ChevronIcon dir="right" className="size-3.5 transition-transform group-hover/stub:translate-x-0.5" />
      </span>
    </button>
  );
}

function LockedBand({ road, price, className }: { road: RoadModel; price: string; className?: string }) {
  const { copy } = usePassCopy();
  const n = road.passItems.length;
  const strip = STRIP.flatMap((id) => road.passItems.filter((r) => r.entry.server.key === id).map((r) => ({ id, reward: r.entry.reward })));
  return (
    <div className={cn("relative flex flex-col overflow-hidden rounded-[14px] [--stub:68px] sm:flex-row sm:[--stub:210px]", TICKET_NOTCHES, className)} data-pass-panel="locked">
      <div className="relative grid min-w-0 flex-1 grid-cols-[132px_minmax(0,1fr)] items-end gap-x-3 bg-[#0E1B3D] px-3 pt-3 sm:grid-cols-[300px_minmax(0,1fr)] sm:gap-x-6 sm:px-5 sm:py-3" style={{ backgroundImage: TICKET_STRIPES }}>
        <PassShowcase layout="trio" className="w-full sm:hidden" />
        <PassShowcase layout="lineup" className="hidden w-full sm:block" />
        <div className="self-center pb-3 sm:pb-2">
          <p className="font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
            {copy.name} · <span className="text-brand-yellow">{copy.premium}</span>
          </p>
          <p className="mt-2 text-[19px] uppercase leading-[1.05] text-white sm:text-[24px]" style={HEAD}>
            <span className="sm:hidden">{fill(copy.headlineShort, { n })}</span>
            <span className="hidden sm:inline">{fill(copy.headline, { n })}</span>
          </p>
          <p className="mt-2 font-poppins text-[12px] font-medium text-white/65 sm:text-[13px]">
            <span className="sm:hidden">{copy.orFreeShort}</span>
            <span className="hidden sm:inline">{copy.orFree}</span>
          </p>
          <ul className="mt-3 flex items-center gap-1.5 sm:gap-2" aria-hidden>
            {strip.map(({ id, reward }, i) => (
              <li key={id} className={cn("size-8 shrink-0 rounded-[10px] bg-white/[0.07] p-1 ring-1 ring-inset ring-white/10 sm:size-10", i >= 4 && "hidden sm:block")}>
                <RewardFit reward={reward} className="size-full" />
              </li>
            ))}
            {/* The rest beyond the strip and the three cards in the picture. */}
            {n - Math.min(4, strip.length) - 3 > 0 && (
              <li className="pl-1 font-poppins text-[12px] font-semibold text-white/70">
                <span className="sm:hidden">+{n - Math.min(4, strip.length) - 3}</span>
                <span className="hidden sm:inline">+{Math.max(0, n - strip.length - 3)}</span>
              </li>
            )}
          </ul>
        </div>
      </div>
      <PriceStub price={price} />
    </div>
  );
}

/** A /dev preview's stand-in offer: paying is simulated. */
function mockOffer(): RealMoneyOffer {
  const quote = { v: 2, kind: "season_pass", productSlug: "s3_season_pass", productId: "00000000-0000-0000-0000-000000000000", tier: "standard", priceCents: PLACEHOLDER_PRICE_CENTS, currency: "usd", coins: 0, choice: null, items: [], converted: [], totalCoins: 0 };
  return { slug: "s3_season_pass", quote, quoteHash: "dev", standardPriceCents: PLACEHOLDER_PRICE_CENTS, storeValue: null, storeValueCents: null, limit: "season", claimed: false, claimRefunded: false, choices: null, contents: [] } as unknown as RealMoneyOffer;
}

/**
 * The pass's checkout on the Road page: its own buy window (PassSheet; the store's quote and Stripe Checkout),
 * the return from Stripe (waits for the payment, then plays the unlock), and, in dev, a simulated purchase.
 */
export function PassCheckout() {
  const { t } = useLocale();
  const { copy, locale } = usePassCopy();
  const pass = useSeasonPass();
  const moments = usePassMoments();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const viewer = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const back = usePurchaseReturn();
  const queryClient = useQueryClient();
  const { road } = useRoad();
  const mock = pass.dev;
  const offer = mock ? mockOffer() : pass.offer;

  const linked = params?.get("pass") === "buy" || (mock && params?.get("state") === "buy");
  const linkOpened = useRef(false);
  useEffect(() => {
    if (!linked || linkOpened.current || pass.loading) return;
    linkOpened.current = true;
    // The link opens the sheet once. It leaves this history entry before the sheet opens, synchronously (a router
    // navigation could still be pending when the player leaves), so a remount or a return to it, maybe as another
    // account, never opens it again. The state is passed as null on purpose: Next's replaceState wrapper then keeps its
    // own state and brings useSearchParams in step; handing back history.state (Next's own marker) would skip that.
    if (params?.get("pass") === "buy") {
      const url = new URL(window.location.href);
      url.searchParams.delete("pass");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
    openPassSheet();
  }, [linked, pass.loading, params]);

  // The sheet is bought for the account that opened it (kept in the shared state, which outlives this page): under any
  // other account it is closed, and checkout names that account.
  const sheet = moments.sheet;
  const owner = sheet?.owner ?? null;
  const foreign = sheet !== null && !mock && owner !== (viewer ?? null);
  const open = sheet !== null && !foreign;
  useEffect(() => {
    if (foreign) setPassMoments({ sheet: null });
  }, [foreign]);
  useEffect(() => {
    if (!open) return;
    if (!signedIn && !mock) {
      toast.message(t("store.rm.signInToBuy"));
      setPassMoments({ sheet: null });
    } else if (pass.state === "owned" && !mock) setPassMoments({ sheet: null });
  }, [open, signedIn, mock, pass.state, t]);

  const close = () => setPassMoments({ sheet: null });
  const confirm = async () => {
    if (!offer || busy) return;
    if (mock) {
      close();
      setPassMoments({ forced: "owned", unlock: Date.now() });
      return;
    }
    const forAccount = owner;
    if (!open || !forAccount || useAuthStore.getState().user?.id !== forAccount) {
      close();
      return;
    }
    setBusy(true);
    try {
      const { url } = await startRealMoneyCheckout({ productSlug: offer.slug, quoteHash: offer.quoteHash, standard: readStandard(), locale, expectedUser: forAccount });
      // Another account signed in meanwhile: that checkout was the opener's, never carry the new one to it.
      if (useAuthStore.getState().user?.id !== forAccount) {
        setBusy(false);
        close();
        return;
      }
      window.location.assign(url);
    } catch (error) {
      setBusy(false);
      if (accountChanged(error)) {
        close();
        return;
      }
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
      // The Road reads the pass's skins as held from now on.
      void queryClient.invalidateQueries({ queryKey: ROAD_QUERY_KEY });
      setPassMoments({ unlock: Date.now() });
      clear();
    } else if (purchase.voided) {
      toast.message(purchase.voided.reason === "tier_mismatch" ? t("store.rm.voidedTier", { country: countryName(purchase.voided.cardCountry, locale) || "?" }) : t("store.rm.failed"));
      clear();
    } else if (purchase.status === "refunded") {
      toast.message(copy.refunded);
      clear();
    }
  }, [back.sessionId, purchase, passReturn, clear, t, locale, copy.refunded, queryClient]);

  return (
    <>
      {offer && road && <PassSheet open={open} road={road} price={formatUsd(offer.quote.priceCents, locale)} busy={busy} onClose={close} onConfirm={() => void confirm()} />}
      {back.sessionId && !(purchase?.status === "completed") && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-x-4 bottom-24 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-[16px] bg-road-night px-4 py-3 ring-1 ring-white/15 md:bottom-8" role="status" data-pass-processing>
          <span className="size-2 shrink-0 animate-pulse rounded-full bg-brand-yellow" aria-hidden />
          <span className="font-poppins text-[13px] font-medium text-white/85">{back.slow ? t("store.rm.processingSlow") : copy.processing}</span>
        </div>,
        document.body,
      )}
    </>
  );
}
