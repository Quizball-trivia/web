"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { motion } from "motion/react";

import { CountryFlag } from "@/components/CountryFlag";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { cn } from "@/lib/utils";
import { H, LineIcon, TIER_COLOR, TIER_NAME_KEY, useLineText } from "./ChestContents";
import { TOXIC, TOXIC_CELEBRATIONS, TOXIC_EMOTES, TOXIC_REEL, clipOf } from "@/features/store/toxic/catalog";
import { useSeen } from "@/features/store/toxic/ToxicClip";
import { ToxicReel } from "@/features/store/toxic/ToxicReel";
import { useBuyer } from "./LinePreview";
import css from "./offerCards.module.css";
import { Juggler } from "./Juggler";
import { nativeStore } from "@/features/store/nativeBilling";
import { backdropOf, ballOf, slugOf } from "./openings/shared";
import { useFanKitLook } from "./fanKitLook";
import { PackLookContext, usePackLook } from "./packLook";
import { formatUsd, type ChestTier, type ChestView, type CoinPackView, type RealMoneyOffer } from "./realMoney";

const CARD = "font-poppins text-white w-full rounded-[18px] border-[3px] text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page disabled:cursor-not-allowed";
/** A card's turn (ms); a bundle's is long enough for its player to show a trick or two. */
const TURN = 1500;
const BUNDLE_TURN = 5300;
const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

/** The card's floor: the tier's colour, and a brighter slanted band the goods stand on. */
const GROUND: Record<ChestTier, { floor: string; band: string; edge: string }> = {
  starter_kit: { floor: "#0A3A66", band: "#1C86D1", edge: "#FFFFFF" },
  season_set: { floor: "#0B1130", band: backdropOf(TIER_COLOR.season_set.main).fill, edge: TIER_COLOR.season_set.main },
  fan_kit: { floor: "#1B0A33", band: TIER_COLOR.fan_kit.main, edge: "#FFFFFF" },
  toxic_cards: { floor: TOXIC.floor, band: TOXIC.main, edge: "#FFFFFF" },
};

/** Which card shows off now: one after another once the row is on screen; again and again only where nothing can hover. */
function useTease(row: RefObject<HTMLElement | null>, bundles: number, packs: number): number {
  const count = bundles + packs;
  const [turn, setTurn] = useState(-1);
  const reduce = usePrefersReducedMotion();
  useEffect(() => {
    const el = row.current;
    if (!el || count === 0 || typeof IntersectionObserver === "undefined" || reduce) return;
    const hovers = window.matchMedia("(hover: hover)").matches;
    let timer = 0;
    let over = false;
    const stop = () => {
      window.clearTimeout(timer);
      setTurn(-1);
    };
    const show = (i: number) => {
      setTurn(i < count ? i : -1);
      if (i < count) timer = window.setTimeout(() => show(i + 1), i < bundles ? BUNDLE_TURN : TURN);
      else if (hovers) over = true;
      else timer = window.setTimeout(() => show(0), 5000);
    };
    const seen = new IntersectionObserver(([entry]) => {
      stop();
      if (entry?.isIntersecting && !over) timer = window.setTimeout(() => show(0), 1100);
    }, { threshold: 0.35 });
    const onEnter = () => {
      if (!hovers) return;
      over = true;
      stop();
    };
    seen.observe(el);
    el.addEventListener("pointerenter", onEnter);
    return () => {
      window.clearTimeout(timer);
      seen.disconnect();
      el.removeEventListener("pointerenter", onEnter);
    };
  }, [row, bundles, count, reduce]);
  return reduce ? -1 : turn;
}

/** What a reduced offer costs without its launch price; null when nothing is reduced (or the device's store sets the price). */
export function fullPrice(offer: RealMoneyOffer | undefined): string | null {
  if (nativeStore || !offer?.launch || offer.launch.thenPriceCents <= offer.quote.priceCents) return null;
  return formatUsd(offer.launch.thenPriceCents);
}

/** The full price struck through, before the price paid now. The launch note beside it says both in words, so it is not read out. */
export function StruckPrice({ price, className }: { price: string | null; className?: string }) {
  if (!price) return null;
  return <s aria-hidden dir="ltr" data-full-price className={cn("font-semibold tabular-nums decoration-2 [text-decoration-color:#E11D48]", className)}>{price}</s>;
}

function Price({ label, full = null, disabled }: { label: string; full?: string | null; disabled: boolean }) {
  return (
    <span className={cn(css.price, "relative flex min-h-10 w-full items-center justify-center gap-2 overflow-hidden rounded-[12px] bg-brand-yellow px-1.5 py-1 text-center tabular-nums text-black sm:min-h-11", label.length > 9 ? "text-[11px] sm:text-[15px]" : "text-[15px] sm:text-[17px]", disabled && "opacity-50")} style={{ ...H, fontWeight: 700, lineHeight: 1.15 }}>
      <StruckPrice price={full} className="text-[0.82em] text-black/65" />
      {full ? <span>{label}</span> : label}
    </span>
  );
}

interface BundleCardProps { chest: ChestView; offer: RealMoneyOffer | undefined; price: string; disabled: boolean; tease?: boolean; index?: number; onBuy: () => void }

/** A bundle's card; the Fan Kit's is in its player's club colours. */
function BundleCard(props: BundleCardProps) {
  const look = useFanKitLook(props.chest.tier === "fan_kit", props.chest.fanKit);
  return <PackLookContext.Provider value={look}><BundleOffer {...props} /></PackLookContext.Provider>;
}

/** How long each shirt stays on the Fan Kit's player (ms). */
const WEAR_MS = 3_400;

/** The buyer's own player in the bundle's shirts, one after the other, with a ball to juggle. */
export function PlayerArt({ chest, on, able, index }: { chest: ChestView; on: boolean; able: boolean; index: number }) {
  const buyer = useBuyer();
  const look = usePackLook(chest.tier);
  const { band, edge } = look ?? GROUND[chest.tier];
  const all = [...chest.lines, ...chest.options];
  const shirts = all.flatMap((line) => (line.kind === "jersey" ? [line] : []));
  const ball = ballOf(all);
  // No ball in the Fan Kit: the player brings their own, waiting beside them.
  const picture = ball ? ballImage(ball.itemId as BallStyle) : chest.tier === "fan_kit" ? ballImage("classic") : null;
  const [box, seen] = useSeen<HTMLSpanElement>();
  const reduce = usePrefersReducedMotion();
  const [turn, setTurn] = useState(0);
  const changing = seen && !reduce && shirts.length > 1;
  useEffect(() => {
    if (!changing) return;
    const timer = window.setInterval(() => setTurn((n) => n + 1), WEAR_MS);
    return () => window.clearInterval(timer);
  }, [changing]);
  const at = shirts.length > 0 ? turn % shirts.length : 0;
  const shirt = shirts[at];
  const player = shirt ? { ...buyer, jersey: shirt.itemId } : buyer;
  // The club's shirt is the first one; whose shirt it is stands out beside it.
  const badge = (mine: boolean) => cn("absolute z-[1] origin-center transition-transform duration-300", mine ? "scale-125" : "scale-90");
  return (
    <span ref={box} className="absolute inset-0 block" data-bundle-art data-wearing={shirt?.itemId}>
      <span className={cn(css.ground, "absolute inset-y-0 left-[24%] w-[52%] border-x-[4px]")} style={{ backgroundColor: band, borderColor: edge }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static crest. */}
      {look?.crest && <img src={look.crest} alt="" draggable={false} className={cn(badge(at === 0), "left-[5%] top-[7%] h-[24%] object-contain")} />}
      {look?.flag && <CountryFlag code={look.flag} className={cn(badge(at > 0), "right-[6%] top-[9%] rounded-[4px] text-[clamp(26px,9cqw,40px)] shadow-md")} style={{ position: "absolute", backgroundSize: "cover" }} />}
      <span className="absolute inset-x-0 bottom-[4%] top-[4%] flex items-end justify-center [container-type:size]">
        <motion.span key={shirt?.itemId ?? "own"} className="block" style={{ originY: 1 }} initial={turn > 0 ? { scaleX: 0.2, scaleY: 1.06 } : false} animate={{ scaleX: 1, scaleY: 1 }} transition={{ type: "spring", stiffness: 420, damping: 17 }}>
          <Juggler customization={player} ball={picture} on={on} able={able} show={index} width="min(62cqw,48cqh)" />
        </motion.span>
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static ball picture. */}
      {picture && <img src={picture} alt="" draggable={false} data-pack-ball className="absolute bottom-[4%] right-[9%] w-[17%]" />}
    </span>
  );
}

const KA_MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];
/** Browsers without Georgian dates would write "Jan 7" into a Georgian sentence. */
const dayMonth = (day: Date, locale: string) => (locale === "ka"
  ? `${day.getDate()} ${KA_MONTHS[day.getMonth()]}`
  : new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(day));

/** Until when a launch price lasts, as a day where the buyer is, and what it costs then. */
export function useLaunchNote(offer: RealMoneyOffer | undefined): string | null {
  const { t, locale } = useLocale();
  if (nativeStore || !offer?.launch) return null;
  // (It ends at midnight: the day it lasts through is the one before.)
  const date = dayMonth(new Date(Date.parse(offer.launch.until) - 1), locale);
  return t("store.rm.launch", { date, price: formatUsd(offer.launch.thenPriceCents) });
}

/**
 * A bundle: what is in it, being used (the buyer's own player in the kit's shirts, or the Toxic Cards as they play in a
 * match), its name, the price. Two of them stand side by side, on a phone too; a wide one lies down.
 */
function BundleOffer({ chest, offer, price, disabled, tease = false, index = 0, onBuy }: BundleCardProps) {
  const { t } = useLocale();
  const text = useLineText();
  const look = usePackLook(chest.tier);
  const { floor } = look ?? GROUND[chest.tier];
  const name = t(TIER_NAME_KEY[chest.tier]);
  const claimed = offer?.claimed === true;
  const toxic = chest.tier === "toxic_cards";
  const items = chest.lines.filter((line) => line.kind !== "coins");
  const launch = useLaunchNote(claimed ? undefined : offer);
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const able = !disabled && !claimed;
  const subtitle = toxic ? t("store.toxic.tagline", { celebrations: TOXIC_CELEBRATIONS, emotes: TOXIC_EMOTES }) : look?.subtitle;
  // Bought: the Fan Kit is done, the Toxic Cards still have something to set.
  const shut = disabled || (claimed && !toxic);
  return (
    <div className="@container min-w-0">
      <button type="button" onClick={onBuy} disabled={shut}
        onPointerEnter={(event) => setPointed(event.pointerType === "mouse")} onPointerLeave={() => setPointed(false)}
        onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))} onBlur={() => setFocused(false)}
        data-store-bundle={chest.slug} data-claimed={claimed || undefined} data-tease={(tease && able) || undefined}
        className={cn(CARD, css.offer, "flex h-full flex-col overflow-hidden @[400px]:min-h-[250px] @[400px]:flex-row", claimed && !toxic && "opacity-60")} style={{ ...vars({ "--i": index }), backgroundColor: floor, borderColor: (look ?? TIER_COLOR[chest.tier]).main }}>
        <span className="relative block aspect-[1/0.98] w-full shrink-0 overflow-hidden @[400px]:aspect-auto @[400px]:w-[52%] @[400px]:self-stretch" aria-hidden>
          {toxic ? <ToxicReel className="absolute inset-0" emote={84} /> : <PlayerArt chest={chest} on={pointed || focused || tease} able={able} index={index} />}
        </span>
        <span className="relative flex min-w-0 flex-1 flex-col gap-1.5 px-2.5 pb-2.5 pt-2.5 @[400px]:justify-center @[400px]:gap-2.5 @[400px]:p-4">
          <span className="text-[clamp(16px,9.4cqw,19px)] uppercase [overflow-wrap:anywhere] @[400px]:text-[clamp(20px,5.4cqw,28px)]" style={{ ...H, fontWeight: 800, lineHeight: 1.05 }}>{name}</span>
          {subtitle && <span className="text-[11px] font-semibold leading-[1.25] text-white/85 [overflow-wrap:anywhere] @[400px]:text-[14px]">{subtitle}</span>}
          {chest.coins > 0 && (
            <span className="flex w-fit items-center gap-1 text-[14px] tabular-nums @[400px]:text-[20px]" style={H}>
              <CoinIcon size={18} />{chest.coins.toLocaleString()}<span className="sr-only"> {t("common.altCoins")}</span>
            </span>
          )}
          {toxic && (
            <span className="grid max-w-[260px] grid-cols-4 gap-1 @[400px]:gap-1.5" aria-hidden>
              {TOXIC_REEL.map(({ art }, n) => (
                // eslint-disable-next-line @next/next/no-img-element -- small static stills.
                <img key={art} src={clipOf(art).still} alt="" loading="lazy" draggable={false} className={cn(css.tile, "aspect-square w-full rounded-[7px] object-cover")} style={vars({ "--n": n })} />
              ))}
            </span>
          )}
          {!toxic && (
            <span className="flex flex-wrap items-center gap-1 @[400px]:gap-1.5">
              {chest.options.length > 0 && (
                <span className={cn(css.tile, "flex items-center -space-x-4")} title={t("store.rm.pickLine", { count: chest.options.length })} style={vars({ "--n": 0 })}>
                  {chest.options.map((option) => <LineIcon key={option.slug} line={option} size={30} />)}
                  <span className="sr-only">{t("store.rm.pickLine", { count: chest.options.length })}</span>
                </span>
              )}
              {items.map((line, n) => (
                <span key={slugOf(line)} className={cn(css.tile, "flex items-center rounded-[10px] bg-surface-page")} title={text(line).name} style={vars({ "--n": n + 1 })}>
                  <LineIcon line={line} size={30} /><span className="sr-only">{text(line).name}</span>
                </span>
              ))}
            </span>
          )}
          {/* A Fan Kit without a club isn't "once per account": setting a club opens the next one, so it says nothing. */}
          {/* A claimed bundle says so here and has no price: its label is a sentence in some languages, too long for the button. */}
          {(claimed || (offer?.limit && !(offer.fanKit && !offer.fanKit.club))) && (
            <span className={cn("flex w-fit items-center gap-1 rounded-full bg-black/35 px-2 py-1 text-[9px] uppercase text-white @[400px]:text-[11px]", !claimed && "@max-[399px]:sr-only")} style={H}>
              {claimed && <Check aria-hidden size={12} strokeWidth={3} />}
              {t(claimed ? "store.rm.claimed" : offer?.limit === "season" ? "store.rm.onceSeasonTag" : offer?.fanKit ? "store.rm.onceClubTag" : "store.rm.onceTag")}
            </span>
          )}
          <span className="mt-auto flex flex-col gap-1.5 pt-0.5 @[400px]:mt-0">
            {!claimed && <Price label={price} full={fullPrice(offer)} disabled={disabled} />}
            {launch && <span className="text-center text-[10px] font-semibold leading-tight text-white/80 @[400px]:text-[12px]" data-launch>{launch}</span>}
            {claimed && toxic && <Price label={t("store.equip")} disabled={false} />}
          </span>
        </span>
      </button>
    </div>
  );
}

/** Loose coins around a pack's art: where they lie, and how far they jump. A bigger pack has more. */
const LOOSE = [
  { x: 4, y: 74, s: 24, dx: "-70%", dy: "-270%" }, { x: 76, y: 78, s: 22, dx: "90%", dy: "-300%" }, { x: 40, y: 86, s: 20, dx: "-30%", dy: "-480%" },
  { x: 86, y: 58, s: 18, dx: "60%", dy: "-330%" }, { x: -4, y: 56, s: 18, dx: "-60%", dy: "-330%" }, { x: 22, y: 88, s: 18, dx: "-190%", dy: "-140%" },
  { x: 60, y: 88, s: 20, dx: "210%", dy: "-130%" }, { x: 50, y: 6, s: 16, dx: "60%", dy: "-130%" }, { x: 12, y: 20, s: 16, dx: "-40%", dy: "-160%" },
];

/** A coin pack's picture with its loose coins. Fills its (square) box. */
function CoinArt({ art, size }: { art: string; size: number }) {
  return (
    <span className="relative block size-full" aria-hidden>
      {LOOSE.slice(0, 3 + size * 3).map((coin, n) => (
        // eslint-disable-next-line @next/next/no-img-element -- the coin icon, sized by its box.
        <img key={n} src="/assets/store/coin_handful.webp" alt="" draggable={false} className={cn(css.loose, "absolute", n < 3 && "z-10")}
          style={{ ...vars({ "--dx": coin.dx, "--dy": coin.dy, "--r": `${(n * 47) % 60 - 30}deg`, "--n": n }), left: `${coin.x}%`, top: `${coin.y}%`, width: `${coin.s}%` }} />
      ))}
      <span className={cn(css.coins, "absolute inset-0")}><Image src={art} alt="" fill sizes="160px" className="object-contain" draggable={false} /></span>
    </span>
  );
}

/** The buy window's picture of a coin pack, its coins in the air. */
export function CoinStage({ pack }: { pack: CoinPackView | null }) {
  if (!pack) return null;
  const { band } = COIN_GROUND[2]!;
  return (
    <div className="relative flex h-[190px] items-end justify-center overflow-hidden rounded-[16px] bg-black/30 pb-4" data-store-coin-stage>
      <span className="absolute inset-y-0 left-[24%] w-[52%] -skew-x-12" style={{ backgroundColor: band }} aria-hidden />
      <span className={cn(css.offer, css.arrive, "block size-[124px]")} data-tease><CoinArt art={pack.art} size={2} /></span>
    </div>
  );
}

const COIN_GROUND = [{ floor: "#23104A", band: "#4A1C8C" }, { floor: "#33105C", band: "#7A1AB8" }, { floor: "#4A0D66", band: "#BA02E8" }];

/** How many more coins a dollar buys here than in the smallest pack, in whole percent. */
export function extraCoins(pack: { coins: number; cents: number }, smallest: { coins: number; cents: number }): number {
  if (pack.cents <= 0 || smallest.coins <= 0) return 0;
  return Math.floor(((pack.coins / pack.cents) / (smallest.coins / smallest.cents) - 1) * 100);
}

/** A coin pack: the bigger it is, the brighter the card and the more coins around it. `narrow`: beside the bundle, upright at every width. */
function CoinPackCard({ pack, size, narrow = false, extra = 0, price, disabled, tease = false, index = 0, onBuy }: { pack: CoinPackView; size: number; narrow?: boolean; extra?: number; price: string; disabled: boolean; tease?: boolean; index?: number; onBuy: () => void }) {
  const { t } = useLocale();
  const { floor, band } = COIN_GROUND[Math.min(size, COIN_GROUND.length - 1)]!;
  return (
    <button type="button" onClick={onBuy} disabled={disabled} data-store-pack={pack.slug} data-tease={(tease && !disabled) || undefined}
      className={cn(CARD, css.offer, "flex h-full flex-col items-center gap-2 px-2 pb-2 pt-4", narrow ? "md:justify-center lg:px-3 lg:pb-3" : "lg:flex-row lg:gap-3 lg:px-4 lg:py-3")}
      style={{ ...vars({ "--i": index }), backgroundColor: floor, borderColor: pack.tag ? "#FFE500" : band }}>
      <span className="absolute inset-0 overflow-hidden rounded-[15px]" aria-hidden>
        <span className={cn(css.ground, "absolute inset-y-0 start-[18%] w-[64%]", !narrow && "lg:start-[4%] lg:w-[40%]")} style={{ backgroundColor: band }} />
        <span className={cn(css.shine, "absolute inset-y-[-10%] w-[14%] -skew-x-12 bg-white/25")} />
      </span>
      {pack.tag && (
        <span className="absolute bottom-[calc(100%-12px)] left-1/2 z-20 w-max max-w-[106%] -translate-x-1/2 text-balance rounded-[11px] bg-brand-yellow px-2 py-1 text-center text-[9px] uppercase text-black sm:px-2.5 sm:text-[12px]" style={H}>
          {t(pack.tag === "popular" ? "store.rm.popular" : "store.rm.bestValue")}
        </span>
      )}
      <span className={cn(css.arrive, "relative aspect-square w-[70%] max-w-[108px] shrink-0", narrow ? "md:my-auto" : "lg:w-[38%]")}>
        <CoinArt art={pack.art} size={size} />
        {extra > 0 && (
          <span className={cn(css.sticker, "absolute -end-[14%] top-0 z-20 rounded-[8px] bg-white px-1.5 py-1 text-[12px] text-black sm:text-[15px]")} style={{ ...H, fontWeight: 800 }} data-store-extra>
            <bdi dir="ltr" className="tabular-nums">+{extra}%</bdi><span className="sr-only"> {t("common.altCoins")}</span>
          </span>
        )}
      </span>
      <span className={cn("relative mt-auto flex w-full min-w-0 flex-col items-center gap-2", !narrow && "lg:my-auto lg:flex-1 lg:gap-2.5")}>
        <span className="flex items-center gap-1 whitespace-nowrap text-[clamp(13px,4.2vw,17px)] tabular-nums sm:text-[clamp(15px,1.9vw,22px)]" style={{ ...H, fontWeight: 800 }}>
          <CoinIcon size={16} />{pack.coins.toLocaleString()}<span className="sr-only"> {t("common.altCoins")}</span>
        </span>
        <Price label={price} disabled={disabled} />
      </span>
    </button>
  );
}

/** Everything sold for real money: the bundles side by side, then the coin packs; one bundle alone shares its row with them where there is room. */
export function OfferRows({ chests, packs, offerBySlug, price, disabled, onChest, onPack }: {
  chests: readonly ChestView[];
  packs: readonly CoinPackView[];
  offerBySlug: ReadonlyMap<string, RealMoneyOffer>;
  price: (slug: string, cents: number) => string;
  disabled: (slug: string) => boolean;
  onChest: (chest: ChestView, offer: RealMoneyOffer | undefined) => void;
  onPack: (pack: CoinPackView, offer: RealMoneyOffer | undefined) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const turn = useTease(row, chests.length, packs.length);
  const beside = chests.length === 1 && packs.length > 0;
  const deal = (pack: CoinPackView) => ({ coins: pack.coins, cents: offerBySlug.get(pack.slug)?.quote.priceCents ?? pack.priceCents });
  return (
    <div ref={row} className={beside ? "grid gap-5 sm:gap-6 md:grid-cols-2 md:gap-4" : "space-y-5 sm:space-y-6"}>
      {chests.length > 0 && (
        <div className={cn("grid min-w-0 gap-2.5 sm:gap-4", chests.length > 1 && "grid-cols-2")} data-store-bundles>
          {chests.map((chest, i) => {
            const offer = offerBySlug.get(chest.slug);
            return <BundleCard key={chest.slug} chest={chest} offer={offer} index={i} tease={turn === i} price={price(chest.slug, chest.priceCents)} disabled={disabled(chest.slug)} onBuy={() => onChest(chest, offer)} />;
          })}
        </div>
      )}
      {packs.length > 0 && (
        <div className="grid min-w-0 grid-cols-3 gap-2 sm:gap-4" data-store-packs>
          {packs.map((pack, i) => (
            <CoinPackCard key={pack.slug} pack={pack} size={i} narrow={beside} index={chests.length + i} tease={turn === chests.length + i} price={price(pack.slug, pack.priceCents)} disabled={disabled(pack.slug)}
              // The phone app's prices are its device store's, not these cents.
              extra={nativeStore ? 0 : extraCoins(deal(pack), deal(packs[0]!))} onBuy={() => onPack(pack, offerBySlug.get(pack.slug))} />
          ))}
        </div>
      )}
    </div>
  );
}
