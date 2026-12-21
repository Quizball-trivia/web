import { cn } from "@/lib/utils";

/**
 * The item rarity ladder (docs/season3/ITEM-RARITY-AND-EARNING.md §2, owner 12-01): one ladder for every football item.
 * A sold item's tier is its price band; an earned item's tier is how few players reach it. The store marks it with one
 * small flat dot (Starter and unrated body parts get none). Gold is kept for earned looks: only Iconic is gold.
 */
export const ITEM_RARITIES = ["starter", "common", "rare", "epic", "legendary", "iconic"] as const;
export type ItemRarity = (typeof ITEM_RARITIES)[number];

export const isItemRarity = (value: unknown): value is ItemRarity =>
  typeof value === "string" && (ITEM_RARITIES as readonly string[]).includes(value);

export const RARITY_DOT: Record<Exclude<ItemRarity, "starter">, string> = {
  common: "#9AA4B2",
  rare: "#4C8DFF",
  epic: "#B26BFF",
  legendary: "#FFD23F",
  iconic: "#D4AF37",
};

/** A sold item's tier from its coin price (the bands every slot shares). */
export function rarityOfPrice(price: number | null | undefined): ItemRarity | null {
  if (!price || price <= 0) return null;
  if (price < 1500) return "starter";
  if (price < 3000) return "common";
  if (price < 5000) return "rare";
  if (price < 8000) return "epic";
  return "legendary";
}

/** Legacy cosmetic tiers ("free" = the default everyone has). */
export const asItemRarity = (value: string | null | undefined): ItemRarity | null => (isItemRarity(value) ? value : null);

/**
 * The dot: 8 px, flat, in the card's top-left corner by default (`inline` for a text row). Iconic adds a thin ring.
 * Its tier name is its accessible label.
 */
export function RarityDot({ rarity, label, inline = false, className }: { rarity: ItemRarity | null | undefined; label?: string; inline?: boolean; className?: string }) {
  if (!rarity || rarity === "starter") return null;
  const color = RARITY_DOT[rarity];
  return (
    <span
      role="img"
      aria-label={label ?? rarity}
      title={label}
      data-rarity-dot={rarity}
      className={cn(
        "pointer-events-none block size-2 shrink-0 rounded-full",
        !inline && "absolute left-2.5 top-2.5 z-[1] sm:left-3.5 sm:top-3.5",
        rarity === "iconic" && "ring-[1.5px] ring-offset-[1.5px] ring-offset-[#0B1619]",
        className,
      )}
      style={{ backgroundColor: color, ...(rarity === "iconic" ? { ["--tw-ring-color" as string]: color } : {}) }}
    />
  );
}
