import type { Rarity } from "@/features/play-redesign/helplines/locker";
import { lineOf, type ItemLine } from "@/features/store/coins/realMoney";
import type { CoinBundle, CoinBundleLine, CoinBundleQuote } from "./bundles.api";

/** A bundle line drawn like the shop draws items, with what it is worth and whether the member has it. */
export type BundleItem = ItemLine & { value: number; owned: boolean };

export function bundleItem(line: CoinBundleLine): BundleItem | null {
  const drawn = lineOf(line.slug, line.type, { slot: line.slot, itemId: line.itemId, rarity: line.rarity }, line.name, "common" as Rarity);
  return drawn ? { ...drawn, value: line.value, owned: line.owned } : null;
}

export interface BundleParts {
  fixed: BundleItem[];
  options: BundleItem[];
}

/** The bundle's fixed lines and its pick's options; null when a fixed line can't be drawn (then it isn't shown). */
export function bundleParts(bundle: CoinBundle): BundleParts | null {
  const fixed: BundleItem[] = [];
  const options: BundleItem[] = [];
  for (const line of bundle.lines) {
    const item = bundleItem(line);
    if (!item) {
      if (line.line === "fixed") return null;
      continue;
    }
    (line.line === "fixed" ? fixed : options).push(item);
  }
  if (bundle.choices && options.length === 0) return null;
  return { fixed, options };
}

/** The server's quote for a pick (a bundle without a pick: its own quote; a pick not made yet: null). */
export function quoteFor(bundle: CoinBundle, choice: string | null): CoinBundleQuote | null {
  if (!bundle.choices) return bundle.quote;
  return bundle.choices.find((c) => c.choice === choice) ?? null;
}

export type BundleState = "buyable" | "claimed" | "checkoutOpen" | "owned";

export function bundleState(bundle: CoinBundle): BundleState {
  if (bundle.claimed) return "claimed";
  if (bundle.checkoutOpen) return "checkoutOpen";
  if (bundle.quote.price === null) return "owned";
  return "buyable";
}

export const bundleName = (bundle: Pick<CoinBundle, "name" | "slug">, locale: string): string => bundle.name[locale] ?? bundle.name.en ?? bundle.slug;
