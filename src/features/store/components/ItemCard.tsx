"use client";

import { usePartTuning, tunedPosition, frontHairMask, partTransformStyle, tunedFrontHairPercent } from "@/lib/avatars/usePartTuning";
import Image from "next/image";
import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { CoinIcon } from "./CoinIcon";
import { AvatarPreview } from "@/components/AvatarPreview";
import type { AvatarCustomization } from "@/types/game";
import { type AvatarPart } from "@/lib/avatars/parts";
import { useLocale } from "@/contexts/LocaleContext";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { MessageKey } from "@/lib/i18n/messages";
import { RarityDot, type ItemRarity } from "../rarity";
import afford from "../afford.module.css";

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: "0",
  lineHeight: 1,
} as const;

const PURPLE = "#BA02E8";
const CARD_BG = "#0B1619";

export interface ItemCardProps {
  name: string;
  asset: string;
  /** Display price, e.g. "500" (coins) or "—" if unavailable. */
  price: string;
  /** Optional bigger image rendering (use for items rendered as flat asset, e.g. jerseys). */
  imageSize?: "sm" | "md" | "lg";
  onBuy?: () => void;
  /** Already owned/unlocked — show an "Owned" pill instead of price. */
  owned?: boolean;
  /** When provided, card renders a composite avatar preview instead of the flat asset. */
  previewCustomization?: AvatarCustomization;
  /** When provided, card renders a mannequin head with this part overlaid (for hair/glasses/facialHair). */
  mannequinPart?: AvatarPart;
  /** Ready-made item picture (code-drawn kit), used instead of `asset`. */
  art?: ReactNode;
  /** Season 3: the item's tier (a dot in the corner); none for body parts. */
  rarity?: ItemRarity | null;
  /** Season 3: the buyer's coins; short of the price, the pill says how many more it takes. */
  coins?: number | null;
}

const SIZE_PCT: Record<NonNullable<ItemCardProps["imageSize"]>, number> = {
  sm: 75,
  md: 90,
  lg: 100,
};

/* eslint-disable @next/next/no-img-element -- mannequin overlay needs raw img absolute positioning. */

/**
 * MannequinPreview — renders the canonical 495.25 × 543.03 canvas, identical to
 * the live AvatarPreview, with the mannequin face replacing the skin. Hair
 * PNGs have transparent face-cutouts calibrated for this canvas, so the
 * mannequin face shows through the same way the avatar's face does in the
 * preview.
 */
// Mannequin face placed where the avatar's face sits in the canonical canvas
// (eyes at ~30%, mouth at ~34–38% → face top ~7%, ~32% wide and centered).
const MANNEQUIN_FACE_POS = { top: 2, left: 28, width: 44 };

// Default hair shown over glasses/facial-hair items. The mannequin head is
// ~92% the size of the live avatar head and shifted right/down, so the boy
// basic hair's live `position` doesn't fit here — this is that position run
// through the head-to-mannequin transform (same mapping as the storePosition
// overrides in parts.ts).
const MANNEQUIN_DEFAULT_HAIR_POS = { top: -5, left: 22, width: 52 };

// Head content (face + hair + item) natively sits at canvas top 0–40%. Translate
// the wrapper down so the head zone lands in the middle of the card frame.
const HEAD_VERTICAL_SHIFT_PCT = 28;

export function MannequinPreview({ part }: { part: AvatarPart }) {
  const tuning = usePartTuning();
  const frontPercent = part.slot === "hair" ? part.storeHairFrontPercent ?? tunedFrontHairPercent(part, tuning) : undefined;
  return (
    <div className="pointer-events-none relative h-full" style={{ aspectRatio: "495.25 / 543.03" }}>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ transform: `translateY(${HEAD_VERTICAL_SHIFT_PCT}%)` }}
      >
        <img
          src="/assets/manequen_face.webp"
          alt=""
          className="pointer-events-none absolute object-contain"
          style={{
            zIndex: part.slot === "hair" && (tuning.hairBehindFace?.[part.id] || frontPercent !== undefined) ? 1 : undefined,
            top: `${MANNEQUIN_FACE_POS.top}%`,
            left: `${MANNEQUIN_FACE_POS.left}%`,
            width: `${MANNEQUIN_FACE_POS.width}%`,
          }}
        />
        {part.slot !== "hair" && !part.hideHair && (
          <img
            src="/assets/manequen_hair.webp"
            alt=""
            className="pointer-events-none absolute object-contain"
            style={{
              top: `${MANNEQUIN_DEFAULT_HAIR_POS.top}%`,
              left: `${MANNEQUIN_DEFAULT_HAIR_POS.left}%`,
              width: `${MANNEQUIN_DEFAULT_HAIR_POS.width}%`,
            }}
          />
        )}
        {frontPercent !== undefined && <img src={part.asset} alt="" className="pointer-events-none absolute object-contain" style={{
          top: `${tunedPosition(part, tuning, true).top}%`, left: `${tunedPosition(part, tuning, true).left}%`, width: `${tunedPosition(part, tuning, true).width}%`,
          zIndex: 2, maskImage: frontHairMask(frontPercent), clipPath: part.clipPath,
        }} />}
        {(() => {
          // Prefer the part's store-specific tuning when present, fall back to
          // the canonical preview position. This lets individual parts ship a
          // `storePosition` override in parts.ts when their store-card alignment
          // differs from the live AvatarPreview.
          const pos = tunedPosition(part, tuning, true);
          return (
            <img
              src={part.asset}
              alt=""
              className="pointer-events-none absolute object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
              style={{
                ...partTransformStyle(part, tuning, true),
                clipPath: part.clipPath,
                top: `${pos.top}%`,
                left: `${pos.left}%`,
                width: `${pos.width}%`,
              }}
            />
          );
        })()}
      </div>
    </div>
  );
}

export function ItemCard({
  name,
  asset,
  price,
  imageSize = "md",
  onBuy,
  owned,
  previewCustomization,
  mannequinPart,
  art,
  rarity,
  coins,
}: ItemCardProps) {
  const { t } = useLocale();
  const priceValue = Number(price.replace(/[^\d]/g, ""));
  const short = coins != null && priceValue > 0 && coins < priceValue ? priceValue - coins : null;
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      // Season 3 only (flag off keeps today's card). Off screen the card skips style, layout and paint: the store is long, and repainting all of it made every
      // animated frame on the page (its card animations) slow on weak phones. Its box keeps the card's own shape (the
      // same ratio and minimum height), so a skipped card holds exactly its size; the clip margin keeps the image's soft
      // shadow.
      className={`relative flex flex-col${SEASON_3_ENABLED ? " w-full min-w-0 sm:aspect-[4/5] min-h-[218px] [content-visibility:auto] [overflow-clip-margin:16px] [contain-intrinsic-size:auto_225px] sm:min-h-[270px]" : ""}${coins != null && !owned ? ` ${afford.card}` : ""}`}
      style={coins != null && !owned && priceValue > 0 ? ({ ["--price" as string]: priceValue } as CSSProperties) : undefined}
    >
      <div
        className="relative flex w-full min-w-0 min-h-[218px] flex-col rounded-[16px] border-[3px] sm:aspect-[4/5] px-2.5 py-3 sm:min-h-[270px] sm:rounded-[20px] sm:px-5 sm:py-5"
        style={{ backgroundColor: CARD_BG, borderColor: PURPLE }}
      >
        <RarityDot rarity={rarity} label={rarity ? t(`store.rarity.${rarity}` as MessageKey) : undefined} />
        {/* Title */}
        <div
          className={`sm:line-clamp-2 min-h-[2.3em] min-w-0 break-words text-center text-[11px] uppercase leading-[1.15] text-white sm:text-[16px]${rarity && rarity !== "starter" ? " px-3 sm:px-2" : ""}`}
          style={poppins}
        >
          {name}
        </div>

        {/* Item image (or composite avatar preview / mannequin overlay) — centered, fills available space */}
        <div className={`relative flex min-h-0 flex-1 items-center justify-center py-1.5 sm:py-2${coins != null ? ` ${afford.art}` : ""}`}>
          {art ? (
            <div className="flex h-[clamp(84px,25vw,142px)] w-[85%] items-center justify-center">{art}</div>
          ) : previewCustomization ? (
            <div className="flex size-[clamp(84px,25vw,142px)] items-center justify-center">
              <AvatarPreview customization={previewCustomization} width={104} className="max-h-full max-w-full" />
            </div>
          ) : mannequinPart ? (
            <div className="flex h-[clamp(84px,25vw,142px)] items-center justify-center">
              <MannequinPreview part={mannequinPart} />
            </div>
          ) : (
            <div
              className="relative h-[clamp(84px,25vw,142px)]"
              style={{ width: `${SIZE_PCT[imageSize]}%` }}
            >
              <Image
                src={asset}
                alt={name}
                fill
                // At most 142px tall, so about 166px wide.
                sizes="170px"
                className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
              />
            </div>
          )}
        </div>

        {/* Price pill / Owned */}
        {owned ? (
          <button
            type="button"
            onClick={onBuy}
            className="flex h-9 w-full items-center justify-center rounded-[16px] border-2 text-[11px] uppercase text-white/80 transition-colors hover:bg-white/5 sm:h-[44px] sm:rounded-[20px] sm:text-[14px]"
            style={{ ...poppins, borderColor: "rgba(255,255,255,0.15)" }}
          >
            {t("store.owned")}
          </button>
        ) : (
          <button
            type="button"
            onClick={onBuy}
            aria-label={short ? `${name} — ${price} · ${t("store.moreCoins", { n: short.toLocaleString() })}` : `${name} — ${price}`}
            data-coins-short={short ?? undefined}
            className={`${coins != null ? `${afford.price} ` : ""}flex h-9 w-full items-center justify-center gap-1 rounded-[16px] text-[12px] uppercase text-white transition-transform active:translate-y-[2px] sm:h-[44px] sm:gap-2 sm:rounded-[20px] sm:text-[18px]${short ? " border-2 text-white/75" : ""}`}
            style={{ ...poppins, ...(short ? { borderColor: `${PURPLE}99` } : { backgroundColor: PURPLE }) }}
          >
            <span className="tabular-nums">{short ? t("store.moreCoins", { n: short.toLocaleString() }) : price}</span>
            <CoinIcon size={22} />
          </button>
        )}
      </div>
    </motion.div>
  );
}
