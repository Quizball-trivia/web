"use client";

import { useMemo } from "react";

import { AvatarPreview } from "@/components/AvatarPreview";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import type { CollectionEntry } from "@/features/profile/season3/collection/api";
import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { frameRefOf } from "@/features/flair/display";
import { useFlairCopy } from "@/features/flair/copy";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { customizationFromAvatarValue, resolveAvatarCustomization } from "@/lib/avatars";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { isToxicArt } from "@/features/store/toxic/catalog";
import { ToxicStage, type ToxicShow } from "@/features/store/toxic/ToxicStage";
import { isToxicLine, type ChestLine, type ItemLine } from "./realMoney";

/** The buyer's own player (the default one when signed out), so bundle items show as they will look on them. */
export function useBuyer(): AvatarCustomization {
  const saved = useAuthStore((s) => (s.user?.avatar_customization ?? null) as AvatarCustomization | null);
  return useMemo(() => resolveAvatarCustomization(saved ?? customizationFromAvatarValue(null)), [saved]);
}

export function lineEntry(line: ItemLine): CollectionEntry {
  const slot = line.kind === "cosmetic" ? line.slot : line.kind === "cardAnimation" ? "card_animation" : line.kind;
  return { key: `p:${line.slug}`, kind: "item", slot, part: slot, itemId: line.itemId, name: line.name ?? {}, rarity: line.rarity, earnedOnly: false, acquire: "buy", owned: false } as unknown as CollectionEntry;
}

/** What of the Toxic Cards a line plays on their stage; null for anything else. */
export function toxicShowOf(line: ChestLine): ToxicShow | null {
  if (line.kind === "coins" || !isToxicLine(line)) return null;
  if (line.kind === "emoteSet") return { kind: "emotes", id: line.itemId };
  return isToxicArt(line.itemId) ? { kind: "art", id: line.itemId } : null;
}

/** One bundle line, large and moving, worn or used by the buyer's own player where it can be. Fills its box. */
export function LinePreview({ line, tall = false }: { line: ChestLine; tall?: boolean }) {
  const buyer = useBuyer();
  const { copy, locale } = useFlairCopy();
  if (line.kind === "coins") return <div className="grid size-full place-items-center"><CoinIcon size={120} /></div>;
  const show = toxicShowOf(line);
  if (show) return <ToxicStage show={show} customization={buyer} className="rounded-[10px]" />;
  if (line.kind === "jersey") {
    return (
      <div className="flex size-full items-center justify-center [container-type:size]" data-line-preview={line.slug}>
        <AvatarPreview customization={{ ...buyer, jersey: line.itemId }} fullBody width="min(100cqw, 48cqh)" />
      </div>
    );
  }
  if (line.kind === "frame") {
    const flair = frameRefOf({ kind: "store", item: line.itemId, stamp: null } as Parameters<typeof frameRefOf>[0], copy, locale);
    return (
      <div className="flex size-full items-center justify-center [container-type:size]" data-line-preview={line.slug}>
        <RankFrameCard tier="Academy" tierLabel="" customization={buyer} previewFrame flairFrame={flair} className="w-[min(100cqw,62cqh)] sm:w-[min(100cqw,62cqh)]" sizes="200px" />
      </div>
    );
  }
  if (line.kind === "cardAnimation") {
    return <div className="flex size-full items-center justify-center" data-line-preview={line.slug}><div className={tall ? "scale-[1.8] md:scale-[2.3]" : "scale-[1.1] md:scale-[1.6]"}><ItemThumb entry={lineEntry(line)} owner={buyer} still={false} /></div></div>;
  }
  // Celebrations reach past their own box (arms out, jumps): leave them room.
  return <div className={line.kind === "cosmetic" && line.slot === "celebration" ? `size-full ${tall ? "scale-[0.68] md:scale-[0.78]" : "scale-[0.78]"}` : "size-full"} data-line-preview={line.slug}><ItemThumb entry={lineEntry(line)} owner={buyer} still={false} /></div>;
}
