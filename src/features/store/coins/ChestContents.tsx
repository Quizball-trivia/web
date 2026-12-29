"use client";

import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { translatePartName } from "@/lib/avatars/partNames";
import { getAvatarPart } from "@/lib/avatars/parts";
import { cn } from "@/lib/utils";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { STORE_FRAME_BY_ID, type StoreFrameId } from "@/features/flair/catalog";
import { frameSrc } from "@/features/flair/art/StoreFrames";
import { RARITY_COLOR, type Rarity } from "@/features/play-redesign/cosmetics/locker";
import { cosmeticName } from "@/features/play-redesign/cosmetics/cosmeticNames";
import { storeFrameName, useFlairCopy } from "@/features/flair/copy";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { CARD_ANIMATION_NAME_KEY, isCardAnimationId } from "@/features/card-animations/catalog";
import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { darkArtName, momentCopy } from "@/features/zone-match/dark-arts/names";
import { TOXIC, clipOf, momentOf } from "@/features/store/toxic/catalog";
import { EmoteSetIcon } from "@/features/store/toxic/EmoteSetIcon";
import { lineEntry, useBuyer } from "./LinePreview";
import { isToxicLine, type ChestLine, type ChestTier, type ItemLine } from "./realMoney";

export const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

export const TIER_COLOR: Record<ChestTier, { main: string; deep: string }> = {
  starter_kit: { main: "#5cc8ff", deep: "#0b5f8a" },
  season_set: { main: "#FFC93C", deep: "#8a5a00" },
  /** Without a player's own colours (PackLookContext). */
  fan_kit: { main: "#BA02E8", deep: "#3B0764" },
  toxic_cards: { main: TOXIC.main, deep: TOXIC.deep },
};

export const TIER_NAME_KEY: Record<ChestTier, MessageKey> = { starter_kit: "store.rm.starterKit", season_set: "store.rm.seasonSet", fan_kit: "store.rm.fanKit", toxic_cards: "store.rm.toxicCards" };

const isFrameId = (id: string): id is StoreFrameId => id in STORE_FRAME_BY_ID;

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
    case "emoteSet":
      return <EmoteSetIcon id={line.itemId} size={size} />;
    case "cosmetic":
    case "moment":
      return isToxicLine(line)
        // eslint-disable-next-line @next/next/no-img-element -- a still of the game.
        ? <img src={clipOf(line.itemId).still} alt="" draggable={false} className="block shrink-0 rounded-[10px] object-cover" style={{ width: size, height: size }} />
        : <ItemPicture line={line} size={size} />;
    case "jersey":
      return (
        <span className="flex items-center justify-center rounded-[10px]" style={{ width: size, height: size, background: `${RARITY_COLOR[line.rarity]}26` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- flat jersey art, as the store shows it. */}
          <img src={line.asset} alt="" draggable={false} style={{ width: size * 0.84, height: size * 0.84 }} className="object-contain" />
        </span>
      );
    case "cardAnimation":
      return <ItemPicture line={line} size={size} />;
  }
}

/** The item itself, still: the ball, the buyer's player in the celebration's pose or doing the card's trick. */
function ItemPicture({ line, size }: { line: ItemLine; size: number }) {
  const buyer = useBuyer();
  const ball = line.kind === "cosmetic" && line.slot === "ball";
  return (
    <span className="block shrink-0 overflow-hidden rounded-[10px]" style={{ width: size, height: size, background: ball ? undefined : `${RARITY_COLOR[line.rarity]}26` }}>
      {ball
        // eslint-disable-next-line @next/next/no-img-element -- a small static ball picture.
        ? <img src={ballImage(line.itemId as BallStyle)} alt="" draggable={false} className="size-full object-contain" />
        : <ItemThumb entry={lineEntry(line)} owner={buyer} still />}
    </span>
  );
}

/** Name and kind of a bundle line, in the reader's language (item names stay as sold, like the shop's). */
export function useLineText() {
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  // An item this web doesn't know by id: the offer's own name for it, else its id.
  const serverName = (line: Exclude<ChestLine, { kind: "coins" }>) => line.name?.[locale] ?? line.name?.en ?? line.itemId;
  return (line: ChestLine): { name: string; kind: string } => {
    switch (line.kind) {
      case "coins":
        return { name: t("store.rm.coins", { count: line.coins.toLocaleString() }), kind: "" };
      case "frame":
        return { name: isFrameId(line.itemId) ? storeFrameName(line.itemId, copy) : serverName(line), kind: t("store.rm.kindFrame") };
      case "emoteSet":
        return { name: t(`store.toxic.set.${line.itemId}` as MessageKey), kind: t("emotes.title") };
      case "moment": {
        const moment = momentOf(line.itemId);
        return { name: darkArtName(line.itemId, locale) ?? serverName(line), kind: moment ? momentCopy(locale).moments[moment] : "" };
      }
      case "cosmetic":
        if (isToxicLine(line)) return { name: darkArtName(line.itemId, locale) ?? serverName(line), kind: t("store.toxic.onGoal") };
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
        return { name: line.name?.[locale] ?? translatePartName(getAvatarPart(line.itemId)?.name ?? serverName(line), t), kind: t("profile.avatarPicker.tabJersey") };
    }
  };
}

const slugOf = (line: ChestLine) => ("slug" in line ? line.slug : "coins");

/** Every line of a bundle: picture, name, kind, rarity; an owned item shows the coins it becomes. `onPick`: a line can be tapped to look at it. */
export function ChestContentsList({ lines, owned, already, compact = false, shown, onPick }: {
  lines: ChestLine[];
  owned: Map<string, number>;
  /** Lines the buyer has already and doesn't get again (a Fan Kit's shirt). */
  already?: ReadonlySet<string>;
  compact?: boolean;
  shown?: string | null;
  onPick?: (slug: string) => void;
}) {
  const { t } = useLocale();
  const text = useLineText();
  return (
    <ul className="flex flex-col gap-1.5" data-chest-contents>
      {lines.map((line) => {
        const { name, kind } = text(line);
        const slug = slugOf(line);
        const convertedTo = owned.get(slug);
        const has = already?.has(slug) === true;
        const row = (
          <>
            <LineIcon line={line} size={compact ? 36 : 52} />
            <span className="min-w-0 flex-1">
              <span className={cn("line-clamp-2 leading-tight text-white", compact ? "text-[12px]" : "text-[14px]", (convertedTo !== undefined || has) && "text-white/50 line-through")} style={{ ...H, lineHeight: 1.2 }}>{name}</span>
              {(kind || convertedTo !== undefined || has) && (
                <span className="mt-1 block text-[12px] font-medium text-white/60">
                  {convertedTo !== undefined ? <span className="text-brand-yellow" data-owned-note>{t("store.rm.owned", { count: convertedTo.toLocaleString() })}</span>
                    : has ? <span className="text-brand-yellow" data-owned-note>{t("store.rm.fan.ownedNote")}</span> : kind}
                </span>
              )}
            </span>
            {line.kind !== "coins" && <RarityChip rarity={line.rarity} />}
          </>
        );
        const box = "flex w-full items-center gap-3 rounded-[12px] px-2 py-1.5 text-start";
        return (
          <li key={slug} data-chest-line={slug}>
            {onPick && line.kind !== "coins" ? (
              <button type="button" onClick={() => onPick(slug)} aria-pressed={shown === slug} data-line-pick={slug}
                className={cn(box, "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60", shown === slug ? "bg-white/15" : "bg-white/[0.04] hover:bg-white/10")}>
                {row}
              </button>
            ) : <div className={cn(box, "bg-white/[0.04]")}>{row}</div>}
          </li>
        );
      })}
    </ul>
  );
}
