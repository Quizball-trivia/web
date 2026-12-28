"use client";

import { trackCoinItemOpened, trackItemPurchased } from "@/lib/analytics/game-events";
import { FIGURE_RATIO } from "@/components/AvatarFigure";
import { withLocalRewards } from "@/features/store/localMatchCatalogue";
import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, Flag, PartyPopper } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { CELEBRATION_LIST, CLASSIC_CELEBRATION, type Celebration } from "@/features/zone-match/zoneMatch.celebrations";
import { FULL_GROUND, FULL_H, FULL_W } from "@/features/zone-match/zoneMatch.fullBody";
import { BALL_STYLES, ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { useWebGL } from "@/features/zone-match/zoneMatch3d.webgl";
import { useBundleQuote } from "@/features/zone-match/api/zoneItems";
import { BUY_ERROR, useQuizMatchItems, type QuizMatchItems } from "./quizMatchItems";
import { cosmeticName } from "./cosmeticNames";
import {
  BALL_ITEMS,
  BUNDLES,
  BUNDLE_DISCOUNT,
  CELEBRATION_ITEMS,
  TIFO_ITEMS,
  bundlePrice,
  findItem,
  type CosmeticBundle,
  type CosmeticItem,
  type CosmeticKind,
  type Locker,
} from "./locker";
import { GRID, H, PURPLE, PricePill, SectionHeader, StoreCard } from "./CosmeticControls";
import { SearchGroup, SearchItem } from "@/features/store/search/StoreSearchProvider";
import { RarityDot, asItemRarity } from "@/features/store/rarity";
import { ROAD_COPY } from "@/features/season-road/copy";
import { ROAD_ITEM_ART, isRoadItemId } from "@/features/season-road/road";
import type { Locale } from "@/lib/i18n/locale-config";

/** The store search's section for each kind (the store sells them by slot). */
const COSMETIC_SECTION = { celebration: "celebrations", tifo: "tifos", ball: "balls" } as const;
import type { BallSlots } from "./BallSpinCanvas";
import { TifoPreview } from "./TifoPreview";
import { keepLoading } from "@/lib/recovery/keepLoading";

/* Prototype: the Quiz Match shop's goal celebrations and ball skins (see locker.ts), in the store's own card style.
   Every card previews itself: the ball spins (the match ball's shader), the celebration plays on your avatar. */

// Draws with three.js: loaded when a ball is picked, not with the Store.
const BallStance = dynamic(() => keepLoading(() => import("@/features/balls/BallStance")).then((m) => m.BallStance), {
  ssr: false,
  // Its size (the figure box less its cropped top), so the dialog does not grow when it arrives.
  loading: () => <div className="w-[190px]" style={{ aspectRatio: FIGURE_RATIO / 0.8 }} />,
});
const BallSpinCanvas = dynamic(() => import("./BallSpinCanvas"), { ssr: false, loading: () => null });

const CELEBRATION_BY_ID = new Map([...CELEBRATION_LIST, CLASSIC_CELEBRATION].map((c) => [c.id, c]));
/** A moment of each celebration that reads as it while it stands still (card at rest, chips, the confirm). */
const STILL_AT: Record<string, number> = { classic: 0.45, heart: 1.5, aeroplane: 1.2, shaka: 1.0, samba: 1.05, dab: 0.8, zen: 1.7, sky: 1.8, siu: 2.0 };

/* ── previews ────────────────────────────────────────────────────────── */

/** Your avatar doing a celebration: still on a telling frame, the whole move (looping) while `playing`. */
export function CelebrationFigure({ id, playing = false, className, customization: look }: { id: string; playing?: boolean; className?: string; customization?: AvatarCustomization | null }) {
  const mine = useAuthStore((s) => s.user?.avatar_customization ?? null) as AvatarCustomization | null;
  // Someone else's profile shows their look, not the viewer's.
  const customization = look === undefined ? mine : look;
  const celebration = CELEBRATION_BY_ID.get(id) ?? CLASSIC_CELEBRATION;
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const fig = useRef<HTMLDivElement>(null);
  const onEls = useCallback((next: FullBodyEls) => setEls(next), []);

  useLayoutEffect(() => {
    if (!els) return;
    const show = (c: Celebration, t: number) => {
      const f = c.frame(Math.min(t, c.length));
      applyFullBodyPose(els, f.body);
      if (fig.current) fig.current.style.transform = `translate(${f.shift.toFixed(1)}%, ${(-f.lift).toFixed(1)}%) rotate(${f.tilt.toFixed(1)}deg) rotateY(${f.spin.toFixed(0)}deg)`;
    };
    if (!playing) {
      show(celebration, STILL_AT[celebration.id] ?? celebration.length / 2);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const loop = celebration.length + 0.5;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      show(celebration, ((performance.now() - start) / 1000) % loop);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [els, celebration, playing]);

  return (
    <div className={cn("relative", className)} style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }}>
      <div ref={fig} className="size-full" style={{ transformOrigin: `50% ${(FULL_GROUND * 100).toFixed(1)}%` }}>
        <AvatarFullBody customization={customization} seed={0} onEls={onEls} style={{ height: "100%" }} movingArms="auto" />
      </div>
    </div>
  );
}

const SlotsContext = createContext<BallSlots | null>(null);

/** One ball, spinning in 3D (the shop's shared canvas draws it here); the 2D picture without WebGL. */
function SpinningBall({ id, className }: { id: BallStyle; className?: string }) {
  const slots = useContext(SlotsContext);
  const webgl = useWebGL();
  // One slot per mounted element, dropped with it (a callback ref's cleanup).
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el || !slots) return;
      slots.set(el, id);
      return () => {
        slots.delete(el);
      };
    },
    [slots, id],
  );
  if (!slots || webgl === false) {
    // eslint-disable-next-line @next/next/no-img-element -- a small static ball picture.
    return <img src={ballImage(id)} alt="" draggable={false} className={cn("aspect-square", className)} />;
  }
  return <div ref={ref} className={cn("aspect-square", className)} data-ball-slot={id} />;
}

/* ── cards ───────────────────────────────────────────────────────────── */

const itemName = (kind: CosmeticKind, item: CosmeticItem, locale: string) => cosmeticName(kind, item.id, locale) ?? item.name;
const bundleName = (bundle: CosmeticBundle, locale: string) => cosmeticName("bundle", bundle.id, locale) ?? bundle.name;

function RarityTag({ item }: { item: CosmeticItem }) {
  const { t } = useLocale();
  const rarity = asItemRarity(item.rarity);
  return <RarityDot rarity={rarity} label={rarity ? t(`cosmetics.rarity.${rarity}` as MessageKey) : undefined} />;
}

/** No price yet (the catalogue or the bundle's quote is loading): nothing to confirm. */
function PricePending() {
  return (
    <span className="flex h-9 w-full items-center justify-center rounded-[16px] bg-white/10 text-[12px] uppercase text-white/50 sm:h-[44px] sm:rounded-[20px] sm:text-[16px]" style={H} data-price-pending>…</span>
  );
}

/** The card's button: price to buy, Equip once it's yours, Equipped on the one you use. */
function ItemAction({ kind, item, my, onBuy, items }: { kind: CosmeticKind; item: CosmeticItem; my: Locker; onBuy: () => void; items: QuizMatchItems }) {
  const { t } = useLocale();
  // (A dev picker can set a ball you don't own: it isn't shown as equipped here.)
  // Until the locker is in, whether you own it is unknown: no Buy (it may be yours), no Equip.
  if (!items.ready) return <PricePending />;
  const equipped = my.owns(kind, item.id) && (kind === "ball" ? my.ball === item.id : kind === "tifo" ? my.tifo === item.id : my.celebration === item.id);
  const base = "flex h-9 w-full items-center justify-center gap-1.5 rounded-[16px] text-[12px] uppercase sm:h-[44px] sm:rounded-[20px] sm:text-[16px]";
  if (equipped) {
    return (
      <span className={cn(base, "bg-white text-black")} style={H} data-cosmetic-equipped>
        <Check className="size-4" strokeWidth={3} />
        {t("cosmetics.equipped")}
      </span>
    );
  }
  if (my.owns(kind, item.id)) {
    return (
      <button type="button" disabled={items.busy} onClick={() => void items.equip(kind, item.id)} className={cn(base, "border-[3px] text-white transition-colors hover:bg-white/10")} style={{ ...H, borderColor: PURPLE }} data-cosmetic-equip>
        {t("cosmetics.equip")}
      </button>
    );
  }
  const price = items.itemPrice(kind, item);
  return price === null ? <PricePending /> : <PricePill price={price} onBuy={onBuy} coins={items.coins} />;
}

function BallCard({ item, my, onBuy, items }: { item: CosmeticItem<BallStyle>; my: Locker; onBuy: () => void; items: QuizMatchItems }) {
  const { t, locale } = useLocale();
  return (
    <StoreCard cost={my.owns("ball", item.id) ? null : items.itemPrice("ball", item)} data={`ball-${item.id}`} title={equippedName("ball", item.id, locale)} subtitle={isRoadItemId(item.id) ? "Season Road" : !findItem("ball", item.id) ? "Local preview" : t(`cosmetics.ball.${item.id}` as MessageKey)} price={items.itemPrice("ball", item) ?? 0} onBuy={onBuy}
      art={<SpinningBall id={item.id} className="w-[58%] max-w-[118px]" />} corner={<RarityTag item={item} />}
      action={<ItemAction kind="ball" item={item} my={my} onBuy={onBuy} items={items} />} />
  );
}

function CelebrationCard({ item, my, onBuy, items }: { item: CosmeticItem; my: Locker; onBuy: () => void; items: QuizMatchItems }) {
  const { t, locale } = useLocale();
  const [playing, setPlaying] = useState(false);
  return (
    <div className="h-full" onPointerEnter={(e) => e.pointerType === "mouse" && setPlaying(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setPlaying(false)}>
      <StoreCard cost={my.owns("celebration", item.id) ? null : items.itemPrice("celebration", item)} data={`celebration-${item.id}`} title={equippedName("celebration", item.id, locale)} subtitle={isRoadItemId(item.id) ? "Season Road" : t(`cosmetics.celebration.${item.id}` as MessageKey)} price={items.itemPrice("celebration", item) ?? 0} onBuy={onBuy}
        art={
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={t("cosmetics.tapToPlay")} aria-pressed={playing}
            className="flex h-full max-h-[150px] min-h-[96px] w-full items-end justify-center overflow-visible pt-4" data-celebration-preview={item.id}>
            <CelebrationFigure id={item.id} playing={playing} className="h-full" />
          </button>
        }
        corner={<RarityTag item={item} />} action={<ItemAction kind="celebration" item={item} my={my} onBuy={onBuy} items={items} />} />
    </div>
  );
}

function TifoCard({ item, my, onBuy, items }: { item: CosmeticItem; my: Locker; onBuy: () => void; items: QuizMatchItems }) {
  const { t, locale } = useLocale();
  return (
    <StoreCard cost={my.owns("tifo", item.id) ? null : items.itemPrice("tifo", item)} data={`tifo-${item.id}`} title={equippedName("tifo", item.id, locale)} subtitle={isRoadItemId(item.id) ? "Season Road" : t(`cosmetics.tifo.${item.id}` as MessageKey)} price={items.itemPrice("tifo", item) ?? 0} onBuy={onBuy}
      art={<div className="flex h-full w-full items-center justify-center pt-2"><TifoPreview id={item.id} className="max-w-[220px]" /></div>}
      corner={<RarityTag item={item} />} action={<ItemAction kind="tifo" item={item} my={my} onBuy={onBuy} items={items} />} />
  );
}

/**
 * A bundle's price now: the server's exact quote (Season 3; signed out, its price with nothing owned), else the
 * prototype's own sum. `refused`: the server won't quote it (off sale since the catalogue loaded).
 */
function useBundlePrice(bundle: CosmeticBundle, my: Locker, items: QuizMatchItems): { price: number | null; missing: number; refused: boolean } {
  const slug = items.server ? items.bundleSlug(bundle) : null;
  const quote = useBundleQuote(slug, items.signedIn);
  if (!items.server) return { ...bundlePrice(my, bundle), refused: false };
  const missing = bundle.items.filter((id) => !my.owns(bundle.kind, id)).length;
  if (!items.signedIn) return { price: items.bundleListPrice(bundle), missing, refused: false };
  if (!items.ready) return { price: null, missing, refused: false };
  // No quote yet (loading): no price to confirm.
  return { price: quote.data?.price ?? null, missing: quote.data?.owned ? 0 : missing, refused: quote.isError };
}

/**
 * A bundle card in its search cell: registered with the price it shows (the server's quote, so "Can afford" agrees with
 * checkout), and not at all while that quote is refused (the card is gone).
 */
function BundleCell({ bundle, my, onBuy, items }: { bundle: CosmeticBundle; my: Locker; onBuy: (price: number) => void; items: QuizMatchItems }) {
  const quoted = useBundlePrice(bundle, my, items);
  if (quoted.refused) return null;
  return (
    <SearchItem section={COSMETIC_SECTION[bundle.kind]} itemKey={`bundle:${bundle.id}`}>
      <BundleCard bundle={bundle} quoted={quoted} onBuy={onBuy} />
    </SearchItem>
  );
}

function BundleCard({ bundle, quoted, onBuy }: { bundle: CosmeticBundle; quoted: { price: number | null; missing: number }; onBuy: (price: number) => void }) {
  const { t, locale } = useLocale();
  const { price, missing } = quoted;
  const [playing, setPlaying] = useState(false);
  const art =
    bundle.kind === "ball" ? (
      <div className="flex -space-x-3">
        {bundle.items.map((id, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- small static ball pictures.
          <img key={id} src={ballImage(id as BallStyle)} alt="" draggable={false} className="size-11 drop-shadow-[0_3px_4px_rgba(0,0,0,0.5)] sm:size-14" style={{ zIndex: 10 - i }} />
        ))}
      </div>
    ) : (
      // Side by side, not overlapped, and all of them play on hover or tap: the bundle shows every celebration in it.
      <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={t("cosmetics.tapToPlay")} aria-pressed={playing}
        onPointerEnter={(e) => e.pointerType === "mouse" && setPlaying(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setPlaying(false)}
        className="flex h-full max-h-[150px] min-h-[110px] w-full items-end justify-center gap-0.5 overflow-visible pt-2 sm:gap-1" data-bundle-preview={bundle.id}>
        {bundle.items.map((id) => <CelebrationFigure key={id} id={id} playing={playing} className="h-full" />)}
      </button>
    );
  const names = bundle.items.map((id) => itemName(bundle.kind, (bundle.kind === "ball" ? BALL_ITEMS : CELEBRATION_ITEMS).find((i) => i.id === id)!, locale)).join(" · ");
  return (
    <StoreCard data={`bundle-${bundle.id}`} title={bundleName(bundle, locale)} subtitle={t(`cosmetics.bundle.${bundle.id}` as MessageKey)} price={price ?? 0} onBuy={() => { if (price !== null) onBuy(price); }} art={art}
      note={
        <span className="flex flex-col items-center gap-1 text-center">
          <span className="line-clamp-2 text-[8px] uppercase leading-snug text-white/55 sm:text-[10px]" style={H}>{names}</span>
          <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-[8px] uppercase text-black sm:text-[10px]" style={H}>
            {t("cosmetics.bundleItems", { n: bundle.items.length, pct: Math.round(BUNDLE_DISCOUNT * 100) })}
          </span>
        </span>
      }
      action={missing ? (price === null ? <PricePending /> : undefined) : (
        <span className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[16px] bg-white/10 text-[12px] uppercase text-white/60 sm:h-[44px] sm:rounded-[20px] sm:text-[16px]" style={H}>
          <Check className="size-4" strokeWidth={3} />{t("cosmetics.allOwned")}
        </span>
      )} />
  );
}

/** The confirm's picture of a bundle, as its card shows it: every ball, or every celebration playing on your avatar. */
function BundlePreview({ bundle }: { bundle: CosmeticBundle }) {
  if (bundle.kind === "ball") {
    return (
      <div className="flex justify-center gap-2" data-confirm-preview={bundle.id}>
        {bundle.items.map((id) => (
          // eslint-disable-next-line @next/next/no-img-element -- the ball's static picture.
          <img key={id} src={ballImage(id as BallStyle)} alt="" draggable={false} className="size-[60px] drop-shadow-[0_3px_4px_rgba(0,0,0,0.5)] sm:size-[72px]" />
        ))}
      </div>
    );
  }
  return (
    <div className="flex h-[160px] w-full items-end justify-center gap-1 overflow-visible" data-confirm-preview={bundle.id}>
      {bundle.items.map((id) => <CelebrationFigure key={id} id={id} playing className="h-full" />)}
    </div>
  );
}

/* ── the sections ────────────────────────────────────────────────────── */

type Pending = { kind: CosmeticKind; item: CosmeticItem } | { bundle: CosmeticBundle; price: number };

/**
 * Celebrations, Balls and their bundles for the Quiz Match shop sheet. `canvasHost`: a
 * positioned box exactly round the sheet's scrolling area, for the spinning balls' canvas (none: still ball pictures).
 * `onBusy`: a confirm is open (Escape closes it, not the sheet). `match`: only the items whose `<kind>:<id>` it
 * accepts (the store's search); sections left empty are left out.
 */
export function CosmeticsSections({ canvasHost: host, onBusy, onError, match, only }: {
  canvasHost: HTMLElement | null;
  onBusy?: (busy: boolean) => void;
  onError?: (message: string | null) => void;
  match?: (key: string) => boolean;
  /** The store by slot: one kind only (its items, then its bundles). */
  only?: CosmeticKind;
}) {
  const { t, locale } = useLocale();
  const items = useQuizMatchItems();
  const { coins, my } = items;
  const [pending, setPending] = useState<Pending | null>(null);
  const [slots] = useState<BallSlots>(() => new Map());
  const webgl = useWebGL();
  useEffect(() => onBusy?.(pending !== null), [pending, onBusy]);
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPending(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);
  // The spinning balls' canvas runs only while the balls are near the screen.
  const [ballsNear, setBallsNear] = useState(false);
  const ballsRef = useCallback(
    (el: HTMLDivElement | null) => {
      // No canvas host (the store's static balls): nothing to start, and a toggle would re-render every card here.
      if (!el || !host || !webgl || typeof IntersectionObserver === "undefined") return;
      const observer = new IntersectionObserver(([entry]) => setBallsNear(entry.isIntersecting), { root: host, rootMargin: "300px 0px" });
      observer.observe(el);
      return () => observer.disconnect();
    },
    [host, webgl],
  );

  // The quote of now: it falls with each of its items bought.
  const quote = useBundleQuote(pending && "bundle" in pending && items.server ? items.bundleSlug(pending.bundle) : null, items.signedIn);
  const price = !pending ? 0 : "bundle" in pending ? quote.data?.price || pending.price : items.itemPrice(pending.kind, pending.item) ?? 0;
  const slugOf = (of: Pending) => ("bundle" in of ? items.bundleSlug(of.bundle) ?? of.bundle.id : items.itemSlug(of.kind, of.item) ?? of.item.id);
  const openItem = (next: Pending) => {
    trackCoinItemOpened(slugOf(next), "bundle" in next ? next.price : items.itemPrice(next.kind, next.item), coins);
    setPending(next);
  };
  const confirm = async () => {
    if (!pending || items.busy) return;
    if (!("bundle" in pending) && items.itemPrice(pending.kind, pending.item) === null) {
      setPending(null);
      onError?.(BUY_ERROR.unavailable);
      return;
    }
    const buying = pending;
    setPending(null);
    onError?.(null);
    const result = "bundle" in buying ? await items.buyBundle(buying.bundle, price) : await items.buyItem(buying.kind, buying.item.id, price);
    if (!result.ok) onError?.(BUY_ERROR[result.reason]);
    else trackItemPurchased(slugOf(buying), slugOf(buying), result.spent ?? price);
  };
  // Theirs by now (bought a moment ago, or in a bundle): nothing left to sell.
  const theirs = !!pending && ("bundle" in pending ? pending.bundle.items.every((id) => my.owns(pending.bundle.kind, id)) : my.owns(pending.kind, pending.item.id));
  const preview: ReactNode = !pending ? null : "bundle" in pending ? <BundlePreview bundle={pending.bundle} /> : pending.kind === "ball" ? (
    // You, a foot on the ball.
    <BallStance id={pending.item.id as BallStyle} className="w-[190px]" />
  ) : pending.kind === "tifo" ? (
    <TifoPreview id={pending.item.id} className="w-[260px]" />
  ) : (
    <CelebrationFigure id={pending.item.id} playing className="h-[170px]" />
  );

  // Cheapest first (the entry price within reach); the free default leads, owned items keep their place.
  const shown = <K extends CosmeticKind>(kind: K, list: CosmeticItem[]) =>
    withLocalRewards(kind, list)
      .filter((item) => items.offers(kind, item) && (!match || match(`${kind}:${item.id}`)))
      .map((item, i) => ({ item, i, price: item.rarity === "free" ? -1 : items.itemPrice(kind, item) ?? Number.MAX_SAFE_INTEGER }))
      .sort((a, b) => a.price - b.price || a.i - b.i)
      .map(({ item }) => item);
  const celebrations = shown("celebration", CELEBRATION_ITEMS);
  const tifos = shown("tifo", TIFO_ITEMS);
  const balls = shown("ball", BALL_ITEMS) as CosmeticItem<BallStyle>[];
  const bundles = BUNDLES.filter((bundle) => items.offersBundle(bundle) && (!only || bundle.kind === only) && (!match || match(`bundle:${bundle.id}`)));
  const want = (kind: CosmeticKind) => !only || only === kind;

  return (
    <SlotsContext.Provider value={host ? slots : null}>
      {webgl && host && ballsNear && createPortal(<BallSpinCanvas slots={slots} paused={pending !== null} />, host)}
      {/* One spacing for every section here (a kind's own section, then its bundles, never touching). */}
      <div className="flex flex-col gap-8">
      {want("celebration") && (!match || celebrations.length > 0) && <SearchGroup section="celebrations" keys={celebrations.map((item) => `celebration:${item.id}`)}>
      <section data-shop-section="celebrations">
        <SectionHeader title={t("cosmetics.celebrationsTitle")} subtitle={t("cosmetics.celebrationsSub")} />
        <div className={GRID}>
          {celebrations.map((item) => (
            <SearchItem key={item.id} section="celebrations" itemKey={`celebration:${item.id}`}>
              <CelebrationCard item={item} my={my} onBuy={() => openItem({ kind: "celebration", item })} items={items} />
            </SearchItem>
          ))}
        </div>
      </section>
      </SearchGroup>}
      {want("tifo") && (!match || tifos.length > 0) && <SearchGroup section="tifos" keys={tifos.map((item) => `tifo:${item.id}`)}>
      <section data-shop-section="tifos">
        <SectionHeader title={t("cosmetics.tifosTitle")} subtitle={t("cosmetics.tifosSub")} />
        <div className={GRID}>
          {tifos.map((item) => (
            <SearchItem key={item.id} section="tifos" itemKey={`tifo:${item.id}`}>
              <TifoCard item={item} my={my} onBuy={() => openItem({ kind: "tifo", item })} items={items} />
            </SearchItem>
          ))}
        </div>
      </section>
      </SearchGroup>}
      <div ref={ballsRef} className="flex flex-col gap-8">
      {want("ball") && (!match || balls.length > 0) && <SearchGroup section="balls" keys={balls.map((item) => `ball:${item.id}`)}>
      <section data-shop-section="balls">
        <SectionHeader title={t("cosmetics.ballsTitle")} subtitle={t("cosmetics.ballsSub")} />
        <div className={GRID}>
          {balls.map((item) => (
            <SearchItem key={item.id} section="balls" itemKey={`ball:${item.id}`}>
              <BallCard item={item} my={my} onBuy={() => openItem({ kind: "ball", item })} items={items} />
            </SearchItem>
          ))}
        </div>
      </section>
      </SearchGroup>}
      {((!match && !only) || bundles.length > 0) && <SearchGroup section={COSMETIC_SECTION[only ?? "ball"]} keys={bundles.map((bundle) => `bundle:${bundle.id}`)} cardsRegister>
      <section data-shop-section="cosmetic-bundles">
        <SectionHeader title={t("cosmetics.bundlesTitle")} subtitle={t("cosmetics.bundlesSub")} />
        <div className={GRID}>
          {bundles.map((bundle) => (
            <BundleCell key={bundle.id} bundle={bundle} my={my} items={items} onBuy={(cost) => openItem({ bundle, price: cost })} />
          ))}
        </div>
      </section>
      </SearchGroup>}
      </div>
      </div>
      <PurchaseConfirmModal open={!!pending && !theirs} onClose={() => setPending(null)} onConfirm={confirm}
        name={!pending ? "" : "bundle" in pending ? bundleName(pending.bundle, locale) : itemName(pending.kind, pending.item, locale)}
        price={price.toLocaleString()} priceInCoins affordable={coins === null || coins >= price} preview={preview}
        shortfall={pending && items.server && coins !== null ? { coins, price, slug: slugOf(pending) } : undefined} />
    </SlotsContext.Provider>
  );
}

/* ── before kick-off ─────────────────────────────────────────────────── */

/**
 * The name of what the locker says is equipped, in the viewer's language: the shop's item, a Season Road item (its own
 * earn-only set), or a ball the match draws. An id this build doesn't know gets its slot's word, never the
 * name of a different item.
 */
export function equippedName(kind: CosmeticKind, id: string, locale: Locale): string {
  const shop = findItem(kind, id);
  if (shop) return itemName(kind, shop, locale);
  const road = ROAD_COPY[locale] ?? ROAD_COPY.en;
  if (isRoadItemId(id) && ROAD_ITEM_ART[id].slot === kind) {
    const name = (road.items as Record<string, string>)[id];
    if (name) return name;
  }
  const style = kind === "ball" ? BALL_STYLES.find((b) => b.id === id) : undefined;
  return style?.label ?? road.slots[kind];
}

/** "Your ball · Your celebration" chips for the pick screen, each with a Change that opens the shop at its section. */
export function LoadoutChips({ onChange }: { onChange: (section: "balls" | "celebrations" | "tifos") => void }) {
  const { t, locale } = useLocale();
  const { my, ready } = useQuizMatchItems();
  const ball = { id: my.ball, name: equippedName("ball", my.ball, locale) };
  const ballDrawn = BALL_STYLES.some((b) => b.id === my.ball);
  const celebration = { name: equippedName("celebration", my.celebration, locale) };
  const tifo = { name: equippedName("tifo", my.tifo, locale) };
  const chip = (label: string, name: string, icon: ReactNode, section: "balls" | "celebrations" | "tifos") => (
    <button type="button" onClick={() => onChange(section)} data-loadout-chip={section}
      className="group inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] py-1 pl-1 pr-3 text-left transition-colors hover:bg-white/[0.12]">
      <span className="flex size-7 items-center justify-center overflow-hidden rounded-full bg-black/30">{icon}</span>
      <span className="flex flex-col">
        <span className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white/45">{label}</span>
        <span className="text-[12px] uppercase leading-none text-white" style={H}>{name}</span>
      </span>
      <span className="ml-1 font-poppins text-[10px] font-bold uppercase text-brand-yellow group-hover:underline">{t("cosmetics.change")}</span>
    </button>
  );
  return (
    <div className="flex flex-wrap items-center justify-center gap-2" data-loadout-chips>
      {chip(
        t("cosmetics.yourBall"),
        ready ? ball.name : "…",
        // eslint-disable-next-line @next/next/no-img-element -- the ball's small picture.
        <img src={ballImage(ready && ballDrawn ? (ball.id as BallStyle) : "classic")} alt="" className="size-6" />,
        "balls",
      )}
      {chip(t("cosmetics.yourCelebration"), ready ? celebration.name : "…", <PartyPopper className="size-4 text-brand-yellow" />, "celebrations")}
      {chip(t("cosmetics.yourTifo"), ready ? tifo.name : "…", <Flag className="size-4 text-brand-yellow" />, "tifos")}
    </div>
  );
}
