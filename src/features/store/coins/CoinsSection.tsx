"use client";

import { nativeStore, useDeviceStore, buyNative } from "@/features/store/nativeBilling";
import { ShelfFallback } from "@/features/store/ShelfFallback";

import { createContext, useCallback, useContext, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { useModalFocus } from "@/features/awards/ceremony/modal";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { ChestContentsList, H, LineIcon, RarityChip, TIER_NAME_KEY, useLineText } from "./ChestContents";
import { CoinStage, OfferRows, useLaunchNote, StruckPrice, fullPrice } from "./OfferCards";
import { TOXIC, TOXIC_CELEBRATIONS, TOXIC_EMOTES, TOXIC_REEL } from "@/features/store/toxic/catalog";
import { ToxicContents } from "@/features/store/toxic/ToxicContents";
import { ToxicStage } from "@/features/store/toxic/ToxicStage";
import { LinePreview, toxicShowOf, useBuyer } from "./LinePreview";
import { ChestOpening } from "./ChestOpening";
import { FanKitPicks } from "./FanKitPicks";
import { useFanKitLook } from "./fanKitLook";
import { PackLookContext } from "./packLook";
import { CoinRollUp } from "./Reveal";
import { firstReturn } from "@/lib/analytics/storeSource";
import { markStandard, readStandard } from "./standardPrices";
import { useCurrentCatalogue } from "./useCurrentCatalogue";
import { starPackOfSlug, type StarPack } from "@/features/star-packs/catalog";
import { STAR_PACKS_KEY, useStarDeals, type StarDeal, type StarOffer } from "@/features/star-packs/offers";
import { trackCheckout, trackCheckoutReturned } from "@/lib/analytics/game-events";
import {
  REAL_MONEY_OFFERS_KEY,
  checkoutSessionFromParams,
  bundleReceipt,
  chestsFrom,
  coinPacksFrom,
  countryName,
  fetchRealMoneyPurchase,
  formatUsd,
  linesWithPick,
  notGiven,
  ownedConversions,
  quoteFor,
  startRealMoneyCheckout,
  useRealMoneyOffers,
  type ChestView,
  type ItemLine,
  type CoinPackView,
  type RealMoneyOffer,
  type RealMoneyPurchase,
} from "./realMoney";

const GO = "var(--color-action)";
/** How long the return page keeps asking before it says the payment is still being confirmed. */
const SLOW_AFTER_MS = 20_000;
/** A paid bundle opens after this even if the catalogue or the offers never answer. */
const DRAW_AFTER_MS = 8_000;
const GIVE_UP_AFTER_MS = 5 * 60_000;

export type Pending =
  | { kind: "star"; pack: StarPack; shirt: number; offer: StarOffer }
  | { kind: "pack"; pack: CoinPackView; offer: RealMoneyOffer }
  | { kind: "chest"; chest: ChestView; offer: RealMoneyOffer };

export function errorCode(error: unknown): string | null {
  if (!(error instanceof ApiError) || typeof error.data !== "object" || error.data === null) return null;
  const code = (error.data as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

export { readStandard };

/** A bundle's pick of one item (the Starter Kit's ball, while it was sold): the options side by side. */
function PickRow({ chest, selected, owned, disabled, onPick }: { chest: ChestView; selected?: string | null; owned?: Map<string, number>; disabled?: boolean; onPick?: (slug: string) => void }) {
  const { t } = useLocale();
  const text = useLineText();
  if (chest.options.length === 0) return null;
  return (
    <div data-rm-pick>
      <div className="text-xs text-white/70" style={H}>{t("store.rm.pickBall", { count: chest.options.length })}</div>
      <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t("store.rm.pickBall", { count: chest.options.length })}>
        {chest.options.map((option) => {
          const on = option.slug === selected;
          const coins = owned?.get(option.slug);
          return (
            <button key={option.slug} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => onPick?.(option.slug)}
              className={cn("flex flex-col items-center gap-1.5 rounded-xl border-2 px-1.5 pb-2 pt-2.5 transition-colors", on ? "border-white bg-raised" : "border-line bg-line/30 hover:border-line")}
              data-rm-pick-option={option.slug}>
              <LineIcon line={option} size={56} />
              <span className="line-clamp-2 min-h-[2em] text-center text-xs leading-tight text-white" style={H}>{text(option).name}</span>
              {coins !== undefined
                ? <span className="text-xs text-brand-yellow" style={H}>{t("store.rm.owned", { count: coins.toLocaleString() })}</span>
                : <RarityChip rarity={option.rarity} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const centsOf = (pending: Pending) => (pending.kind === "star" ? pending.offer.priceCents : pending.offer.quote.priceCents);
/** What the open sheet would pay for: this quote, or null while its pick is missing. */
const quoteOf = (pending: Pending, choice: string | null) => (pending.kind === "star" ? pending.offer : quoteFor(pending.offer, choice));

/** The pick an opened offer starts with: a Fan Kit's is the server's (the versions the buyer doesn't own first), another bundle's is the buyer's to make. */
const firstPick = (offer: RealMoneyOffer) => (offer.fanKit && offer.choices ? offer.quote.choice : null);

/** The Toxic Cards' items, the ones its card shows off first. */
function reelFirst(chest: ChestView): ItemLine[] {
  const items: ItemLine[] = chest.lines.filter((line) => line.kind !== "coins");
  const best = TOXIC_REEL.flatMap(({ art }) => items.find((line) => line.itemId === art) ?? []);
  const sets = items.filter((line) => line.kind === "emoteSet");
  const first = [...best.slice(0, 3), ...sets.slice(0, 1), ...best.slice(3)];
  return [...first, ...items.filter((line) => !first.includes(line))];
}

/** Before Stripe: the pick (a Fan Kit's shirts), exactly what the quote gives, the price. The waiver line is on Stripe's page. */
export function ConfirmSheet({ pending, onClose, onConfirm, busy, locked = busy, choice, setChoice }: {
  pending: Exclude<Pending, { kind: "star" }> | null;
  onClose: () => void;
  onConfirm: (choice: string | null) => void;
  busy: boolean;
  /** Can't be closed. */
  locked?: boolean;
  choice: string | null;
  setChoice: (slug: string) => void;
}) {
  const { t } = useLocale();
  const device = useDeviceStore();
  const chest = pending?.kind === "chest" ? pending.chest : null;
  const kit = chest?.fanKit;
  const dress = useFanKitLook(chest?.tier === "fan_kit", kit);
  const needsPick = (chest?.options.length ?? 0) > 0 || Boolean(kit && pending?.offer.choices);
  const picked = pending ? quoteFor(pending.offer, choice) : null;
  const quote = picked?.quote ?? pending?.offer.quote;
  const owned = ownedConversions(quote);
  // Options the buyer owns: each one's own quote says what it becomes.
  const ownedOptions = useMemo(() => new Map((pending?.offer.choices ?? []).flatMap((c) => {
    const coins = c.quote.converted.find((entry) => entry.slug === c.slug)?.coins;
    return coins === undefined ? [] : [[c.slug, coins] as const];
  })), [pending]);
  const text = useLineText();
  const [look, setLook] = useState<{ sheet: NonNullable<typeof pending>; slug: string } | null>(null);
  /** The Toxic Cards show themselves one after another until one is picked. */
  const [tour, setTour] = useState(0);
  const lines = chest ? linesWithPick(chest, picked ? choice : null) : [];
  // What the buyer has already isn't given again.
  const already = chest ? notGiven(chest, quote, choice) : new Set<string>();
  const toxic = chest?.tier === "toxic_cards";
  // What a Fan Kit's items that do come are worth in the store; unknown while one has no price.
  const given = lines.flatMap((line) => (line.kind === "coins" || already.has(line.slug) || owned.has(line.slug) ? [] : [line.price]));
  const worth = kit && quote && given.every((price) => price !== undefined) ? given.reduce((sum, price) => sum + price, quote.totalCoins) : null;
  const looks = chest ? toxic ? reelFirst(chest) : (kit ? lines : [...chest.lines, ...chest.options]).filter((line) => line.kind !== "coins") : [];
  const lookSlug = look && look.sheet === pending ? look.slug : null;
  const shown = looks.find((line) => line.slug === lookSlug) ?? looks.find((line) => line.kind === "jersey") ?? looks[(toxic ? tour : 0) % Math.max(1, looks.length)] ?? null;
  const toxicShow = shown ? toxicShowOf(shown) : null;
  const buyer = useBuyer();
  const launch = useLaunchNote(pending?.offer);
  const stage = useRef<HTMLDivElement>(null);
  const lookAt = (slug: string) => pending && setLook({ sheet: pending, slug });
  const dialog = useRef<HTMLDivElement>(null);
  useModalFocus(dialog, Boolean(pending && quote));
  // Portalled: the store's scroll container is its own stacking context, under the phone's bottom nav.
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {pending && quote && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: "none" }} className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !locked && onClose()}>
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className={cn("relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-xl bg-store-card sm:rounded-xl", chest ? "max-w-[460px] md:max-w-[860px]" : "max-w-[460px]")} 
            ref={dialog} tabIndex={-1} aria-label={chest ? t(TIER_NAME_KEY[chest.tier]) : t("store.rm.coins", { count: quote.coins.toLocaleString() })}
            onKeyDown={(e) => { if (e.key === "Escape" && !locked) onClose(); }}
            onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" data-rm-confirm={quote.productSlug}>
            <ModalCloseButton onClose={() => !locked && onClose()} />
            <div className={cn("min-h-0 overflow-y-auto px-5 pt-5 sm:px-6 sm:pt-6", chest && "md:grid md:grid-cols-[320px_1fr] md:gap-x-6")}>
            {chest && shown && toxicShow ? (
              <div ref={stage} data-rm-look={shown.slug} className="max-md:-mx-5 max-md:-mt-5 max-md:sm:-mx-6 max-md:sm:-mt-6 md:sticky md:top-0 md:self-start">
                <div className="relative h-[min(38dvh,300px)] overflow-hidden bg-black md:h-[420px] md:rounded-xl">
                  <ToxicStage show={toxicShow} customization={buyer} onDone={lookSlug ? undefined : () => setTour((n) => n + 1)} />
                </div>
                <div className="flex flex-wrap items-baseline gap-x-2 px-5 py-2.5 sm:px-6 md:px-1" aria-live="off">
                  <span className="text-base text-white" style={{ ...H, lineHeight: 1.2 }}>{text(shown).name}</span>
                  <span className="text-sm font-medium text-white/70">{text(shown).kind}</span>
                </div>
              </div>
            ) : chest && shown ? (
              <div ref={stage} data-rm-look={shown.slug}>
                <div className="relative h-[210px] overflow-hidden rounded-xl bg-black/30 p-3 md:h-[380px] md:p-5" style={dress ? { backgroundColor: dress.floor } : undefined}>
                  {dress && <span className="absolute inset-y-0 left-[24%] w-[52%] -skew-x-12 border-x-[5px]" style={{ backgroundColor: dress.deep, borderColor: dress.main }} aria-hidden />}
                  <div className="relative size-full"><LinePreview key={shown.slug} line={shown} /></div>
                </div>
                <div className="flex items-center justify-between gap-3 py-3" aria-live="polite">
                  <span className="min-w-0">
                    <span className="block text-base text-white" style={{ ...H, lineHeight: 1.2 }}>{text(shown).name}</span>
                    <span className="mt-1 block text-sm font-medium text-white/70">{text(shown).kind}</span>
                  </span>
                  <RarityChip rarity={shown.rarity} />
                </div>
              </div>
            ) : (
              <CoinStage pack={pending.kind === "pack" ? pending.pack : null} />
            )}
            <div className="min-w-0">
            {chest && dress ? (
              <div className="flex items-center gap-3 md:pe-14">
                {/* eslint-disable-next-line @next/next/no-img-element -- a small static crest. */}
                {dress.crest && <img src={dress.crest} alt="" className="h-12 shrink-0 object-contain" />}
                <div className="min-w-0">
                  <div className="text-xl text-white" style={H}>{t(TIER_NAME_KEY[chest.tier])}</div>
                  <div className="mt-1.5 text-sm font-medium leading-tight text-white/70">{dress.subtitle}</div>
                </div>
              </div>
            ) : (
              <div className={cn("text-xl text-white", chest ? "md:pe-14" : "mt-3 text-center")} style={H}>
                {chest ? t(TIER_NAME_KEY[chest.tier]) : t("store.rm.coins", { count: quote.coins.toLocaleString() })}
              </div>
            )}
            {toxic && <p className="mt-1.5 text-sm font-medium leading-snug text-white/70">{t("store.toxic.tagline", { celebrations: TOXIC_CELEBRATIONS, emotes: TOXIC_EMOTES })}</p>}

            {kit && <FanKitPicks kit={kit} choice={choice} looked={shown?.slug ?? null} disabled={busy} onChoice={setChoice} onLook={lookAt} />}
            {chest && chest.options.length > 0 && (
              <div className="mt-5"><PickRow chest={chest} selected={choice} owned={ownedOptions} disabled={busy} onPick={(slug) => { setChoice(slug); lookAt(slug); }} /></div>
            )}

            {!toxic && <div className="mt-5 text-xs text-white/70" style={H}>{t("store.rm.youGet")}</div>}
            <div className="mt-2">
              {toxic ? (
                <div className="mt-4"><ToxicContents mine={already} shown={shown?.slug} onPick={(item) => { lookAt(item.slug); stage.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }); }} /></div>
              ) : chest ? (
                <ChestContentsList lines={lines} owned={owned} already={already} shown={shown?.slug} onPick={(slug) => { lookAt(slug); stage.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }); }} />
              ) : (
                <ul className="flex flex-col gap-1.5">
                  <li className="flex items-center gap-2.5 rounded-xl bg-line/30 px-2 py-2 text-sm text-white" style={H}><CoinIcon size={28} />{t("store.rm.coins", { count: quote.coins.toLocaleString() })}</li>
                </ul>
              )}
            </div>
            {worth !== null && picked && (
              <div className="mt-3 rounded-xl border border-line px-3 py-2.5 text-xs text-white/70" style={H} data-rm-worth>{t("store.rm.storeValue", { count: worth.toLocaleString() })}</div>
            )}
            {chest && !kit && !toxic && (!needsPick || picked) && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-line px-3 py-2.5" data-rm-total>
                <span className="text-xs text-white/70" style={H}>{t("store.rm.total")}</span>
                <span className="flex items-center gap-1.5 text-xl tabular-nums text-white" style={H}><CoinIcon size={18} />{quote.totalCoins.toLocaleString()}</span>
              </div>
            )}

            <div className={cn("sticky bottom-0 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4", !toxic && "bg-store-card")} style={toxic ? { backgroundColor: TOXIC.floor } : undefined}>
            <button type="button" onClick={() => onConfirm(needsPick ? choice : null)} disabled={busy || (needsPick && !picked)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base text-play-ink transition-opacity disabled:opacity-50"
              style={{ ...H, backgroundColor: GO }} data-rm-continue>
              {busy && <Loader2 className="size-4 animate-spin" />}<span>{t("store.rm.continue")} · <StruckPrice price={fullPrice(pending.offer)} className="me-1.5 text-[0.85em] opacity-70" /><bdi dir="ltr">{nativeStore ? device.price(quote.productSlug) : formatUsd(quote.priceCents)}</bdi></span>
            </button>
            {launch && <p className="mt-2 text-center text-xs font-medium leading-tight text-white/70" data-launch>{launch}</p>}
            </div>
            </div>
            </div>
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
    void queryClient.invalidateQueries({ queryKey: STAR_PACKS_KEY });
    void queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY });
    void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === "zone-match" || q.queryKey[0] === "moment-celebrations" || q.queryKey[0] === "profile-items" });
  }, [searchParams, pathname, router, queryClient]);

  return {
    sessionId,
    purchase: query.data,
    waited: now - startedAt > DRAW_AFTER_MS,
    slow: now - startedAt > SLOW_AFTER_MS,
    gaveUp: now - startedAt > GIVE_UP_AFTER_MS,
    clear,
  };
}

const StarPackWindow = dynamic(() => import("@/features/star-packs/StarPackWindow").then((m) => m.StarPackWindow), { ssr: false });
const PassStrip = dynamic(() => import("@/features/season-road/SeasonRoadBanners").then((m) => m.PassStrip), { ssr: false });

const NO_STARS: readonly StarDeal[] = [];
const NO_OFFERS: ReadonlyMap<string, RealMoneyOffer> = new Map();

/**
 * The Store's real-money shop: the catalogue (coin packs and the bundles), the one purchase in progress
 * (pick, confirm, checkout) and the way back from Stripe. One per page (`RealMoneyShop`), so the bundle strip on top of
 * the Store and the Coins section sell through the same sheet and a payment is reported once.
 */
function useShop() {
  const { t, locale } = useLocale();
  const router = useRouter();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const productsQuery = useStoreProducts();
  const { data: products, isLoading } = productsQuery;
  const { data: wallet } = useStoreWallet({ enabled: nativeStore && signedIn });
  const [standard, setStandard] = useState(() => typeof window !== "undefined" && readStandard());
  const offersQuery = useRealMoneyOffers(true, standard);
  const offers = offersQuery.data;
  const starsQuery = useStarDeals(!nativeStore, standard);
  const stars = starsQuery.data;
  useCurrentCatalogue(offers?.offers, products?.items);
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
  /** A changed price is loading: nothing can be paid, but the sheet can be left. */
  const [refreshing, setRefreshing] = useState(false);
  // The sheet on its way out still has its buttons: only the open one may start a payment.
  const openNow = useRef<Pending | null>(null);
  useEffect(() => {
    openNow.current = pending;
  }, [pending]);
  const back = usePurchaseReturn();
  const [collected, setCollected] = useState<string | null>(null);

  // A web product alone is not an offer from this device's store.
  const available = ({ slug }: { slug: string }) =>
    !nativeStore || !signedIn || (!!device.price(slug) && offerBySlug.has(slug));
  const packs = allPacks.filter(available);
  const chests = allChests.filter(available);
  const buyLabel = (slug: string, fallbackCents: number) =>
    (signedIn ? nativeStore ? device.price(slug) ?? "—" : formatUsd(offerBySlug.get(slug)?.quote.priceCents ?? fallbackCents) : t("store.rm.signInToBuy"));

  // Back from Stripe with the browser's own button, the page returns as it was left: on the way out, with a sheet nobody can close.
  const restored = useEffectEvent(() => {
    setStarting(false);
    setPending(null);
    void offersQuery.refetch();
    void starsQuery.refetch();
  });
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) restored(); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const showStandard = useCallback(() => {
    markStandard();
    setStandard(true);
  }, []);

  const open = (next: Pending | null) => {
    if (!signedIn) {
      toast.message(t("store.rm.signInToBuy"));
      return;
    }
    if (!next) return;
    setChoice(next.kind === "star" ? null : firstPick(next.offer));
    setRefreshing(false);
    setPendingOwner(useAuthStore.getState().user?.id ?? null);
    setPending(next);
    trackCheckout("opened", next.offer.slug, centsOf(next));
  };

  // A link to one bundle or coin pack (`/store?offer=…`, from a result screen or an item too dear) opens on it. Once: then the link's word is dropped.
  const params = useSearchParams();
  const pathname = usePathname();
  const wanted = params.get("offer");
  const wantedChest = wanted && signedIn && offersQuery.isSuccess ? chests.find((chest) => chest.slug === wanted) : undefined;
  const wantedPack = wanted && signedIn && offersQuery.isSuccess ? packs.find((pack) => pack.slug === wanted) : undefined;
  const settled = Boolean(wanted) && !starPackOfSlug(wanted) && signedIn && Boolean(products) && offersQuery.isSuccess
    && (offerBySlug.has(wanted!) || !offersQuery.isFetching);
  const openWanted = useEffectEvent(async (here: () => boolean) => {
    const offer = wanted ? offerBySlug.get(wanted) : undefined;
    let chest = wantedChest;
    let pack = wantedPack;
    if (offer && !offer.claimed && !chest && !pack && !nativeStore) {
      // On sale since this page's catalogue was loaded.
      const items = (await productsQuery.refetch()).data?.items ?? [];
      if (!here() || useAuthStore.getState().user?.id !== userId) return;
      chest = chestsFrom(items, offerBySlug).find((c) => c.slug === wanted);
      pack = coinPacksFrom(items).find((p) => p.slug === wanted);
    }
    // Something else opened while the catalogue loaded: that one stays.
    if (openNow.current) chest = pack = undefined;
    if (chest && offer && !offer.claimed) open({ kind: "chest", chest, offer });
    else if (pack && offer) open({ kind: "pack", pack, offer });
    const rest = new URLSearchParams(params.toString());
    rest.delete("offer");
    const query = rest.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}${offer?.claimed && wantedChest?.tier === "toxic_cards" ? "#toxic" : ""}`, { scroll: false });
  });
  useEffect(() => {
    if (!settled) return;
    let here = true;
    void openWanted(() => here);
    return () => {
      here = false;
    };
  }, [settled, wanted]);

  // The same link to a Star Pack (`/store?offer=s3_star_…`): its window, also when it is the player's already.
  const [openedId, setOpenedId] = useState<{ id: string; owner: string | null } | null>(null);
  // Read from what the server says now: refunded meanwhile, it closes.
  const openedStar = openedId?.owner === userId ? stars?.find((s) => s.pack.id === openedId?.id && s.offer.claimed) : undefined;
  const openStar = (deal: StarDeal) => {
    if (deal.offer.claimed) setOpenedId({ id: deal.pack.id, owner: userId });
    else open({ kind: "star", pack: deal.pack, shirt: deal.shirt, offer: deal.offer });
  };
  const wantedStar = starPackOfSlug(wanted);
  const starsKnown = wantedStar !== null && (stars !== undefined || starsQuery.isError);
  const openWantedStar = useEffectEvent(() => {
    const deal = stars?.find((s) => s.pack.id === wantedStar?.id);
    if (deal && !openNow.current) openStar(deal);
    const rest = new URLSearchParams(params.toString());
    rest.delete("offer");
    const query = rest.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  });
  useEffect(() => {
    if (starsKnown) openWantedStar();
  }, [starsKnown, wantedStar]);

  const confirm = async (choice: string | null) => {
    if (!pending || starting || refreshing || openNow.current !== pending) return;
    const picked = quoteOf(pending, choice);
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
            : t("store.rm.added", { count: ("quote" in picked ? picked.quote.coins : 0).toLocaleString(locale) }));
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
      trackCheckout("started", pending.offer.slug, "priceCents" in picked ? picked.priceCents : picked.quote.priceCents);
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
        setRefreshing(true);
        if (pending.kind === "star") {
          const again = (await starsQuery.refetch()).data?.find((s) => s.pack.id === pending.pack.id);
          if (openNow.current !== pending) return;
          setRefreshing(false);
          return setPending(again && !again.offer.claimed ? { ...pending, offer: again.offer } : null);
        }
        const fresh = (await offersQuery.refetch()).data;
        if (openNow.current !== pending) return;
        setRefreshing(false);
        const offer = fresh?.offers.find((o) => o.slug === pending.offer.slug);
        if (!offer) return setPending(null);
        if (pending.kind === "pack") return setPending({ ...pending, offer });
        // The bundle may have changed with its price: show the one this quote is for.
        const chest = chestsFrom(products?.items ?? [], new Map((fresh?.offers ?? []).map((o) => [o.slug, o]))).find((c) => c.slug === offer.slug);
        if (!quoteFor(offer, choice)) setChoice(firstPick(offer));
        setPending(chest ? { kind: "chest", chest, offer } : null);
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
        void starsQuery.refetch();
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
    // Everything in it became his by another way while he paid: nothing given, the money goes back.
    : purchase?.status === "completed" && purchase.result?.nothingLeft ? "refunded"
    : freezeReturn && purchase.status === "completed" && purchase.result?.freezes === 3 ? "freezes"
    : duplicate ? "duplicate"
    : purchase?.voided ? "voided"
      : purchase?.status === "refunded" ? "refunded"
        : gaveUp && purchase?.status !== "completed" ? "slow" : null;
  const returned = outcome === "freezes" || (!outcome && purchase?.status === "completed") ? "paid" : outcome;
  const returnedSlug = purchase?.productSlug;
  useEffect(() => {
    if (returnSession && returned && firstReturn(returnSession, returned)) trackCheckoutReturned(returned, returnedSlug);
  }, [returnSession, returned, returnedSlug]);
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

  // A bundle's receipt draws its lines from the catalogue and the offer (items sold only inside it): wait until both answered or failed, for a while.
  const drawable = purchase?.productType !== "chest" || back.waited || ((Boolean(products) || productsQuery.isError) && (!signedIn || offersQuery.isSuccess || offersQuery.isError));
  // The Season Pass opens on the Road page; a return here only says it is done.
  const passReturn = purchase?.quote.kind === "season_pass";
  const paid = purchase?.status === "completed" && drawable && !duplicate && !passReturn && !freezeReturn ? purchase.result : null;
  // Kept from the moment it can be drawn: a refetch behind the opening must not start it again.
  const [receipt, setReceipt] = useState<{ session: string; totalCoins: number; chest: ReturnType<typeof bundleReceipt>; star: StarPack | null; owner: string | null } | null>(null);
  if (paid && purchase && returnSession && receipt?.session !== returnSession) {
    setReceipt({ session: returnSession, totalCoins: paid.totalCoins, chest: bundleReceipt(purchase, paid, allChests, products?.items ?? []), star: starPackOfSlug(purchase.productSlug), owner: userId });
  }
  const result = receipt && receipt.session === returnSession && receipt.owner === userId && !outcome ? receipt : null;
  const paidChest = result?.chest ?? null;
  // In the colours of the club it was bought for, whatever the player's club is now.
  const paidLook = useFanKitLook(paidChest?.tier === "fan_kit", paidChest?.kit);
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
  const finish = () => {
    if (!result) return;
    // A Star Pack's own window has said it.
    if (!result.star) toast.success(paidChest
      ? t("store.rm.chestAdded", { name: t(TIER_NAME_KEY[paidChest.tier]) })
      : t("store.rm.added", { count: result.totalCoins.toLocaleString() }));
    setCollected(result.session);
    back.clear();
  };

  const closeSheet = () => {
    if (pending) trackCheckout("closed", pending.offer.slug, centsOf(pending));
    setPending(null);
  };
  /** The shirt a bought pack opens in: the one the buyer cares about. */
  const paidShirt = stars?.find((s) => s.pack.id === result?.star?.id)?.shirt ?? 0;

  const overlays = (
    <>
      {pending?.kind === "star" && (
        <StarPackWindow key={pending.pack.id} pack={pending.pack} shirt={pending.shirt} onClose={closeSheet}
          buy={{ cents: pending.offer.priceCents, busy: starting || refreshing, locked: starting, confirm: () => void confirm(null) }} />
      )}
      {openedStar && <StarPackWindow key={`mine-${openedStar.pack.id}`} pack={openedStar.pack} shirt={openedStar.shirt} onClose={() => setOpenedId(null)} />}
      <ConfirmSheet pending={pending?.kind === "star" ? null : pending} onClose={closeSheet} onConfirm={(picked) => void confirm(picked)} busy={starting || refreshing} locked={starting}
        choice={choice} setChoice={setChoice} />

      {back.sessionId && !result && !purchase?.voided && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-x-4 bottom-24 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-xl bg-store-card px-4 py-3 shadow-lg md:bottom-8" role="status" data-rm-processing>
          <Loader2 className="size-5 shrink-0 animate-spin text-brand-yellow" />
          <span className={cn("text-sm text-white", back.slow && "text-white/70")}>{back.slow ? t("store.rm.processingSlow") : t("store.rm.processing")}</span>
        </div>,
        document.body,
      )}

      <AnimatePresence>
        {result && result.session !== collected && (result.star
          ? <StarPackWindow key="star" pack={result.star} shirt={paidShirt} onClose={finish} />
          : paidChest
          ? <PackLookContext.Provider key="chest" value={paidLook}><ChestOpening tier={paidChest.tier} name={t(TIER_NAME_KEY[paidChest.tier])} entries={paidChest.entries} onClose={finish} /></PackLookContext.Provider>
          : <CoinRollUp key="coins" coins={result.totalCoins} onClose={finish} />)}
      </AnimatePresence>
    </>
  );

  /** A signed-in buyer this account or device has no offer for: shown, not sold. */
  const unavailable = (slug: string) => signedIn && (!offerBySlug.has(slug) || (nativeStore && !device.price(slug)));
  return { signedIn, packs, chests, stars: stars ?? NO_STARS, openStar, offers, offerBySlug, buyLabel, unavailable, open, isLoading, products, productsQuery, offersQuery, device, wallet, overlays };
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
        <h3 className="text-3xl" style={H}>{t("store.rm.title")}</h3>
        <div className="space-y-3 rounded-2xl bg-line/30 p-4">
          {wallet && <div className="flex items-center gap-2 text-xl font-bold tabular-nums">
            <CoinIcon size={24} />{wallet.coins.toLocaleString(locale)}
          </div>}
          <p role="status" className="text-sm text-white">
            {t(loading ? "common.loading" : "deviceStore.topUpsUnavailable")}
          </p>
          <button type="button" disabled={loading} onClick={() => {
            device.retry?.();
            void productsQuery.refetch();
            void offersQuery.refetch();
          }} className="min-h-12 rounded-xl bg-raised px-5 py-2 text-sm font-bold disabled:opacity-60">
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
          <OfferRows chests={[]} offerBySlug={NO_OFFERS} price={(_, cents) => formatUsd(cents)} disabled={() => true} onChest={() => {}} onPack={() => {}}
            packs={coinPacksFrom([
              // The packs as the catalogue has them: a slug is an id and keeps its first amount.
              { slug: "s3_coins_8500", priceCents: 499, type: "coin_pack", metadata: { season: 3, coins: 10000 } },
              { slug: "s3_coins_18000", priceCents: 999, type: "coin_pack", metadata: { season: 3, coins: 22000 } },
              { slug: "s3_coins_38000", priceCents: 1999, type: "coin_pack", metadata: { season: 3, coins: 50000 } },
            ])} />
        )}
      </ShelfFallback>
  );

  return (
    <section id="coins" className="scroll-mt-44 space-y-5 md:scroll-mt-28" data-store-coins data-rm-tier={offers?.tier ?? ""}>
      <div>
        <h3 className="text-3xl text-white sm:text-3xl" style={H}>{t("store.rm.title")}</h3>
        {!nativeStore && <p className="mt-1.5 text-sm text-white/70 sm:text-base" style={H}>{t("store.rm.subtitle")}</p>}
      </div>

      <OfferRows chests={chests} packs={packs} offerBySlug={offerBySlug} price={buyLabel} disabled={unavailable}
        onChest={(chest, offer) => open(offer && !offer.claimed ? { kind: "chest", chest, offer } : null)}
        onPack={(pack, offer) => open(offer ? { kind: "pack", pack, offer } : null)} />

      {SEASON_ROAD_ENABLED && <PassStrip />}

    </section>
  );
}
