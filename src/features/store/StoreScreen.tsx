import { affordabilityAllowsConfirm, type BuyModalMode } from "./lib/modalAffordability";
import { BundleCard, type BundleProps } from "./components/BundleCard";
import { ItemCard } from "./components/ItemCard";
import { PurchaseConfirmModal } from "./components/PurchaseConfirmModal";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/api";
import { createStoreCheckout, purchaseStoreWithCoins } from "@/lib/repositories/store.repo";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useStoreProducts, useStoreWallet, useStoreInventory } from "@/lib/queries/store.queries";
import {
  trackItemPurchased,
  trackStoreViewed,
  trackPurchaseModalOpened,
  trackPurchaseCancelled,
  trackAvatarPartEquipped,
} from "@/lib/analytics/game-events";
import { useLocale } from "@/contexts/LocaleContext";
import { translatePartName as translateSharedPartName } from "@/lib/avatars/partNames";
import {
  EXTRA_PARTS,
  HAIR_PARTS,
  GLASSES_PARTS,
  FACIAL_HAIR_PARTS,
  JERSEY_DESIGN_PARTS,
  ALL_AVATAR_PARTS,
  SKIN_PARTS,
  type AvatarPart,
} from "@/lib/avatars/parts";
import {
  customizationFromAvatarValue,
} from "@/lib/avatars";
import { useAuthStore } from "@/stores/auth.store";
import { isUnlimitedDevEmail } from "@/lib/auth/devUnlimited";
import { usePlayer } from "@/contexts/PlayerContext";
import { updateMe } from "@/lib/api/endpoints";
import type { AvatarCustomization } from "@/types/game";

const STRIPE_PURCHASES_ENABLED = false;

function formatUsd(priceCents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(priceCents / 100);
}

interface BuyModalState {
  name: string;
  price: string;
  productSlug?: string;
  mode: BuyModalMode;
  /** When set, modal renders the avatar with this part equipped + persists equip on confirm. */
  avatarPart?: AvatarPart;
  /** Avatar customization to use for the preview (built from current user). */
  previewCustomization?: AvatarCustomization;
  /**
   * Numeric coin cost of the item. Affordability is derived from this at
   * render time (against the live wallet), so it stays correct if the wallet
   * refreshes while the modal is open. Leave unset for equip/stripe flows.
   */
  priceCoinsValue?: number;
  /** When true, the price is a coin amount — the modal shows a coin icon. */
  priceInCoins?: boolean;
}

const POPPINS_HEADER = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: "0",
  lineHeight: 1,
} as const;

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h3 className="text-[28px] sm:text-[32px] uppercase text-white" style={POPPINS_HEADER}>
        {title}
      </h3>
      {subtitle && (
        <p
          className="mt-1.5 text-[13px] sm:text-[15px] uppercase tracking-[0.04em] text-white/70"
          style={POPPINS_HEADER}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

// Map of static English part names → translation keys. Football-related
// proper nouns (Ramos, Real Madrid, Liverpool, etc.) intentionally stay
// untranslated since they're brand names.
export interface LocalStorePreview {
  category?: string;
  search?: string;
  customization: AvatarCustomization;
  ownedPartIds: readonly string[];
  coins: number;
  onEquip: (next: AvatarCustomization) => void;
  onPurchase: (productSlug: string) => void;
}

export function StoreScreen({ localPreview }: { localPreview?: LocalStorePreview } = {}) {
  const { t } = useLocale();
  const isLocalPreview = Boolean(localPreview);
  const showCategory = (category: string) => !localPreview?.category || localPreview.category === "all" || localPreview.category === category;
  const normalizeSearch = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();
  const matchesSearch = (part: AvatarPart) => !localPreview?.search || normalizeSearch(part.name).includes(normalizeSearch(localPreview.search.trim()));
  const translatePartName = (name: string) => translateSharedPartName(name, t);
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: productsData } = useStoreProducts(!localPreview);
  const { data: remoteWallet } = useStoreWallet({ enabled: !localPreview });
  const wallet = localPreview ? { coins: localPreview.coins } : remoteWallet;
  const { data: inventoryData } = useStoreInventory(!localPreview);
  const authUser = useAuthStore((state) => state.user);
  // Dev-allowlist accounts: the backend skips every store economy limit for
  // them, so the UI mirrors that by treating items as always affordable.
  const isUnlimited = useMemo(
    () => isUnlimitedDevEmail(authUser?.email),
    [authUser?.email],
  );
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const { player, updateStats } = usePlayer();
  const [buyModal, setBuyModal] = useState<BuyModalState | null>(null);

  /** Currently saved customization (decoded from avatar_url). */
  const currentCustomization = useMemo<AvatarCustomization>(() => {
    return localPreview?.customization ?? authUser?.avatar_customization ?? customizationFromAvatarValue(authUser?.avatar_url ?? player.avatarCustomization?.base);
  }, [localPreview?.customization, authUser?.avatar_customization, authUser?.avatar_url, player.avatarCustomization?.base]);

  /** Set of part ids the user already owns (free defaults + purchased). */
  const ownedPartIds = useMemo(() => {
    const set = new Set<string>(localPreview?.ownedPartIds);
    for (const part of ALL_AVATAR_PARTS) {
      if (part.free) set.add(part.id);
    }
    for (const skin of SKIN_PARTS) {
      if (skin.free) set.add(skin.id);
    }
    for (const entry of (localPreview ? [] : inventoryData?.items ?? [])) {
      const part = ALL_AVATAR_PARTS.find((p) => p.productSlug === entry.slug);
      if (part) set.add(part.id);
      const skin = SKIN_PARTS.find((s) => s.productSlug === entry.slug);
      if (skin) set.add(skin.id);
    }
    return set;
  }, [inventoryData, localPreview]);

  /**
   * Coin affordability check. While the wallet is still loading we treat
   * everything as affordable (the backend re-validates on purchase) so items
   * don't flash "Need more" before the balance arrives.
   */
  const canAffordCoins = (priceCoins: number | undefined) =>
    isUnlimited || !priceCoins || wallet == null || wallet.coins >= priceCoins;

  const productsBySlug = useMemo(() => {
    return new Map((productsData?.items ?? []).map((item) => [item.slug, item]));
  }, [productsData]);

  /**
   * Live coin price for an avatar part. The backend catalogue is the source of
   * truth (priceCents holds the coin amount for coin-priced products); the
   * priceCoins baked into parts.ts is only a fallback for parts that have no
   * backing product, so repricing server-side does not need a client release.
   */
  const partPriceCoins = (part: Pick<AvatarPart, "productSlug" | "priceCoins">) => {
    const product = part.productSlug ? productsBySlug.get(part.productSlug) : undefined;
    return product?.priceCents ?? part.priceCoins;
  };

  const canAffordPart = (part: AvatarPart) => canAffordCoins(partPriceCoins(part));

  const checkoutMutation = useMutation({
    mutationFn: async (productSlug: string) => createStoreCheckout({ productSlug }),
    onSuccess: (result) => {
      window.location.href = result.url;
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        toast.error(t("store.sessionExpired"));
        return;
      }
      toast.error(t("store.unableToStartCheckout"));
    },
  });

  const coinPurchaseMutation = useMutation({
    mutationFn: async (productSlug: string) => purchaseStoreWithCoins({ productSlug }),
    onSuccess: (_data, productSlug) => {
      const product = productsBySlug.get(productSlug);
      const productName = product?.name?.en ?? product?.slug ?? productSlug;
      trackItemPurchased(productSlug, productName, product?.priceCents ?? 0, 'coins');
      toast.success(t("store.purchaseCompleted"));
      // wallet/inventory refresh handled by onSettled below (runs on both paths)
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        toast.error(t("store.sessionExpired"));
        return;
      }
      if (error instanceof ApiError && error.status === 400) {
        toast.error(t("store.notEnoughCoins"));
        return;
      }
      toast.error(t("store.purchaseFailed"));
    },
    // Re-sync wallet + inventory after EVERY attempt — success or failure — so a
    // failed purchase never leaves a stale coin count on screen (which
    // previously made a rejected buy look like it "worked" after a manual reload).
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    },
  });

  useEffect(() => {
    if (!isLocalPreview) trackStoreViewed();
  }, [isLocalPreview]);

  useEffect(() => {
    const purchaseStatus = searchParams.get("purchase");
    if (!purchaseStatus || isLocalPreview) return;
    if (purchaseStatus === "success") {
      toast.success(t("store.purchaseCompleted"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
    }
    if (purchaseStatus === "cancelled") {
      toast.message(t("store.purchaseCancelled"));
    }
    const params = new URLSearchParams(searchParams.toString());
    params.delete("purchase");
    const cleaned = params.toString();
    router.replace(cleaned ? `?${cleaned}` : pathname, { scroll: false });
  }, [searchParams, pathname, queryClient, router, isLocalPreview, t]);

  const coinBundles = useMemo<BundleProps[]>(() => {
    const config: Array<{ id: string; title: string; amount: number; bonus?: number; isPopular?: boolean; slug: string; imageSrc: string }> = [
      { id: "1", title: "Handful", amount: 100, slug: "coin_pack_100", imageSrc: "/assets/store/coin_handful.webp" },
      { id: "2", title: "Pouch", amount: 550, bonus: 10, isPopular: true, slug: "coin_pack_550", imageSrc: "/assets/store/coin_pouch.webp" },
      { id: "3", title: "Chest", amount: 1200, bonus: 20, slug: "coin_pack_1200", imageSrc: "/assets/store/coin_chest.webp" },
      { id: "4", title: "Vault", amount: 3000, bonus: 50, slug: "coin_pack_3000", imageSrc: "/assets/store/coin_vault.webp" },
    ];

    return config.map((item) => {
      const product = productsBySlug.get(item.slug);
      const price = product ? formatUsd(product.priceCents) : "—";
      return {
        id: item.id,
        title: item.title,
        amount: item.amount,
        bonus: item.bonus,
        isPopular: item.isPopular,
        imageSrc: item.imageSrc,
        price,
        onBuy: product ? () => setBuyModal({
          name: item.title,
          price,
          productSlug: item.slug,
          mode: "stripe",
        }) : undefined,
      };
    });
  }, [productsBySlug]);

  const purchasePending = checkoutMutation.isPending || coinPurchaseMutation.isPending;

  /** Persist structured customization to the backend. */
  const persistCustomization = async (next: AvatarCustomization) => {
    try {
      if (localPreview) { localPreview.onEquip(next); return; }
      const updated = await updateMe({ avatar_customization: next });
      updateStats({ avatarCustomization: next });
      if (authUser) {
        setAuthenticated({ ...authUser, avatar_customization: updated.avatar_customization ?? next });
      }
    } catch {
      toast.error(t("store.couldNotSaveAvatar"));
    }
  };

  /** Open the buy / equip modal for an avatar part (always with preview). */
  const openAvatarPartModal = (part: AvatarPart) => {
    const previewCustomization: AvatarCustomization = {
      ...currentCustomization,
      [part.slot]: part.id,
    };
    const isOwned = ownedPartIds.has(part.id);
    const modalMode: BuyModalState["mode"] = isOwned ? "equip" : part.productSlug ? "coins" : "none";
    if (part.productSlug && !localPreview) {
      trackPurchaseModalOpened(part.productSlug, modalMode, {
        affordable: isOwned || canAffordPart(part),
      });
    }
    const livePrice = partPriceCoins(part);
    setBuyModal({
      name: translatePartName(part.name),
      price: isOwned ? "" : livePrice ? livePrice.toLocaleString() : "—",
      priceInCoins: !isOwned && Boolean(livePrice),
      productSlug: part.productSlug,
      mode: modalMode,
      avatarPart: part,
      previewCustomization,
      priceCoinsValue: isOwned ? undefined : livePrice,
    });
  };

  /**
   * Live coin cost for the open modal. Re-derived from the catalogue on every
   * render so a modal opened before the products query resolved does not stay
   * pinned to the parts.ts fallback captured at open time.
   */
  const modalPriceCoins = buyModal?.avatarPart
    ? partPriceCoins(buyModal.avatarPart)
    : buyModal?.priceCoinsValue;

  /** Live affordability for the open modal — re-derived when the wallet updates. */
  const modalAffordable = canAffordCoins(modalPriceCoins);
  // Retain raw coin affordability for purchase analytics; the confirm button
  // must not consult the wallet for an owned part in equip mode.
  const modalCanConfirm = affordabilityAllowsConfirm(buyModal?.mode, modalAffordable);

  const handleConfirm = () => {
    if (!buyModal || purchasePending) return;
    if (localPreview) {
      if (!buyModal.avatarPart) return;
      try {
        if (buyModal.mode === "coins" && buyModal.productSlug) localPreview.onPurchase(buyModal.productSlug);
        localPreview.onEquip({ ...currentCustomization, [buyModal.avatarPart.slot]: buyModal.avatarPart.id });
        toast.success(t("store.equipped", { name: buyModal.name }));
        setBuyModal(null);
      } catch (error) { toast.error(error instanceof Error ? error.message : "Could not equip item"); }
      return;
    }
    if (buyModal.mode === "equip" && buyModal.avatarPart) {
      const part = buyModal.avatarPart;
      void persistCustomization({ ...currentCustomization, [part.slot]: part.id });
      trackAvatarPartEquipped(part.slot, part.id);
      toast.success(t("store.equipped", { name: translatePartName(part.name) }));
      setBuyModal(null);
      return;
    }
    if (!buyModal.productSlug || buyModal.mode === "none") {
      toast.message(t("store.notPurchasableYet"));
      setBuyModal(null);
      return;
    }
    if (buyModal.mode === "stripe") {
      checkoutMutation.mutate(buyModal.productSlug);
      return;
    }
    if (!canAffordCoins(modalPriceCoins)) {
      toast.error(t("store.notEnoughCoins"));
      setBuyModal(null);
      return;
    }
    const partToEquip = buyModal.avatarPart;
    coinPurchaseMutation.mutate(buyModal.productSlug, {
      onSuccess: async () => {
        if (partToEquip) {
          await persistCustomization({
            ...currentCustomization,
            [partToEquip.slot]: partToEquip.id,
          });
        }
      },
      onSettled: () => setBuyModal(null),
    });
  };

  return (
    <div className="min-h-screen pb-20 flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto max-w-5xl py-8 space-y-14 px-4 md:px-0">

          {STRIPE_PURCHASES_ENABLED && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.1 }}
            >
              <SectionHeader title={t("store.coinsTitle")} subtitle={t("store.coinsSubtitle")} />
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {coinBundles.map((bundle, i) => (
                  <motion.div
                    key={bundle.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.1 + i * 0.05 }}
                  >
                    <BundleCard {...bundle} />
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}


          {/* Kits are the headline items: first, before the smaller cosmetics. */}
          <motion.section hidden={!showCategory("jerseys")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.25 }}
          >
            <SectionHeader title={t("store.jerseysTitle")} />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {JERSEY_DESIGN_PARTS.filter((p) => localPreview || !p.localOnly).filter(matchesSearch).map((part, i) => (
                <motion.div
                  key={part.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.25 + i * 0.04 }}
                >
                  <ItemCard
                    name={translatePartName(part.name)}
                    asset={part.asset}
                    price={partPriceCoins(part) ? partPriceCoins(part)!.toLocaleString() : "—"}
                    imageSize="lg"
                    owned={ownedPartIds.has(part.id)}
                    onBuy={() => openAvatarPartModal(part)}
                  />
                </motion.div>
              ))}
            </div>
          </motion.section>

          <motion.section hidden={!showCategory("hair")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.3 }}
          >
            <SectionHeader title={t("store.hairTitle")} />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {HAIR_PARTS.filter((p) => !p.free && (localPreview || !p.localOnly)).filter(matchesSearch).map((part, i) => (
                <motion.div
                  key={part.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.3 + i * 0.04 }}
                >
                  <ItemCard
                    name={translatePartName(part.name)}
                    asset={part.asset}
                    price={partPriceCoins(part) ? partPriceCoins(part)!.toLocaleString() : "—"}
                    mannequinPart={part}
                    owned={ownedPartIds.has(part.id)}
                    onBuy={() => openAvatarPartModal(part)}
                  />
                </motion.div>
              ))}
            </div>
          </motion.section>

          {['headwear', 'accessories'].map(category => (
            <section key={category} id={category} hidden={!showCategory(category)}>
              <SectionHeader title={category === 'headwear' ? t('store.headwearTitle') : t('store.accessoriesTitle')} />
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {EXTRA_PARTS.filter(part => category === 'headwear' ? part.slot === 'headwear' : part.slot !== 'headwear').filter(matchesSearch).map(part => (
                  <ItemCard key={part.id} name={translatePartName(part.name)} asset={part.asset} price={(partPriceCoins(part) ?? 0).toLocaleString()} owned={ownedPartIds.has(part.id)}
                    mannequinPart={part} onBuy={() => openAvatarPartModal(part)} />
                ))}
              </div>
            </section>
          ))}

          <motion.section hidden={!showCategory("glasses")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.35 }}
          >
            <SectionHeader title={t("store.glassesTitle")} />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {GLASSES_PARTS.filter((p) => localPreview || !p.localOnly).filter(matchesSearch).map((part, i) => (
                <motion.div
                  key={part.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.35 + i * 0.04 }}
                >
                  <ItemCard
                    name={translatePartName(part.name)}
                    asset={part.asset}
                    price={partPriceCoins(part) ? partPriceCoins(part)!.toLocaleString() : "—"}
                    mannequinPart={part}
                    owned={ownedPartIds.has(part.id)}
                    onBuy={() => openAvatarPartModal(part)}
                  />
                </motion.div>
              ))}
            </div>
          </motion.section>

          <motion.section hidden={!showCategory("facialHair")}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.4 }}
          >
            <SectionHeader title={t("store.facialHairTitle")} />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {FACIAL_HAIR_PARTS.filter(p => localPreview || !p.localOnly).filter(matchesSearch).map((part, i) => (
                <motion.div
                  key={part.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.4 + i * 0.04 }}
                >
                  <ItemCard
                    name={translatePartName(part.name)}
                    asset={part.asset}
                    price={partPriceCoins(part) ? partPriceCoins(part)!.toLocaleString() : "—"}
                    mannequinPart={part}
                    owned={ownedPartIds.has(part.id)}
                    onBuy={() => openAvatarPartModal(part)}
                  />
                </motion.div>
              ))}
            </div>
          </motion.section>

          <PurchaseConfirmModal
            open={!!buyModal}
            onClose={() => {
              if (purchasePending) return;
              // Dismissing an unaffordable preview isn't a purchase decision —
              // keep it out of the purchase_cancelled funnel.
              if (!localPreview && buyModal?.productSlug && modalCanConfirm) {
                trackPurchaseCancelled(buyModal.productSlug);
              }
              setBuyModal(null);
            }}
            onConfirm={handleConfirm}
            isPending={purchasePending}
            name={buyModal?.name ?? ""}
            price={
              buyModal?.mode === "equip"
                ? ""
                : modalPriceCoins
                ? modalPriceCoins.toLocaleString()
                : buyModal?.price ?? ""
            }
            priceInCoins={buyModal?.mode === "equip" ? false : buyModal?.priceInCoins ?? false}
            previewCustomization={buyModal?.previewCustomization}
            confirmLabel={buyModal?.mode === "equip" ? t("store.equip") : undefined}
            affordable={modalCanConfirm}
          />

        </div>
      </div>
    </div>
  );
}
