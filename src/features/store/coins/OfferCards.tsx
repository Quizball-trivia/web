"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import Image from "next/image";
import { Check } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { cn } from "@/lib/utils";
import { H, LineIcon, TIER_COLOR, TIER_NAME_KEY, useLineText } from "./ChestContents";
import { lineEntry, useBuyer } from "./LinePreview";
import css from "./offerCards.module.css";
import { Juggler } from "./Juggler";
import { nativeStore } from "@/features/store/nativeBilling";
import { backdropOf, ballOf, colorOf, shirtOf, slugOf } from "./openings/shared";
import { useFanKitLook } from "./fanKitLook";
import { PackLookContext, usePackLook } from "./packLook";
import { PACK_BODY_ON, PACK_SEAL, PackFront } from "./PackArt";
import type { ChestLine, ChestTier, ChestView, CoinPackView, ItemLine, RealMoneyOffer } from "./realMoney";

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

function tilt(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const box = el.getBoundingClientRect();
  el.style.setProperty("--ry", `${((event.clientX - box.left) / box.width - 0.5) * 34}deg`);
  el.style.setProperty("--rx", `${(0.5 - (event.clientY - box.top) / box.height) * 22}deg`);
}
function level(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--rx");
  event.currentTarget.style.removeProperty("--ry");
}

function Price({ label, disabled }: { label: string; disabled: boolean }) {
  return (
    <span className={cn(css.price, "relative flex min-h-10 w-full items-center justify-center overflow-hidden rounded-[12px] bg-brand-yellow px-1.5 py-1 text-center tabular-nums text-black sm:min-h-11", label.length > 9 ? "text-[11px] sm:text-[15px]" : "text-[15px] sm:text-[17px]", disabled && "opacity-50")} style={{ ...H, fontWeight: 700, lineHeight: 1.15 }}>
      {label}
    </span>
  );
}

/** Where the cards climbing out of the torn top go. */
const FAN = [{ dx: "-46%", dy: "-52%", r: "-17deg" }, { dx: "46%", dy: "-52%", r: "17deg" }, { dx: "0%", dy: "-70%", r: "0deg" }];

function CardPicture({ line }: { line: ItemLine }) {
  const buyer = useBuyer();
  const src = line.kind === "jersey" ? line.asset : line.kind === "cosmetic" && line.slot === "ball" ? ballImage(line.itemId as BallStyle) : null;
  // eslint-disable-next-line @next/next/no-img-element -- flat jersey and ball art, as the store shows it.
  if (src) return <img src={src} alt="" draggable={false} className="mx-auto mt-[7%] w-[80%] object-contain" />;
  return <span className="mx-auto mt-[4%] block aspect-square w-[88%]"><ItemThumb entry={lineEntry(line)} owner={buyer} still /></span>;
}

function OpeningPack({ tier, name, lines }: { tier: ChestTier; name: string; lines: readonly ChestLine[] }) {
  const celebration = lines.find((l): l is ItemLine => l.kind === "cosmetic" && l.slot === "celebration");
  // The Fan Kit's second shirt (the country's) takes the ball's place: there is no ball in it.
  const second = ballOf(lines) ?? lines.filter((l): l is ItemLine => l.kind === "jersey")[1];
  const best = [celebration, second, shirtOf(lines)];
  return (
    <span className={cn(css.pack, "relative block aspect-[1/1.45] w-full")} data-store-pack-art>
      <span className={cn(css.seal, "absolute inset-0")}><PackFront tier={tier} name={name} lines={lines} style={{ clipPath: PACK_SEAL }} /></span>
      {best.map((line, n) => line && (
        <span key={slugOf(line)} className={cn(css.card, "absolute left-[21%] top-[15%] block aspect-[1/1.35] w-[58%] overflow-hidden rounded-[8%] border-[3px] border-white")}
          style={{ ...vars({ "--dx": FAN[n]!.dx, "--dy": FAN[n]!.dy, "--r": FAN[n]!.r, "--n": n }), backgroundColor: backdropOf(colorOf(line)).fill }}>
          <CardPicture line={line} />
        </span>
      ))}
      <PackFront tier={tier} name={name} lines={lines} style={{ clipPath: PACK_BODY_ON }}>
        <span className={cn(css.shine, "absolute inset-y-[-10%] w-[20%] -skew-x-12 bg-white/45")} />
      </PackFront>
    </span>
  );
}

interface BundleCardProps { chest: ChestView; offer: RealMoneyOffer | undefined; price: string; disabled: boolean; tease?: boolean; index?: number; onBuy: () => void }

/** A bundle's card; the Fan Kit's is in its player's club colours. */
function BundleCard(props: BundleCardProps) {
  const look = useFanKitLook(props.chest.tier === "fan_kit", props.chest.fanKit);
  return <PackLookContext.Provider value={look}><BundleOffer {...props} /></PackLookContext.Provider>;
}

/** A bundle: its foil pack, the buyer's own player in its shirt, what else is inside, the price. */
function BundleOffer({ chest, offer, price, disabled, tease = false, index = 0, onBuy }: BundleCardProps) {
  const { t } = useLocale();
  const text = useLineText();
  const buyer = useBuyer();
  const look = usePackLook(chest.tier);
  const { floor, band, edge } = look ?? GROUND[chest.tier];
  const name = t(TIER_NAME_KEY[chest.tier]);
  const claimed = offer?.claimed === true;
  const all = [...chest.lines, ...chest.options];
  const shirt = shirtOf(all);
  const player = shirt ? { ...buyer, jersey: shirt.itemId } : buyer;
  const items = chest.lines.filter((line) => line.kind !== "coins");
  const ball = ballOf(all);
  // No ball in the Fan Kit: the player brings their own, waiting beside them.
  const ownBall = chest.tier === "fan_kit" && !ball;
  const picture = ball ? ballImage(ball.itemId as BallStyle) : ownBall ? ballImage("classic") : null;
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const able = !disabled && !claimed;
  return (
    <div className="[container-type:inline-size]">
      <button type="button" onClick={onBuy} disabled={disabled || claimed} onPointerMove={tilt}
        onPointerEnter={(event) => setPointed(event.pointerType === "mouse")} onPointerLeave={(event) => { level(event); setPointed(false); }}
        onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))} onBlur={() => setFocused(false)}
        data-store-bundle={chest.slug} data-claimed={claimed || undefined} data-tease={(tease && !claimed && !disabled) || undefined}
        className={cn(CARD, css.offer, css.bundle, "flex h-full min-h-[calc(var(--u)*52)] items-stretch", claimed && "opacity-60")} style={{ ...vars({ "--i": index }), backgroundColor: floor, borderColor: (look ?? TIER_COLOR[chest.tier]).main }}>
        <span className="absolute inset-0 overflow-hidden rounded-[15px]" aria-hidden>
          <span className={cn(css.ground, "absolute inset-y-0 start-[calc(var(--u)*6)] w-[calc(var(--u)*37)] border-x-[4px]")} style={{ backgroundColor: band, borderColor: edge }} />
        </span>
        <span className="relative w-[calc(var(--u)*52)] shrink-0 rtl:left-[calc(var(--u)*3)]" aria-hidden>
          <span className={cn(css.arrive, "absolute bottom-[calc(var(--u)*3)] left-[calc(var(--u)*25.5)] w-[calc(var(--u)*21)] has-[[data-juggling]]:z-10")}>
            <Juggler customization={player} ball={picture} on={pointed || focused || tease} able={able} show={index} width="100%" />
          </span>
          <span className={cn(css.arrive, "absolute bottom-[calc(var(--u)*5)] left-[calc(var(--u)*3)] w-[calc(var(--u)*27.5)]")}><OpeningPack tier={chest.tier} name={name} lines={all} /></span>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static ball picture. */}
          {ownBall && picture && <img src={picture} alt="" draggable={false} data-pack-ball className="absolute bottom-[calc(var(--u)*3)] left-[calc(var(--u)*44)] w-[calc(var(--u)*6)]" />}
        </span>
        <span className="relative flex min-w-0 flex-1 flex-col justify-center gap-2 py-3 pe-3 sm:gap-2.5 sm:pe-4">
          <span className="flex flex-col items-start gap-1.5">
            <span className="text-[clamp(18px,5cqw,28px)] uppercase [overflow-wrap:anywhere]" style={{ ...H, fontWeight: 800, lineHeight: 1.05 }}>{name}</span>
            {look?.subtitle && <span className="text-[clamp(11px,2.6cqw,14px)] font-semibold leading-tight text-white/80 [overflow-wrap:anywhere]">{look.subtitle}</span>}
            {/* A Fan Kit without a club isn't "once per account": setting a club opens the next one, so it says nothing. */}
            {/* A claimed bundle says so here and has no price: its label is a sentence in some languages, too long for the button. */}
            {(claimed || (offer?.limit && !(offer.fanKit && !offer.fanKit.club))) && (
              <span className="flex items-center gap-1 rounded-full bg-black/35 px-2 py-1 text-[10px] uppercase text-white sm:text-[11px]" style={H}>
                {claimed && <Check aria-hidden size={12} strokeWidth={3} />}
                {t(claimed ? "store.rm.claimed" : offer?.limit === "season" ? "store.rm.onceSeasonTag" : offer?.fanKit ? "store.rm.onceClubTag" : "store.rm.onceTag")}
              </span>
            )}
          </span>
          <span className="flex w-fit items-center gap-1.5 text-[clamp(17px,4.3cqw,24px)] tabular-nums" style={H}>
            <CoinIcon size={21} />{chest.coins.toLocaleString()}<span className="sr-only"> {t("common.altCoins")}</span>
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            {chest.options.length > 0 && (
              <span className={cn(css.tile, "flex items-center -space-x-4")} title={t("store.rm.pickLine", { count: chest.options.length })} style={vars({ "--n": 0 })}>
                {chest.options.map((option) => <LineIcon key={option.slug} line={option} size={32} />)}
                <span className="sr-only">{t("store.rm.pickLine", { count: chest.options.length })}</span>
              </span>
            )}
            {items.map((line, n) => line === shirt ? <span key={slugOf(line)} className="sr-only">{text(line).name}</span> : (
              <span key={slugOf(line)} className={cn(css.tile, "flex items-center rounded-[10px] bg-surface-page")} title={text(line).name} style={vars({ "--n": n + 1 })}>
                <LineIcon line={line} size={32} /><span className="sr-only">{text(line).name}</span>
              </span>
            ))}
          </span>
          {!claimed && <Price label={price} disabled={disabled} />}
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

/** Everything sold for real money: the bundles, then the coin packs; one bundle alone shares its row with them where there is room. */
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
        <div className={cn("grid min-w-0 gap-3 sm:gap-4", chests.length > 1 && "md:grid-cols-2")} data-store-bundles>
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
