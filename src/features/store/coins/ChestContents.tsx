"use client";

import { BALL_SRC } from "@/features/card-animations/CardFigure";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { STORE_FRAME_BY_ID, type StoreFrameId } from "@/features/flair/catalog";
import { frameSrc } from "@/features/flair/art/StoreFrames";
import { RARITY_COLOR, type Rarity } from "@/features/play-redesign/cosmetics/locker";
import { cosmeticName } from "@/features/play-redesign/cosmetics/cosmeticNames";
import { storeFrameName } from "@/features/flair/copy";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { CARD_ANIMATION_NAME_KEY, isCardAnimationId } from "@/features/card-animations/catalog";
import type { ChestLine, ChestTier } from "./realMoney";

export const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

export const TIER_COLOR: Record<ChestTier, { main: string; deep: string }> = {
  starter_kit: { main: "#5cc8ff", deep: "#0b5f8a" },
  season_set: { main: "#FFC93C", deep: "#8a5a00" },
};

export const TIER_NAME_KEY: Record<ChestTier, MessageKey> = { starter_kit: "store.rm.starterKit", season_set: "store.rm.seasonSet" };

const isFrameId = (id: string): id is StoreFrameId => id in STORE_FRAME_BY_ID;

/** A flat chest drawing in the tier's colours; `lidOpen` (0..1) swings the lid back for the opening. */
export function ChestArt({ tier, className, lidOpen = 0 }: { tier: ChestTier; className?: string; lidOpen?: number }) {
  const { main, deep } = TIER_COLOR[tier];
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden>
      <ellipse cx="60" cy="93" rx="44" ry="5" fill="#000" opacity="0.35" />
      <rect x="14" y="44" width="92" height="46" rx="6" fill={deep} />
      <rect x="14" y="44" width="92" height="12" fill="#000" opacity="0.18" />
      <rect x="22" y="44" width="10" height="46" fill={main} opacity="0.9" />
      <rect x="88" y="44" width="10" height="46" fill={main} opacity="0.9" />
      <g style={{ transformOrigin: "60px 44px", transform: `rotateX(${lidOpen * 70}deg) translateY(${-lidOpen * 10}px)`, transformBox: "view-box" }}>
        <path d="M14 44 V34 Q14 16 60 16 Q106 16 106 34 V44 Z" fill={main} />
        <path d="M14 44 V38 H106 V44 Z" fill="#000" opacity="0.15" />
        <rect x="22" y="18" width="10" height="26" fill={deep} opacity="0.35" />
        <rect x="88" y="18" width="10" height="26" fill={deep} opacity="0.35" />
      </g>
      <rect x="51" y="38" width="18" height="20" rx="3" fill="#fff" />
      <circle cx="60" cy="46" r="3" fill={deep} />
      <rect x="58.6" y="47" width="2.8" height="6" rx="1" fill={deep} />
    </svg>
  );
}

export function RarityChip({ rarity, className }: { rarity: Rarity; className?: string }) {
  const { t } = useLocale();
  return (
    <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[9px] uppercase sm:text-[10px]", className)} style={{ ...H, color: "#081013", backgroundColor: RARITY_COLOR[rarity] }}>
      {t(`cosmetics.rarity.${rarity}` as MessageKey)}
    </span>
  );
}

/** The picture of one bundle line, `size` px square. */
export function LineIcon({ line, size }: { line: ChestLine; size: number }) {
  switch (line.kind) {
    case "coins":
      return <span className="flex items-center justify-center" style={{ width: size, height: size }}><CoinIcon size={Math.round(size * 0.86)} /></span>;
    case "frame":
      return (
        <span className="flex items-center justify-center rounded-[10px]" style={{ width: size, height: size, background: `${RARITY_COLOR[line.rarity]}26` }}>
          {isFrameId(line.itemId) && (
            // eslint-disable-next-line @next/next/no-img-element -- generated vector frame art.
            <img src={frameSrc(line.itemId, "row")} alt="" draggable={false} style={{ height: size * 0.92, width: size * 0.575 }} className="object-fill" />
          )}
        </span>
      );
    case "cosmetic":
      if (line.slot === "ball") {
        // eslint-disable-next-line @next/next/no-img-element -- a small static ball picture.
        return <img src={ballImage(line.itemId as BallStyle)} alt="" draggable={false} style={{ width: size, height: size }} className="object-contain" />;
      }
      return (
        <span className="flex items-center justify-center rounded-[10px]" style={{ width: size, height: size, background: `${RARITY_COLOR[line.rarity]}26` }}>
          {line.slot === "celebration" ? <CelebrationGlyph color={RARITY_COLOR[line.rarity]} size={size * 0.7} /> : <TifoGlyph color={RARITY_COLOR[line.rarity]} size={size * 0.72} />}
        </span>
      );
    case "jersey":
      return (
        <span className="flex items-center justify-center rounded-[10px]" style={{ width: size, height: size, background: `${RARITY_COLOR[line.rarity]}26` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- flat jersey art, as the store shows it. */}
          <img src={line.asset} alt="" draggable={false} style={{ width: size * 0.84, height: size * 0.84 }} className="object-contain" />
        </span>
      );
    case "cardAnimation":
      return (
        <span className="flex items-center justify-center rounded-[10px]" style={{ width: size, height: size, background: `${RARITY_COLOR[line.rarity]}26` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the brand ball: card animations are ball tricks. */}
          <img src={BALL_SRC} alt="" draggable={false} style={{ width: size * 0.62, height: size * 0.62 }} className="object-contain" />
        </span>
      );
  }
}

function CelebrationGlyph({ color, size }: { color: string; size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="4.5" r="2" fill={color} stroke="none" />
      <path d="M12 7.5v7M12 14.5l-3.5 6M12 14.5l3.5 6M12 9.5 6 4M12 9.5l6-5.5" />
    </svg>
  );
}

function TifoGlyph({ color, size }: { color: string; size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <rect x="2" y="4" width="20" height="13" rx="1.5" fill={color} opacity="0.9" />
      <path d="M2 10.5h20" stroke="#081013" strokeWidth="1.4" opacity="0.5" />
      {[5, 9, 13, 17].map((x) => <circle key={x} cx={x + 1} cy="20" r="1.6" fill={color} opacity="0.7" />)}
    </svg>
  );
}

/** Name and kind of a bundle line, in the reader's language (item names stay as sold, like the shop's). */
export function useLineText() {
  const { t, locale } = useLocale();
  // An item this web doesn't know by id: the offer's own name for it, else its id.
  const serverName = (line: Exclude<ChestLine, { kind: "coins" }>) => line.name?.[locale] ?? line.name?.en ?? line.itemId;
  return (line: ChestLine): { name: string; kind: string } => {
    switch (line.kind) {
      case "coins":
        return { name: t("store.rm.coins", { count: line.coins.toLocaleString() }), kind: "" };
      case "frame":
        return { name: isFrameId(line.itemId) ? storeFrameName(line.itemId, locale) : serverName(line), kind: t("store.rm.kindFrame") };
      case "cosmetic":
        return {
          name: cosmeticName(line.slot, line.itemId, locale) ?? serverName(line),
          kind: t(line.slot === "ball" ? "store.rm.kindBall" : line.slot === "celebration" ? "store.rm.kindCelebration" : "store.rm.kindTifo"),
        };
      case "cardAnimation":
        return {
          name: isCardAnimationId(line.itemId) ? t(CARD_ANIMATION_NAME_KEY[line.itemId]) : serverName(line),
          kind: t("store.rm.kindCardAnimation"),
        };
      case "jersey":
        return { name: serverName(line), kind: t("profile.avatarPicker.tabJersey") };
    }
  };
}

/** Every line of a bundle: icon, name, kind, rarity; an owned item shows the coins it becomes. */
export function ChestContentsList({ lines, owned, compact = false }: { lines: ChestLine[]; owned: Map<string, number>; compact?: boolean }) {
  const { t } = useLocale();
  const text = useLineText();
  const size = compact ? 30 : 36;
  return (
    <ul className="flex flex-col gap-1.5" data-chest-contents>
      {lines.map((line) => {
        const { name, kind } = text(line);
        const slug = "slug" in line ? line.slug : "coins";
        const convertedTo = owned.get(slug);
        return (
          <li key={slug} className="flex items-center gap-2.5 rounded-[12px] bg-white/[0.04] px-2 py-1.5" data-chest-line={slug}>
            <LineIcon line={line} size={size} />
            <div className="min-w-0 flex-1">
              <div className={cn("truncate text-white", compact ? "text-[12px]" : "text-[13px] sm:text-[14px]", convertedTo !== undefined && "text-white/50 line-through")} style={H}>{name}</div>
              {(kind || convertedTo !== undefined) && (
                <div className="mt-0.5 truncate text-[10px] uppercase tracking-[0.04em] text-white/50 sm:text-[11px]" style={H}>
                  {convertedTo !== undefined ? <span className="text-brand-yellow" data-owned-note>{t("store.rm.owned", { count: convertedTo.toLocaleString() })}</span> : kind}
                </div>
              )}
            </div>
            {line.kind !== "coins" && <RarityChip rarity={line.rarity} />}
          </li>
        );
      })}
    </ul>
  );
}
