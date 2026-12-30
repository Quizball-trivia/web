import Image from "next/image";
import { motion } from "motion/react";
import { useLocale } from "@/contexts/LocaleContext";

export interface BundleProps {
  id: string;
  title: string;
  amount: number;
  bonus?: number;
  price: string;
  currencyType: "coins";
  imageSrc?: string;
  isPopular?: boolean;
  onBuy?: () => void;
}

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  lineHeight: 1,
} as const;

const CARD_BG = "var(--color-surface)";
const PRICE_BG = "var(--color-raised)";
const ACCENT_YELLOW = "#FFE500";
const TEXT_DARK = "#03101F";

export function BundleCard({
  title,
  amount,
  price,
  imageSrc,
  isPopular,
  onBuy,
}: BundleProps) {
  const { t } = useLocale();
  const accent = isPopular ? ACCENT_YELLOW : PRICE_BG;
  const buttonTextColor = isPopular ? TEXT_DARK : "var(--color-white)";
  // Bundles ship their title as a static English string (Handful/Pouch/Chest/
  // Vault). Pass it through the i18n dictionary so Georgian users see the
  // translated label; unknown titles fall back to the raw value.
  const tierLookup: Record<string, string> = {
    "Handful": t("store.handful"),
    "Pouch": t("store.pouch"),
    "Chest": t("store.chest"),
    "Vault": t("store.vault"),
  };
  const displayTitle = tierLookup[title] ?? title;

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="relative flex flex-col"
    >
      {/* MOST POPULAR badge — yellow tilted oval */}
      {isPopular && (
        <div className="absolute -top-3 right-4 z-20 -rotate-[6deg]">
          <div
            className="rounded-xl px-5 py-2 text-sm shadow-md whitespace-nowrap"
            style={{ ...poppins, backgroundColor: ACCENT_YELLOW, color: TEXT_DARK }}
          >
            {t("store.mostPopular")}
          </div>
        </div>
      )}

      {/* Card matches the avatar item-card footprint so store grids stay aligned on mobile. */}
      <div
        className="relative flex min-h-[218px] flex-col rounded-xl border-[3px] sm:aspect-[4/5] px-2.5 py-3 sm:min-h-[270px] sm:rounded-xl sm:px-5 sm:py-5"
        style={{ backgroundColor: CARD_BG, borderColor: isPopular ? accent : "transparent" }}
      >
        {/* Top: amount + label (centered) */}
        <div className="text-center">
          <div
            className="text-xl tabular-nums leading-none text-white sm:text-3xl"
            style={poppins}
          >
            {amount.toLocaleString()}
          </div>
          <div
            className="mt-1.5 text-xs text-white/70 sm:mt-2 sm:text-xs"
            style={poppins}
          >
            {displayTitle}
          </div>
        </div>

        {/* Center image — fixed-height slot (anchors padding from text → slot
            and slot → button identically across all four tiers). Icons
            object-contain inside the slot; the Handful (single coin) gets a
            tighter max-h so its square shape doesn't dominate the card. */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center py-1.5 sm:py-2">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt={title}
              width={200}
              height={200}
              className={`h-[clamp(84px,25vw,142px)] w-auto max-w-full object-contain ${
                amount <= 100 ? "max-h-[54px] sm:max-h-[78px]" : "max-h-[112px] sm:max-h-[142px]"
              }`}
            />
          ) : (
            <div className="size-20 rounded-2xl" style={{ backgroundColor: PRICE_BG }} />
          )}
        </div>

        {/* Bottom: pill button */}
        <button
          type="button"
          onClick={onBuy}
          className="flex h-9 w-full items-center justify-center rounded-xl text-xs transition-transform active:translate-y-[2px] sm:h-[44px] sm:rounded-xl sm:text-xl"
          style={{ ...poppins, backgroundColor: accent, color: buttonTextColor }}
        >
          {price}
        </button>
      </div>
    </motion.div>
  );
}
