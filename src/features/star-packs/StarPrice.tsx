"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { isUnlimitedDevEmail } from "@/lib/auth/devUnlimited";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";

/** The player's coins; null while unknown, or where anything can be bought. */
export function useStarCoins(): number | null {
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const unlimited = useAuthStore((s) => isUnlimitedDevEmail(s.user?.email));
  const { data: wallet } = useStoreWallet({ enabled: signedIn });
  return unlimited ? null : wallet?.coins ?? null;
}

export function StarPrice({ price, size = 18, className }: { price: number; size?: number; className?: string }) {
  const { locale } = useLocale();
  return <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap tabular-nums", className)}><CoinIcon size={size} />{price.toLocaleString(locale)}</span>;
}

/** How far the coins go: the bar and "18,000 / 25,000". */
export function StarProgress({ coins, price, label, className }: { coins: number; price: number; /** What is saved for, to a screen reader. */ label: string; className?: string }) {
  const { locale } = useLocale();
  const have = Math.min(coins, price);
  return (
    <span className={cn("block", className)} data-star-progress>
      <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={price} aria-valuenow={have} className="block h-2 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-brand-yellow" style={{ width: `${(have / price) * 100}%` }} />
      </span>
      <span className="mt-1 flex items-center gap-1 text-xs font-semibold tabular-nums"><CoinIcon size={16} /><bdi dir="ltr">{coins.toLocaleString(locale)} / {price.toLocaleString(locale)}</bdi></span>
    </span>
  );
}
