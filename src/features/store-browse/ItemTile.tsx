"use client";

import { memo } from "react";
import { Check, Lock, Package } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { formatUsd } from "@/features/store/coins/realMoney";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { RARITY_HEX, type BrowseItem } from "./catalog";
import { fill, useBrowseCopy } from "./copy";
import { ItemThumb } from "./ItemThumb";

/** The one line under a card: what it costs you, or that you have it, or how it is got. */
export function ItemState({ item, className }: { item: BrowseItem; className?: string }) {
  const { c, locale } = useBrowseCopy();
  if (item.equipped) return <span className={cn("flex items-center gap-1 text-brand-green-light", className)}><Check className="size-3.5" strokeWidth={3} />{c.equipped}</span>;
  if (item.quantity !== undefined && item.quantity > 0 && item.price !== null)
    return <span className={cn("flex items-center gap-1 text-white", className)}><CoinIcon size={14} />{item.price.toLocaleString(locale)}<span className="text-white/50">· ×{item.quantity}</span></span>;
  if (item.owned || item.acquire === "free") return <span className={cn("flex items-center gap-1 text-white/70", className)}><Check className="size-3.5" />{c.owned}</span>;
  if (item.acquire === "earn") return <span className={cn("flex items-center gap-1 text-brand-yellow-soft", className)}><Lock className="size-3" />{c.earnOnly}</span>;
  if (item.acquire === "cash") return <span className={cn("text-white/60", className)}>{item.cashCents ? formatUsd(item.cashCents) : ""} · {c.coinsSoon}</span>;
  return <span className={cn("flex items-center gap-1 text-white", className)}><CoinIcon size={14} />{item.price?.toLocaleString(locale) ?? "—"}</span>;
}

/**
 * A grid / shelf card. Static art only (the live preview is in the detail), rendered only near the screen, and the
 * whole card skipped by the browser while off screen (`content-visibility`).
 */
export const ItemTile = memo(function ItemTile({
  item,
  customization,
  selected,
  unseen,
  onSelect,
  onHover,
  ghostEarn = false,
  dimUnowned = false,
  compact = false,
  eager = false,
  className,
}: {
  item: BrowseItem;
  customization: AvatarCustomization;
  selected?: boolean;
  unseen?: boolean;
  onSelect: (item: BrowseItem) => void;
  onHover?: (item: BrowseItem) => void;
  /** Collection view: earn-only items you lack are silhouettes. */
  ghostEarn?: boolean;
  /** Collection view: items you can buy but lack are dimmed (still visible: nobody buys a silhouette). */
  dimUnowned?: boolean;
  compact?: boolean;
  eager?: boolean;
  className?: string;
}) {
  const { c } = useBrowseCopy();
  const rarity = item.rarity ? RARITY_HEX[item.rarity] : "rgba(255,255,255,0.18)";
  const lacking = !item.owned && item.acquire !== "free";
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      onMouseEnter={onHover ? () => onHover(item) : undefined}
      onFocus={onHover ? () => onHover(item) : undefined}
      data-browse-item={item.key}
      aria-pressed={selected}
      className={cn(
        "group relative flex w-full min-w-0 flex-col overflow-hidden rounded-[12px] border bg-store-card text-left transition-colors [contain-intrinsic-size:auto_170px] [content-visibility:auto] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan",
        selected ? "border-white/70" : "border-white/10 hover:border-white/30",
        className,
      )}
    >
      <span className="absolute inset-x-0 top-0 z-[1] h-[3px]" style={{ background: rarity }} aria-hidden />
      <span
        className={cn("relative block aspect-square min-h-0 w-full overflow-hidden", dimUnowned && lacking && item.acquire === "buy" && "opacity-55 saturate-[0.35] group-hover:opacity-100 group-hover:saturate-100")}
        style={{ background: `radial-gradient(circle at 50% 38%, ${rarity}26, transparent 72%)` }}
      >
        <ItemThumb item={item} customization={customization} ghost={ghostEarn && lacking && item.acquire === "earn"} eager={eager} />
        {item.bundle && (
          <span className="absolute bottom-1 left-1 flex items-center gap-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
            <Package className="size-3" />
            {item.bundle.items.length}
          </span>
        )}
        {unseen && <span className="absolute left-1.5 top-2 rounded-full bg-brand-yellow px-1.5 text-[9px] font-extrabold uppercase leading-[14px] text-black">{c.isNew}</span>}
        {item.equipped && (
          <span className="absolute right-1.5 top-2 flex size-5 items-center justify-center rounded-full bg-brand-green-light text-black">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        )}
      </span>
      <span className={cn("flex min-w-0 flex-col gap-0.5 px-2 pb-2 pt-1.5", compact && "px-1.5 pb-1.5 pt-1")}>
        <span className={cn("truncate font-poppins font-semibold text-white", compact ? "text-[11px]" : "text-[12px] sm:text-[13px]")}>{item.name}</span>
        <ItemState item={item} className={cn("font-poppins font-semibold", compact ? "text-[10px]" : "text-[11px] sm:text-[12px]")} />
        {item.bundle && !compact && <span className="truncate text-[10px] text-white/45">{fill(c.items, { n: item.bundle.items.length })}</span>}
      </span>
    </button>
  );
});
