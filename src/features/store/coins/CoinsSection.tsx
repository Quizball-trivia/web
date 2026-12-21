"use client";

import { nativeStore, useDeviceStore, buyNative } from "@/features/store/nativeBilling";
import { ShelfFallback } from "@/features/store/ShelfFallback";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Loader2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { REWARDS_QUERY_KEY } from "@/features/rewards/useRewards";
import { useLocale } from "@/contexts/LocaleContext";
import { SEASON_ROAD_ENABLED, SEASON_ROAD_ROUTE } from "@/features/season-road/flag";
import { ApiError } from "@/lib/api/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreProducts, useStoreWallet } from "@/lib/queries/store.queries";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { isAccountMismatch } from "@/lib/auth/expectedUser";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { ChestArt, ChestContentsList, H, LineIcon, RarityChip, TIER_COLOR, TIER_NAME_KEY, useLineText } from "./ChestContents";
import { ChestOpening, CoinRollUp, type RevealEntry } from "./Reveal";
import {
  REAL_MONEY_OFFERS_KEY,
  checkoutSessionFromParams,
  chestsFrom,
  coinPacksFrom,
  countryName,
  fetchRealMoneyPurchase,
  formatUsd,
  linesWithPick,
  ownedConversions,
  quoteFor,
  startRealMoneyCheckout,
  useRealMoneyOffers,
  type ChestView,
  type CoinPackView,
  type RealMoneyOffer,
  type RealMoneyPurchase,
} from "./realMoney";

const CARD_BG = "#0B1619";
const PURPLE = "#BA02E8";
/** How long the return page keeps asking before it says the payment is still being confirmed. */
const SLOW_AFTER_MS = 20_000;
const GIVE_UP_AFTER_MS = 5 * 60_000;
/** Set after a card from a standard-price country was refused at the lower price: show standard prices this session. */
const STANDARD_KEY = "qb.store.rm.standard";

export type Pending =
  | { kind: "pack"; pack: CoinPackView; offer: RealMoneyOffer }
  | { kind: "chest"; chest: ChestView; offer: RealMoneyOffer };

export function errorCode(error: unknown): string | null {
  if (!(error instanceof ApiError) || typeof error.data !== "object" || error.data === null) return null;
  const code = (error.data as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

export function readStandard(): boolean {
  try {
    return window.sessionStorage.getItem(STANDARD_KEY) === "1";
  } catch {
    return false;
  }
}

function PriceButton({ label, onClick, disabled, busy, accent = PURPLE, dark = false }: { label: string; onClick: () => void; disabled?: boolean; busy?: boolean; accent?: string; dark?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[14px] text-[14px] uppercase tabular-nums transition-[filter,opacity] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:text-[16px]"
      style={{ ...H, backgroundColor: accent, color: dark ? "#071013" : "#fff" }} data-rm-buy>
      {busy && <Loader2 className="size-4 animate-spin" />}{label}
    </button>
  );
}

function PackCard({ pack, onBuy, buyLabel, disabled }: { pack: CoinPackView; onBuy: () => void; buyLabel: string; disabled: boolean }) {
  const { t } = useLocale();
  const tagged = pack.tag !== null;
  return (
    <div className="relative flex h-full flex-col rounded-[16px] border-[3px] px-2 pb-2.5 pt-4 sm:rounded-[20px] sm:px-3.5 sm:pb-4" style={{ backgroundColor: CARD_BG, borderColor: tagged ? "#FFE500" : "rgba(186,2,232,0.75)" }} data-rm-pack={pack.slug}>
      {pack.tag && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-yellow px-2 py-1 text-[9px] uppercase text-black sm:px-2.5 sm:text-[11px]" style={H}>
          {t(pack.tag === "popular" ? "store.rm.popular" : "store.rm.bestValue")}
        </span>
      )}
      <div className="relative mx-auto aspect-square w-[72%] max-w-[120px]">
        <Image src={pack.art} alt="" fill sizes="120px" className="object-contain" draggable={false} />
      </div>
      <div className="mt-2 flex items-center justify-center gap-1 text-[16px] tabular-nums text-white sm:gap-1.5 sm:text-[24px]" style={H}>
        <CoinIcon size={16} />{pack.coins.toLocaleString()}
      </div>
      <div className="mt-auto pt-3"><PriceButton label={buyLabel} onClick={onBuy} disabled={disabled} /></div>
    </div>
  );
}

/** The Starter Kit's pick: the options side by side (on the card, a preview; in the buy window, the choice). */
function PickRow({ chest, selected, owned, onPick, compact = false }: { chest: ChestView; selected?: string | null; owned?: Map<string, number>; onPick?: (slug: string) => void; compact?: boolean }) {
  const { t } = useLocale();
  const text = useLineText();
  const size = compact ? 30 : 56;
  if (chest.options.length === 0) return null;
  if (compact) {
    return (
      <div className="flex items-center gap-2.5 rounded-[12px] bg-white/[0.04] px-2 py-1.5" data-rm-pick-preview>
        <span className="flex -space-x-2">{chest.options.map((o) => <LineIcon key={o.slug} line={o} size={size} />)}</span>
        <div className="min-w-0 flex-1 truncate text-[12px] text-white" style={H}>{t("store.rm.pickLine", { count: chest.options.length })}</div>
        <RarityChip rarity={chest.options[0].rarity} />
      </div>
    );
  }
  return (
    <div data-rm-pick>
      <div className="text-[11px] uppercase tracking-[0.08em] text-white/55" style={H}>{t("store.rm.pickBall", { count: chest.options.length })}</div>
      <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup">
        {chest.options.map((option) => {
          const on = option.slug === selected;
          const coins = owned?.get(option.slug);
          return (
            <button key={option.slug} type="button" role="radio" aria-checked={on} onClick={() => onPick?.(option.slug)}
              className={cn("flex flex-col items-center gap-1.5 rounded-[14px] border-2 px-1.5 pb-2 pt-2.5 transition-colors", on ? "border-brand-yellow bg-brand-yellow/10" : "border-white/10 bg-white/[0.04] hover:border-white/30")}
              data-rm-pick-option={option.slug}>
              <LineIcon line={option} size={size} />
              <span className="line-clamp-2 min-h-[2em] text-center text-[11px] leading-tight text-white" style={H}>{text(option).name}</span>
              {coins !== undefined
                ? <span className="text-[10px] uppercase text-brand-yellow" style={H}>{t("store.rm.owned", { count: coins.toLocaleString() })}</span>
                : <RarityChip rarity={option.rarity} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BundleCard({ chest, offer, onBuy, buyLabel, disabled }: { chest: ChestView; offer: RealMoneyOffer | undefined; onBuy: () => void; buyLabel: string; disabled: boolean }) {
  const { t } = useLocale();
  const { main } = TIER_COLOR[chest.tier];
  const owned = ownedConversions(offer?.quote);
  const claimed = offer?.claimed === true;
  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-[16px] border-[3px] sm:rounded-[20px]" style={{ backgroundColor: CARD_BG, borderColor: main }} data-rm-chest={chest.slug}>
      <div className="flex items-center gap-3 px-3 pb-2 pt-3 sm:px-4">
        <ChestArt tier={chest.tier} className="w-[64px] shrink-0 sm:w-[76px]" />
        <div className="min-w-0">
          <div className="text-[18px] uppercase text-white sm:text-[20px]" style={H}>{t(TIER_NAME_KEY[chest.tier])}</div>
          {offer?.storeValue != null && (
            <div className="mt-1.5 text-[11px] uppercase tracking-[0.04em] text-white/55" style={H} data-rm-store-value>
              {t("store.rm.storeValue", { count: offer.storeValue.toLocaleString() })}
              {!nativeStore && offer.storeValueCents != null && <span className="text-white/40"> ≈ {formatUsd(offer.storeValueCents)}</span>}
            </div>
          )}
          {offer?.limit && (
            <span className="mt-1.5 inline-block rounded-full border border-white/25 px-2 py-0.5 text-[10px] uppercase text-white/75" style={H} data-rm-once>{t(offer.limit === "season" ? "store.rm.onceSeasonTag" : "store.rm.onceTag")}</span>
          )}
        </div>
      </div>
      <div className={cn("flex-1 space-y-1.5 px-3 sm:px-4", claimed && "opacity-50")}>
        <ChestContentsList lines={chest.lines.slice(0, 1)} owned={owned} compact />
        <PickRow chest={chest} compact />
        <ChestContentsList lines={chest.lines.slice(1)} owned={owned} compact />
      </div>
      <div className="px-3 pb-3 pt-3 sm:px-4 sm:pb-4">
        <PriceButton label={claimed ? t("store.rm.claimed") : buyLabel} onClick={onBuy} disabled={disabled || claimed} accent={main} dark />
      </div>
    </div>
  );
}

/** Before Stripe: the pick (Starter Kit), exactly what the quote gives, the price. The waiver line is on Stripe's page. */
export function ConfirmSheet({ pending, onClose, onConfirm, busy, choice, setChoice }: {
  pending: Pending | null;
  onClose: () => void;
  onConfirm: (choice: string | null) => void;
  busy: boolean;
  choice: string | null;
  setChoice: (slug: string) => void;
}) {
  const { t } = useLocale();
  const device = useDeviceStore();
  const chest = pending?.kind === "chest" ? pending.chest : null;
  const needsPick = (chest?.options.length ?? 0) > 0;
  const picked = pending ? quoteFor(pending.offer, choice) : null;
  const quote = picked?.quote ?? pending?.offer.quote;
  const owned = ownedConversions(quote);
  // Options the buyer owns: each one's own quote says what it becomes.
  const ownedOptions = useMemo(() => new Map((pending?.offer.choices ?? []).flatMap((c) => {
    const coins = c.quote.converted.find((entry) => entry.slug === c.slug)?.coins;
    return coins === undefined ? [] : [[c.slug, coins] as const];
  })), [pending]);
  // Portalled: the store's scroll container is its own stacking context, under the phone's bottom nav.
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {pending && quote && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !busy && onClose()}>
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative max-h-[92vh] w-full max-w-[460px] overflow-y-auto rounded-t-[24px] border-[3px] border-b-0 border-store-accent bg-store-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[24px] sm:border-b-[3px] sm:p-6"
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" data-rm-confirm={quote.productSlug}>
            <ModalCloseButton onClose={() => !busy && onClose()} />
            <div className="flex flex-col items-center text-center">
              {chest ? <ChestArt tier={chest.tier} className="w-[88px]" /> : <CoinIcon size={64} />}
              <div className="mt-3 text-[22px] uppercase text-white" style={H}>
                {chest ? t(TIER_NAME_KEY[chest.tier]) : t("store.rm.coins", { count: quote.coins.toLocaleString() })}
              </div>
            </div>

            {chest && needsPick && (
              <div className="mt-5"><PickRow chest={chest} selected={choice} owned={ownedOptions} onPick={setChoice} /></div>
            )}

            <div className="mt-5 text-[11px] uppercase tracking-[0.08em] text-white/55" style={H}>{t("store.rm.youGet")}</div>
            <div className="mt-2">
              {chest ? (
                <ChestContentsList lines={linesWithPick(chest, picked ? choice : null)} owned={owned} />
              ) : (
                <ul className="flex flex-col gap-1.5">
                  <li className="flex items-center gap-2.5 rounded-[12px] bg-white/[0.04] px-2 py-2 text-[14px] text-white" style={H}><CoinIcon size={28} />{t("store.rm.coins", { count: quote.coins.toLocaleString() })}</li>
                </ul>
              )}
            </div>
            {chest && (!needsPick || picked) && (
              <div className="mt-3 flex items-center justify-between rounded-[12px] border border-white/10 px-3 py-2.5" data-rm-total>
                <span className="text-[12px] uppercase tracking-[0.04em] text-white/60" style={H}>{t("store.rm.total")}</span>
                <span className="flex items-center gap-1.5 text-[18px] tabular-nums text-white" style={H}><CoinIcon size={18} />{quote.totalCoins.toLocaleString()}</span>
              </div>
            )}

            <button type="button" onClick={() => onConfirm(needsPick ? choice : null)} disabled={busy || (needsPick && !picked)}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] text-[15px] uppercase text-white transition-opacity disabled:opacity-50"
              style={{ ...H, backgroundColor: PURPLE }} data-rm-continue>
              {busy && <Loader2 className="size-4 animate-spin" />}{t("store.rm.continue")} · {nativeStore ? device.price(quote.productSlug) : formatUsd(quote.priceCents)}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Back from Stripe: asks the server until the purchase is paid (or its hold voided), then shows what it granted. */
export function usePurchaseReturn() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const sessionId = nativeStore ? null : checkoutSessionFromParams(searchParams);
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!sessionId) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [sessionId]);

  const query = useQuery({
    queryKey: ["store", "real-money", "purchase", sessionId],
    queryFn: () => fetchRealMoneyPurchase(sessionId!),
    enabled: Boolean(sessionId) && signedIn,
    retry: false,
    // A success return means Stripe took the payment (or a hold): keep asking (errors and a locally "failed" purchase
    // included, which the webhook still turns into a paid one) until it is delivered, refunded, voided, or this gives up.
    refetchInterval: (q) => {
      const data = q.state.data as RealMoneyPurchase | undefined;
      if (data && (data.status === "completed" || data.status === "refunded" || data.voided)) return false;
      return Date.now() - startedAt > GIVE_UP_AFTER_MS ? false : 1500;
    },
  });

  const clear = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("purchase");
    params.delete("session");
    const rest = params.toString();
    router.replace(rest ? `${pathname}?${rest}` : pathname, { scroll: false });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    void queryClient.invalidateQueries({ queryKey: REAL_MONEY_OFFERS_KEY });
    void queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY });
    void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === "zone-match" || q.queryKey[0] === "profile-items" });
  }, [searchParams, pathname, router, queryClient]);

  return {
    sessionId,
    purchase: query.data,
    slow: now - startedAt > SLOW_AFTER_MS,
    gaveUp: now - startedAt > GIVE_UP_AFTER_MS,
    clear,
  };
}

const PassStrip = dynamic(() => import("@/features/season-road/SeasonRoadBanners").then((m) => m.PassStrip), { ssr: false });

/**
 * Cards off screen skip style, layout and paint, as the store's other grids do (StoreScreen ITEM_GRID). Not the packs:
 * their "Popular" badge sits above the card, and Safari has no overflow-clip-margin to keep it from being cut.
 */
const OFF_SCREEN_SKIP = "[&>*]:[content-visibility:auto] [&>*]:[overflow-clip-margin:24px]";

/**
 * The Store's real-money shop: the catalogue (coin packs, the Starter Kit and Season Set), the one purchase in progress
 * (pick, confirm, checkout) and the way back from Stripe. One per page (`RealMoneyShop`), so the bundle strip on top of
 * the Store and the Coins section sell through the same sheet and a payment is reported once.
 */
function useShop() {
  const { t, locale } = useLocale();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const productsQuery = useStoreProducts();
  const { data: products, isLoading } = productsQuery;
  const { data: wallet } = useStoreWallet({ enabled: nativeStore && signedIn });
  const [standard, setStandard] = useState(() => typeof window !== "undefined" && readStandard());
  const offersQuery = useRealMoneyOffers(true, standard);
  const offers = offersQuery.data;
  const offerBySlug = useMemo(() => new Map((offers?.offers ?? []).map((o) => [o.slug, o])), [offers]);
  const allPacks = useMemo(() => coinPacksFrom(products?.items ?? []), [products]);
  const allChests = useMemo(() => chestsFrom(products?.items ?? [], offerBySlug), [products, offerBySlug]);
  const [openSheet, setPending] = useState<Pending | null>(null);
  // The account the open sheet was opened for: a switch to another account (here or in another tab) closes it.
  const [pendingOwner, setPendingOwner] = useState<string | null>(null);
  const userId = useAuthStore((st) => st.user?.id ?? null);
  // A sheet opened for another account (signed out or switched since) is closed: it never buys for the new one.
  const device = useDeviceStore();
  const queryClient = useQueryClient();
  const pending = openSheet && userId === pendingOwner && (!nativeStore || device.price(openSheet.offer.slug)) ? openSheet : null;
  const [choice, setChoice] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const back = usePurchaseReturn();
  const [revealed, setRevealed] = useState(false);

  // A web product alone is not an offer from this device's store.
  const available = ({ slug }: { slug: string }) =>
    !nativeStore || !signedIn || (!!device.price(slug) && offerBySlug.has(slug));
  const packs = allPacks.filter(available);
  const chests = allChests.filter(available);
  const buyLabel = (slug: string, fallbackCents: number) =>
    (signedIn ? nativeStore ? device.price(slug) ?? "—" : formatUsd(offerBySlug.get(slug)?.quote.priceCents ?? fallbackCents) : t("store.rm.signInToBuy"));

  const showStandard = useCallback(() => {
    try {
      window.sessionStorage.setItem(STANDARD_KEY, "1");
    } catch {
      // Private mode: standard prices for this page view only.
    }
    setStandard(true);
  }, []);

  const open = (next: Pending | null) => {
    if (!signedIn) {
      toast.message(t("store.rm.signInToBuy"));
      return;
    }
    if (!next) return;
    setChoice(null);
    setPendingOwner(useAuthStore.getState().user?.id ?? null);
    setPending(next);
  };


  const confirm = async (choice: string | null) => {
    if (!pending || starting) return;
    const picked = quoteFor(pending.offer, choice);
    if (!picked) return;
    const forAccount = pendingOwner;
    if (!forAccount || useAuthStore.getState().user?.id !== forAccount) {
      setPending(null);
      return;
    }
    setStarting(true);
    try {
      if (nativeStore) {
        const result = await buyNative(pending.offer.slug, picked.quoteHash, choice ?? undefined);
        if (!result.purchaseId) throw Error("Purchase incomplete");
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
        setStarting(false);
        setPending(null);
        if (useAuthStore.getState().user?.id === forAccount) {
          toast.success(pending.kind === "chest"
            ? t("store.rm.chestAdded", { name: t(TIER_NAME_KEY[pending.chest.tier]) })
            : t("store.rm.added", { count: picked.quote.coins.toLocaleString(locale) }));
        }
        return;
      }
      const { url } = await startRealMoneyCheckout({ productSlug: pending.offer.slug, quoteHash: picked.quoteHash, choice: choice ?? undefined, standard, locale, expectedUser: forAccount });
      // Another account signed in meanwhile: the checkout was the opener's, never send the new one to it.
      if (useAuthStore.getState().user?.id !== forAccount) {
        setStarting(false);
        setPending(null);
        return;
      }
      window.location.assign(url);
    } catch (error) {
      setStarting(false);
      const code = errorCode(error);
      if (error instanceof ApiError && isAccountMismatch(error.status, code)) {
        setPending(null);
        return;
      }
      if (code === "price_changed") {
        toast.error(t("store.rm.changed"));
        const fresh = (await offersQuery.refetch()).data;
        const offer = fresh?.offers.find((o) => o.slug === pending.offer.slug);
        setPending(offer ? { ...pending, offer } : null);
        return;
      }
      const reason = error instanceof ApiError && typeof error.data === "object" && error.data !== null
        ? (error.data as { details?: { reason?: unknown } | null }).details?.reason
        : undefined;
      if (code === "CONFLICT" && reason === "checkout_open") {
        toast.error(t("store.rm.checkoutOpen"));
      } else if (code === "already_claimed") {
        toast.error(t("store.rm.claimedError"));
        void offersQuery.refetch();
      } else if (code === "CAPABILITY_REQUIRED" || (error instanceof ApiError && error.status === 401)) toast.error(t("store.rm.signInToBuy"));
      else if (code === "item_unavailable" || (error instanceof ApiError && error.status === 404)) toast.error(t("store.rm.unavailable"));
      else toast.error(t("store.rm.startFailed"));
      setPending(null);
    }
  };

  const purchase = back.purchase;
  const { sessionId: returnSession, gaveUp, clear: clearReturn } = back;
  // A second payment for a once-only bundle someone already holds: refunded, nothing granted (no reveal).
  const duplicate = Boolean(purchase?.result?.duplicateOf);
  const freezeReturn = purchase?.quote.kind === "freeze_pack";
  const outcome = !returnSession ? null
    : freezeReturn && purchase.status === "completed" && purchase.result?.nothingLeft ? "refunded"
    : freezeReturn && purchase.status === "completed" && purchase.result?.freezes === 3 ? "freezes"
    : duplicate ? "duplicate"
    : purchase?.voided ? "voided"
      : purchase?.status === "refunded" ? "refunded"
        : gaveUp && purchase?.status !== "completed" ? "slow" : null;
  useEffect(() => {
    if (!outcome) return;
    if (outcome === "freezes") toast.success("+ " + t("streak.freezePack"));
    else if (outcome === "voided" && purchase?.voided?.reason === "tier_mismatch") {
      toast.message(t("store.rm.voidedTier", { country: countryName(purchase.voided.cardCountry, locale) || "?" }), {
        duration: 15_000,
        action: { label: t("store.rm.standardPrices"), onClick: showStandard },
      });
    } else if (outcome === "voided") toast.message(t("store.rm.failed"));
    else if (outcome === "refunded") toast.message(t("store.rm.refunded"));
    else if (outcome === "duplicate") toast.message(t("store.rm.duplicateRefunded"), { duration: 10_000 });
    else toast.message(t("store.rm.processingSlow"));
    clearReturn();
  }, [outcome, purchase, clearReturn, showStandard, locale, t]);

  // A bundle's receipt draws its lines from the offer too (items sold only inside it): wait for both.
  const offersSettled = !signedIn || offersQuery.isSuccess || offersQuery.isError;
  const productsLoaded = Boolean(products) && (purchase?.productType !== "chest" || offersSettled);
  // The Season Pass opens on the Road page; a return here only says it is done.
  const passReturn = purchase?.quote.kind === "season_pass";
  const result = purchase?.status === "completed" && productsLoaded && !duplicate && !passReturn && !freezeReturn ? purchase.result : null;
  const router = useRouter();
  const passPaid = passReturn && purchase?.status === "completed";
  useEffect(() => {
    if (!passReturn || !returnSession) return;
    if (SEASON_ROAD_ENABLED) router.replace(`${SEASON_ROAD_ROUTE}?purchase=success&session=${encodeURIComponent(returnSession)}`);
    // The Road is off (lib/config) and a pass checkout opened before that comes back paid: there is no Road page to
    // open it on, so say it is done and drop the return (refunded, voided and slow ones are told above).
    else if (passPaid && !duplicate) {
      toast.success(t("store.purchaseCompleted"));
      clearReturn();
    }
  }, [passReturn, passPaid, duplicate, returnSession, router, clearReturn, t]);
  const paidChest = result && purchase?.productType === "chest" ? chests.find((c) => c.slug === purchase.productSlug) ?? null : null;
  const finish = () => {
    if (!result || !purchase) return;
    toast.success(paidChest
      ? t("store.rm.chestAdded", { name: t(TIER_NAME_KEY[paidChest.tier]) })
      : t("store.rm.added", { count: result.totalCoins.toLocaleString() }));
    setRevealed(true);
    back.clear();
  };

  const entries: RevealEntry[] = useMemo(() => {
    if (!paidChest || !result || !purchase) return [];
    const converted = new Map(result.converted.map((entry) => [entry.slug, entry.coins]));
    // What was granted, not today's bundle: the paid coins, and only the lines the purchase gave (or paid as coins).
    const granted = new Set([...result.items.map((item) => item.slug), ...converted.keys()]);
    return linesWithPick(paidChest, purchase.quote.choice).flatMap((line): RevealEntry[] =>
      line.kind === "coins" ? [{ line: { kind: "coins", coins: result.coins }, convertedTo: undefined }]
        : granted.has(line.slug) ? [{ line, convertedTo: converted.get(line.slug) }] : []);
  }, [paidChest, result, purchase]);

  const overlays = (
    <>
      <ConfirmSheet pending={pending} onClose={() => setPending(null)} onConfirm={(picked) => void confirm(picked)} busy={starting}
        choice={choice} setChoice={setChoice} />

      {back.sessionId && !result && !purchase?.voided && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-x-4 bottom-24 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-[16px] border border-white/15 bg-store-card px-4 py-3 shadow-lg md:bottom-8" role="status" data-rm-processing>
          <Loader2 className="size-5 shrink-0 animate-spin text-brand-yellow" />
          <span className={cn("text-[13px] text-white", back.slow && "text-white/80")}>{back.slow ? t("store.rm.processingSlow") : t("store.rm.processing")}</span>
        </div>,
        document.body,
      )}

      <AnimatePresence>
        {result && !revealed && (paidChest
          ? <ChestOpening key="chest" tier={paidChest.tier} name={t(TIER_NAME_KEY[paidChest.tier])} entries={entries} onClose={finish} />
          : <CoinRollUp key="coins" coins={result.totalCoins} onClose={finish} />)}
      </AnimatePresence>
    </>
  );

  /** A signed-in buyer this account or device has no offer for: shown, not sold. */
  const unavailable = (slug: string) => signedIn && (!offerBySlug.has(slug) || (nativeStore && !device.price(slug)));
  return { signedIn, packs, chests, offers, offerBySlug, buyLabel, unavailable, open, isLoading, products, productsQuery, offersQuery, device, wallet, overlays };
}

export type RealMoneyShopState = Omit<ReturnType<typeof useShop>, "overlays">;
const ShopContext = createContext<RealMoneyShopState | null>(null);
/** The page's shop, or null outside a `RealMoneyShop`. */
export const useRealMoneyShop = () => useContext(ShopContext);

/**
 * Mounts the shop for everything inside it. Its sheets and the Stripe return live here, not in a section, so they work
 * whichever section of the Store is open (and while a search hides the catalogue or the products went off sale).
 */
export function RealMoneyShop({ children }: { children: ReactNode }) {
  const { overlays, ...shop } = useShop();
  return <ShopContext.Provider value={shop}>{children}{overlays}</ShopContext.Provider>;
}

interface CoinsSectionProps {
  /** A search is on: the catalogue steps aside. */
  catalogueHidden?: boolean;
  /** Off where the bundles are shown elsewhere on the page (`StoreBundles`): the section is the coin packs alone. */
  bundles?: boolean;
}

/** Season 3 store: the coin packs (and the bundles, unless shown on top) for real money. Brings its own shop when the page has none. */
export function CoinsSection(props: CoinsSectionProps = {}) {
  return useContext(ShopContext) ? <CoinsCatalogue {...props} /> : <RealMoneyShop><CoinsCatalogue {...props} /></RealMoneyShop>;
}

function CoinsCatalogue({ catalogueHidden = false, bundles = true }: CoinsSectionProps) {
  const { t, locale } = useLocale();
  const shop = useContext(ShopContext)!;
  const { signedIn, packs, offers, offerBySlug, buyLabel, unavailable, open, isLoading, products, productsQuery, offersQuery, device, wallet } = shop;
  const chests = bundles ? shop.chests : [];
  if (catalogueHidden) return null;
  if (nativeStore && signedIn && !packs.length && !chests.length) {
    const loading = productsQuery.isFetching || offersQuery.isFetching || device.loading;
    return (
      <section id="coins" className="scroll-mt-44 space-y-4 font-poppins text-white" data-store-coins>
        <h3 className="text-[28px] uppercase" style={H}>{t("store.rm.title")}</h3>
        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          {wallet && <div className="flex items-center gap-2 text-xl font-bold tabular-nums">
            <CoinIcon size={24} />{wallet.coins.toLocaleString(locale)}
          </div>}
          <p role="status" className="text-sm text-white/85">
            {t(loading ? "common.loading" : "deviceStore.topUpsUnavailable")}
          </p>
          <button type="button" disabled={loading} onClick={() => {
            device.retry?.();
            void productsQuery.refetch();
            void offersQuery.refetch();
          }} className="min-h-11 rounded-xl bg-brand-blue px-5 py-2 text-sm font-bold disabled:opacity-60">
            {t("common.tryAgain")}
          </button>
        </div>
        {SEASON_ROAD_ENABLED && <PassStrip />}
      </section>
    );
  }
  if (!packs.length && !chests.length) return (
      <ShelfFallback title={t("store.coinsTitle")} loading={isLoading}>
        {process.env.NODE_ENV === "development" && products && (
          <div className="grid grid-cols-3 gap-2 pt-2 sm:gap-4">
            {coinPacksFrom([
              // The packs as the catalogue has them: a slug is an id and keeps its first amount.
              { slug: "s3_coins_8500", priceCents: 499, type: "coin_pack", metadata: { season: 3, coins: 10000 } },
              { slug: "s3_coins_18000", priceCents: 999, type: "coin_pack", metadata: { season: 3, coins: 22000 } },
              { slug: "s3_coins_38000", priceCents: 1999, type: "coin_pack", metadata: { season: 3, coins: 50000 } },
            ]).map((pack) => (
              <PackCard key={pack.slug} pack={pack} buyLabel={`$${(pack.priceCents / 100).toFixed(2)}`} disabled onBuy={() => {}} />
            ))}
          </div>
        )}
      </ShelfFallback>
  );

  return (
    <section id="coins" className="scroll-mt-44 space-y-5 md:scroll-mt-28" data-store-coins data-rm-tier={offers?.tier ?? ""}>
      <div>
        <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={H}>{t("store.rm.title")}</h3>
        {!nativeStore && <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={H}>{t("store.rm.subtitle")}</p>}
      </div>

      {chests.length > 0 && (
        <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4", OFF_SCREEN_SKIP, "[&>*]:[contain-intrinsic-size:auto_300px]")}>
          {chests.map((chest) => {
            const offer = offerBySlug.get(chest.slug);
            return (
              <BundleCard key={chest.slug} chest={chest} offer={offer} buyLabel={buyLabel(chest.slug, chest.priceCents)} disabled={unavailable(chest.slug)}
                onBuy={() => open(offer && !offer.claimed ? { kind: "chest", chest, offer } : null)} />
            );
          })}
        </div>
      )}


      <div className="grid grid-cols-3 gap-x-2 gap-y-5 pt-2 sm:gap-4">
        {packs.map((pack) => {
          const offer = offerBySlug.get(pack.slug);
          return (
            <PackCard key={pack.slug} pack={pack} buyLabel={buyLabel(pack.slug, pack.priceCents)} disabled={unavailable(pack.slug)}
              onBuy={() => open(offer ? { kind: "pack", pack, offer } : null)} />
          );
        })}
      </div>

      {SEASON_ROAD_ENABLED && <PassStrip />}

    </section>
  );
}
