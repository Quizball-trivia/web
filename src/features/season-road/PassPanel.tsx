"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { ConfirmSheet, errorCode, readStandard, usePurchaseReturn, type Pending } from "@/features/store/coins/CoinsSection";
import { countryName, formatUsd, startRealMoneyCheckout, type RealMoneyOffer } from "@/features/store/coins/realMoney";
import { cn } from "@/lib/utils";
import { useFlairCopy } from "@/features/flair/copy";
import { TickIcon } from "./art/RoadArt";
import { fill, useRoadCopy } from "./copy";
import { PASS_ITEMS } from "./pass";
import type { RoadItemId } from "./road";
import { usePassCopy } from "./passCopy";
import { PassShowcase } from "./PassShowcase";
import { RewardFit, itemName } from "./RoadRewardArt";
import { useRoad } from "./useRoad";
import { PASS_DEV, PLACEHOLDER_PRICE_CENTS, setPassMoments, usePassMoments, useSeasonPass } from "./usePass";

const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 800, letterSpacing: "0", lineHeight: 1 } as const;

/** Opens the Season Pass sheet from anywhere on the page (the panel, a locked tile's hero, `?pass=buy`). */
export const openPassSheet = () => setPassMoments({ sheet: Date.now() });

/**
 * The Season Pass's Premium band, under the level header. The picture is the contents (PassShowcase: the real skins
 * standing on the band's floor line), no lock art. Locked: what Premium is and one yellow action; owned: a slim
 * "Premium active" line, the free track carries on below.
 */
export function PassPanel({ className }: { className?: string }) {
  const { copy, locale } = usePassCopy();
  const pass = useSeasonPass();
  if (pass.state === "unavailable" || pass.loading) return null;
  const n = PASS_ITEMS.length;
  if (pass.state === "refunded") {
    return (
      <p className={cn("rounded-[14px] bg-white/[0.04] px-4 py-3 font-poppins text-[12px] font-medium text-white/60", className)} data-pass-panel="refunded">
        {copy.refunded}
      </p>
    );
  }
  if (pass.state === "owned") {
    return (
      <div className={cn("flex items-end gap-4 overflow-hidden rounded-[14px] bg-road-night pl-2 pr-4 pt-2", className)} data-pass-panel="owned">
        <PassShowcase layout="compact" className="w-[84px] shrink-0 sm:w-[96px]" />
        <div className="min-w-0 flex-1 self-center pb-2">
          <p className="font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">{copy.name}</p>
          <p className="mt-1.5 text-[16px] uppercase text-brand-yellow sm:text-[18px]" style={HEAD}>{copy.active}</p>
          <p className="mt-1 font-poppins text-[12px] font-medium text-white/55">{fill(copy.activeLine, { n })}</p>
        </div>
      </div>
    );
  }
  return (
    <div className={cn("relative overflow-hidden rounded-[16px] bg-road-night", className)} data-pass-panel="locked">
      <div className="grid grid-cols-[132px_minmax(0,1fr)] items-end gap-x-3 px-3 pt-3 sm:grid-cols-[300px_minmax(0,1fr)_auto] sm:gap-x-6 sm:px-5 sm:pt-2">
        <PassShowcase layout="trio" className="w-full sm:hidden" />
        <PassShowcase layout="lineup" className="hidden w-full sm:block" />
        <div className="self-center pb-3 sm:pb-2">
          <p className="font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
            {copy.name} · <span className="text-brand-yellow">{copy.premium}</span>
          </p>
          <p className="mt-2 text-[19px] uppercase leading-[1.05] text-white sm:text-[24px]" style={HEAD}>
            <span className="sm:hidden">{fill(copy.headlineShort, { n })}</span>
            <span className="hidden sm:inline">{fill(copy.headline, { n })}</span>
          </p>
          <p className="mt-2 font-poppins text-[12px] font-medium text-white/55 sm:text-[13px]">
            <span className="sm:hidden">{copy.orFreeShort}</span>
            <span className="hidden sm:inline">{copy.orFree}</span>
          </p>
        </div>
        <div className="col-span-2 pb-3 pt-1 sm:col-span-1 sm:self-center sm:pb-2 sm:pt-0">
          <button
            type="button"
            onClick={openPassSheet}
            className="h-11 w-full whitespace-nowrap rounded-full bg-brand-yellow px-6 font-poppins text-[13px] font-bold uppercase tracking-[0.06em] text-road-ink transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-road-night sm:w-auto"
            data-pass-get
          >
            {copy.get} · {formatUsd(pass.priceCents, locale)}
          </button>
        </div>
      </div>
      {/* The floor the lineup stands on. */}
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-white/10" aria-hidden />
    </div>
  );
}

/** A dev preview's stand-in offer (no server pass, or a forced state): paying is simulated. */
function mockOffer(): RealMoneyOffer {
  const quote = { v: 2, kind: "season_pass", productSlug: "s3_season_pass", productId: "00000000-0000-0000-0000-000000000000", tier: "standard", priceCents: PLACEHOLDER_PRICE_CENTS, currency: "usd", coins: 0, choice: null, items: [], converted: [], totalCoins: 0 };
  return { slug: "s3_season_pass", quote, quoteHash: "dev", standardPriceCents: PLACEHOLDER_PRICE_CENTS, storeValue: null, storeValueCents: null, limit: "season", claimed: false, claimRefunded: false, choices: null, contents: [] } as unknown as RealMoneyOffer;
}

/** Items with motion of their own (titles and the badge are still pictures). */
const MOVES: ReadonlySet<RoadItemId> = new Set(PASS_ITEMS.map((r) => r.item.id).filter((id) => !["season-regular", "halfway-hero", "road-finisher", "road-badge"].includes(id)));

/** What the sheet lists: every cosmetic Premium unlocks, floating on the sheet (no cells), then what stays with the level. */
function SheetBody({ reached }: { reached: number }) {
  const { copy } = usePassCopy();
  const { copy: road } = useRoadCopy();
  const { copy: flair } = useFlairCopy();
  const ownedCount = PASS_ITEMS.filter((r) => r.level <= reached).length;
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState<RoadItemId | null>(null);
  return (
    <div className="mt-2">
      <p className="text-center font-poppins text-[12px] font-semibold text-brand-yellow">
        {ownedCount > 0 ? fill(copy.ownedSplit, { owned: ownedCount, left: PASS_ITEMS.length - ownedCount }) : fill(copy.included, { n: PASS_ITEMS.length })}
      </p>
      <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4 pb-2 sm:grid-cols-5 sm:gap-x-3" data-pass-sheet-items>
        {PASS_ITEMS.map(({ level, item }) => {
          const owned = level <= reached;
          const moves = !reduce && MOVES.has(item.id);
          const live = moves && playing === item.id;
          return (
            <li
              key={item.id}
              className={cn("flex flex-col items-center rounded-[14px] text-center", moves && "cursor-pointer")}
              onPointerEnter={(e) => moves && e.pointerType === "mouse" && setPlaying(item.id)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setPlaying((p) => (p === item.id ? null : p))}
              onClick={() => moves && setPlaying((p) => (p === item.id ? null : item.id))}
              data-pass-sheet-item={item.id}
              data-playing={live || undefined}
            >
              {/* A wide box: tifos and the stadium get the column's width, balls and cards its height. Hover (tap on a
                  phone) plays the item's own motion. */}
              <RewardFit reward={{ kind: "item", item }} hero={live} moving={live} className="aspect-[4/3] w-full" />
              <span className="mt-1.5 line-clamp-2 h-[2.5em] font-poppins text-[12px] font-semibold leading-tight text-white/85">{itemName(item.id, road, flair)}</span>
              <span className={cn("mt-0.5 inline-flex items-center gap-1 font-poppins text-[12px] font-semibold tabular-nums", owned ? "text-brand-yellow" : "text-white/45")}>
                {owned && <TickIcon className="size-2.5" />}
                {owned ? copy.owned : fill(copy.freeAt, { n: level })}
              </span>
            </li>
          );
        })}
      </ul>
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
  const { progress, member } = useRoad();
  const reached = member ? progress.level : 0;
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
    () => (open && offer ? {
      kind: "pass",
      offer,
      art: (
        <div className="w-full">
          <p className="font-poppins text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">{copy.name} · <span className="text-brand-yellow">{copy.premium}</span></p>
          <PassShowcase layout="lineup" className="mx-auto mt-1 hidden w-full max-w-[400px] sm:block" />
          <div className="hidden h-px w-full bg-white/10 sm:block" />
        </div>
      ),
      title: fill(copy.sheetTitle, { n: PASS_ITEMS.length }),
      body: <SheetBody reached={reached} />,
      note: copy.keeps,
      cta: copy.get,
    } : null),
    [open, offer, copy.name, copy.premium, copy.sheetTitle, copy.get, copy.keeps, reached],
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
        <div className="fixed inset-x-4 bottom-24 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-[16px] bg-road-night px-4 py-3 ring-1 ring-white/15 md:bottom-8" role="status" data-pass-processing>
          <span className="size-2 shrink-0 animate-pulse rounded-full bg-brand-yellow" aria-hidden />
          <span className="font-poppins text-[13px] font-medium text-white/85">{back.slow ? t("store.rm.processingSlow") : copy.processing}</span>
        </div>,
        document.body,
      )}
    </>
  );
}
