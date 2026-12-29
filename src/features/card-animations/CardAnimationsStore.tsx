"use client";

import { trackCoinItemOpened, trackItemPurchased } from "@/lib/analytics/game-events";
import { useLocalCosmetic } from "@/features/store/useLocalCosmetic";
import { useMemo, useState, type CSSProperties } from "react";
import { toast } from "sonner";

import { useLocale } from "@/contexts/LocaleContext";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { BuyButton, TickIcon } from "@/features/store/components/BuyButton";
import { TileName } from "@/features/store/components/TileName";
import { RarityDot, asItemRarity } from "@/features/store/rarity";
import afford from "@/features/store/afford.module.css";
import { SearchGroup, SearchItem } from "@/features/store/search/StoreSearchProvider";
import { useTierLabel } from "@/hooks/useTierLabel";
import { useOwnBestRank } from "@/features/profile/season3/useOwnBestRank";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import {
  useBuyCardAnimation,
  useCardAnimationCatalogue,
  useCardAnimationLocker,
  useCardAnimationQuote,
  useSetCardAnimation,
  type CardAnimationBuyFailure,
} from "./api";
import {
  CARD_ANIMATIONS,
  CARD_ANIMATION_IDS,
  cardAnimationSlug,
  CARD_ANIMATION_NAME_KEY,
  CARD_ANIMATION_RARITY_KEY,
  PREVIEW_PLAY_GAP_S,
  type CardAnimationDef,
  type CardAnimationId,
  type CardMoveId,
} from "./catalog";
import { FigurePlayBudgetProvider } from "./playBudget";

/** The store's buy-button purple (ItemCard / PurchaseConfirmModal). */
const BUY = { backgroundColor: "#BA02E8" } as const;
const HEADER = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;

const FAILURE_KEY = {
  insufficient_coins: "store.notEnoughCoins",
  already_owned: "cardAnimations.alreadyOwned",
  unavailable: "cardAnimations.unavailable",
  price_changed: "cardAnimations.priceChanged",
  sign_in: "cardAnimations.signIn",
  failed: "store.purchaseFailed",
} as const satisfies Record<CardAnimationBuyFailure, string>;

type Pending = { kind: "item"; def: CardAnimationDef; slug: string; price: number } | { kind: "bundle"; slug: string; price: number };

/** The viewer's own card, as the previews draw it: their tier frame (or Academy while unranked) and figure. */
function usePreviewCard() {
  const tierLabel = useTierLabel();
  const user = useAuthStore((s) => s.user);
  const { t } = useLocale();
  const best = useOwnBestRank();
  const customization: AvatarCustomization = user?.avatar_customization ?? {};
  return {
    customization,
    tier: best?.tier ?? "Academy",
    // Unranked: no label, so a grid of previews doesn't repeat "Unranked" on every card.
    label: best ? tierLabel(best.tier) : "",
    rp: best ? `${best.rp} ${t("leaderboard.colRP")}` : undefined,
  };
}

/** The store search's key for the bundle card. */
const BUNDLE_KEYS = ["bundle"];

/**
 * Season 3 store: card animations (idle moves for your profile card), bought with coins and used from here or the profile.
 * The store search shows and hides each move (`SearchItem`) and the bundle (key "bundle").
 */
export function CardAnimationsStoreSection() {
  const { t, locale } = useLocale();
  const catalogue = useCardAnimationCatalogue();
  const { locker: server, signedIn } = useCardAnimationLocker();
  const local = useLocalCosmetic("card-animation", server?.enabled === false);
  const locker = useMemo(() => local ? {
    enabled: true, owned: CARD_ANIMATION_IDS, on: true,
    equipped: CARD_ANIMATION_IDS.find(id => id === local.selected) ?? "idle-bounce",
  } : server, [local, server]);
  const { buy, busy } = useBuyCardAnimation();
  const { set, busy: saving } = useSetCardAnimation();
  const { data: wallet } = useStoreWallet({ enabled: signedIn });
  const card = usePreviewCard();
  const [pending, setPending] = useState<Pending | null>(null);
  const bundleQuote = useCardAnimationQuote(catalogue.bundle?.slug ?? null);

  const owned = useMemo(() => new Set<CardMoveId>(["idle-bounce", ...(locker?.owned ?? [])]), [locker]);
  // Cheapest first; the free default leads.
  const items = CARD_ANIMATIONS.filter((def) => def.rarity === "free" || owned.has(def.id) || catalogue.items[def.id])
    .map((def, i) => ({ def, i, price: def.rarity === "free" ? -1 : catalogue.items[def.id]?.price ?? def.price }))
    .sort((a, b) => a.price - b.price || a.i - b.i)
    .map(({ def }) => def);
  const forSale = Object.keys(catalogue.items).length > 0;
  // Server switch off (the locker says so), or nothing on sale and nothing owned: no section.
  if (locker?.enabled === false || (!forSale && (locker?.owned.length ?? 0) === 0)) return null;
  const coins = (n: number) => n.toLocaleString(locale);

  const preview = (id: CardAnimationId, width: string) => (
    <RankFrameCard
      tier={card.tier}
      tierLabel={card.label}
      rpLabel={card.rp}
      customization={card.customization}
      animation={id}
      animationGap={PREVIEW_PLAY_GAP_S}
      className={width}
      sizes="160px"
    />
  );

  const use = async (id: CardAnimationId) => {
    const next = local ? local.choose(id) : await set({ animation: id, on: true });
    if (next) toast.success(t("cardAnimations.nowOnCard", { name: t(CARD_ANIMATION_NAME_KEY[id]) }));
    else toast.error(t("cardAnimations.saveFailed"));
  };

  const bundlePrice = bundleQuote.data && !bundleQuote.data.owned && bundleQuote.data.price > 0 ? bundleQuote.data.price : null;
  // The bundle's quote of now: it falls with each of its items bought.
  const price = !pending ? 0 : pending.kind === "bundle" ? bundlePrice ?? pending.price : pending.price;
  const confirm = async () => {
    if (!pending || busy) return;
    const result = await buy(pending.slug, price);
    if (!result.ok) {
      toast.error(t(FAILURE_KEY[result.reason]));
      if (result.reason !== "insufficient_coins") setPending(null);
      return;
    }
    trackItemPurchased(pending.slug, pending.slug, result.spent ?? price);
    toast.success(t("cardAnimations.bought", { name: pending.kind === "item" ? t(CARD_ANIMATION_NAME_KEY[pending.def.id]) : t("cardAnimations.bundleName") }));
    setPending(null);
  };

  const bundle = catalogue.bundle;
  // The bundle's contents as the product lists them; its price is this account's quote (25 % off what isn't owned).
  const bundleItems = (bundle?.items ?? []).flatMap((slug) => CARD_ANIMATION_IDS.filter((id) => cardAnimationSlug(id) === slug));
  const bundleOwnedAll = bundleItems.length > 0 && bundleItems.every((id) => owned.has(id));
  const affordable = !pending || wallet == null || wallet.coins >= price;
  const showBundle = bundle && bundleItems.length > 0 && !bundleOwnedAll && bundlePrice !== null;

  return (
    <section id="card-animations" data-store-card-animations>
      <div className="mb-6">
        <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={HEADER}>{t("cardAnimations.title")}</h3>
        <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={HEADER}>{t("cardAnimations.subtitle")}</p>
      </div>

      {/* A dozen live figures at once is too much for a weak phone: two play at a time, taking turns. */}
      <FigurePlayBudgetProvider max={2}>
      {showBundle && (
        <SearchGroup section="card-animations" keys={BUNDLE_KEYS}>
        <SearchItem section="card-animations" itemKey="bundle">
        <div className="mb-4 flex flex-col gap-4 rounded-[20px] border-2 border-brand-yellow/60 bg-store-card p-4 sm:flex-row sm:items-center" data-card-anim-bundle data-figure-hover>
          <div className="flex shrink-0 justify-center gap-1.5">
            {bundleItems.slice(0, 2).map((id) => <div key={id}>{preview(id, "w-[84px]")}</div>)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[20px] uppercase text-white" style={HEADER}>{t("cardAnimations.bundleName")}</div>
            <div className="mt-1 text-[11px] font-bold uppercase tracking-wide text-white/55">{t("cardAnimations.bundleBody", { count: bundleItems.length })}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {bundleItems.map((id) => (
                <span key={id} className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold uppercase", owned.has(id) ? "bg-white/[0.06] text-white/40 line-through" : "bg-white/10 text-white")}>
                  {t(CARD_ANIMATION_NAME_KEY[id])}
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            disabled={busy || !signedIn}
            onClick={() => {
              trackCoinItemOpened(bundle.slug, bundlePrice, wallet?.coins);
              setPending({ kind: "bundle", slug: bundle.slug, price: bundlePrice });
            }}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[12px] px-4 text-[14px] uppercase text-white disabled:opacity-50"
            style={{ ...HEADER, ...BUY }}
            data-card-anim-buy="bundle"
            aria-label={`${t("cardAnimations.buy")} ${t("cardAnimations.bundleName")} · ${coins(bundlePrice)}`}
          >
            {coins(bundlePrice)} <CoinIcon size={18} />
          </button>
        </div>
        </SearchItem>
        </SearchGroup>
      )}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {items.map((def) => {
          const has = owned.has(def.id);
          const inUse = locker?.on === true && locker.equipped === def.id;
          const product = catalogue.items[def.id];
          return (
            <SearchItem key={def.id} section="card-animations" itemKey={def.id}>
            <div className={cn("relative flex flex-col items-center rounded-[20px] bg-store-card px-3 pb-3 pt-4 [contain-intrinsic-size:auto_276px] [content-visibility:auto] sm:[contain-intrinsic-size:auto_302px]", !has && product && afford.card)}
              style={!has && product ? ({ ["--price" as string]: product.price } as CSSProperties) : undefined} data-card-anim-item={def.id} data-figure-hover>
              <RarityDot rarity={asItemRarity(def.rarity)} label={t(CARD_ANIMATION_RARITY_KEY[def.rarity])} />
              <div className={afford.art}>{preview(def.id, "w-[112px] sm:w-[128px]")}</div>
              <TileName name={t(CARD_ANIMATION_NAME_KEY[def.id])} className="mt-3 text-[14px]" />
              <div className={cn("mt-auto w-full pt-3", afford.price)}>
                {inUse ? (
                  <div className="flex h-10 items-center justify-center gap-1.5 rounded-[12px] bg-brand-green/15 text-[12px] font-bold uppercase text-brand-green-light">
                    <TickIcon />{t("cardAnimations.inUse")}
                  </div>
                ) : has ? (
                  <button
                    type="button"
                    disabled={saving || !locker?.enabled}
                    onClick={() => void use(def.id)}
                    className="h-10 w-full rounded-[12px] border-2 border-brand-green text-[12px] font-bold uppercase text-white transition-colors hover:bg-brand-green/15 disabled:opacity-50"
                    data-card-anim-use={def.id}
                  >
                    {t("cardAnimations.use")}
                  </button>
                ) : product ? (
                  <BuyButton price={product.price} coins={wallet?.coins} disabled={busy || !signedIn}
                    onClick={() => {
                      trackCoinItemOpened(product.slug, product.price, wallet?.coins);
                      setPending({ kind: "item", def, slug: product.slug, price: product.price });
                    }}
                    style={{ ...HEADER, ...BUY }} data-card-anim-buy={def.id} label={`${t("cardAnimations.buy")} ${t(CARD_ANIMATION_NAME_KEY[def.id])}`} />
                ) : null}
              </div>
            </div>
            </SearchItem>
          );
        })}
      </div>
      </FigurePlayBudgetProvider>

      <PurchaseConfirmModal
        open={!!pending && !(pending.kind === "item" ? owned.has(pending.def.id) : bundleOwnedAll)}
        onClose={() => {
          if (!busy) setPending(null);
        }}
        onConfirm={() => void confirm()}
        isPending={busy}
        name={pending ? (pending.kind === "item" ? t(CARD_ANIMATION_NAME_KEY[pending.def.id]) : t("cardAnimations.bundleName")) : ""}
        price={pending ? coins(price) : ""}
        priceInCoins
        preview={!pending ? undefined : pending.kind === "item" ? preview(pending.def.id, "w-[150px]") : (
          // The bundle: every card move in it, on your card.
          <div className="flex flex-wrap justify-center gap-1.5" data-confirm-preview="card-animations-bundle">
            {bundleItems.map((id) => <div key={id}>{preview(id, bundleItems.length > 3 ? "w-[68px] sm:w-[76px]" : "w-[96px] sm:w-[110px]")}</div>)}
          </div>
        )}
        affordable={affordable}
        shortfall={pending && wallet ? { coins: wallet.coins, price, slug: pending.slug } : undefined}
      />
    </section>
  );
}
