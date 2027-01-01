"use client";

import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { IdentityBadgesTab, IdentityFramesTab, IdentityTitleTab } from "@/features/flair/editor/IdentityTabs";
import { useIdentityLoadout, useSetIdentityLoadout } from "@/features/flair/api";
import { useFlairCopy } from "@/features/flair/copy";
import { frameRefOf, titleView } from "@/features/flair/display";
import { PlayerTitle } from "@/features/flair/PlayerTitle";
import type { FrameRef } from "@/features/flair/FlairFrame";
import { STORE_FRAME_BY_ID } from "@/features/flair/catalog";
import Image from "next/image";
import dynamic from "next/dynamic";
import { trackCoinItemOpened, trackItemPurchased } from "@/lib/analytics/game-events";
import { useCallback, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/useMobile";
import { useAuthStore } from "@/stores/auth.store";
import {
  customizationFromAvatarValue,
  encodeAvatarCustomization,
  resolveAvatarCustomization,
  HAIR_COLORS,
} from "@/lib/avatars";
import {
  EXTRA_SLOTS,
  getPartsBySlot,
  partOnSkin,
  type AvatarSlot,
  ALL_AVATAR_PARTS,
  HAIR_PARTS,
  GLASSES_PARTS,
  FACIAL_HAIR_PARTS,
  JERSEY_PARTS,
  SKIN_PARTS,
  type AvatarPart,
  type SkinPart,
} from "@/lib/avatars/parts";
import { useStoreInventory, useStoreProducts, useStoreWallet } from "@/lib/queries/store.queries";
import { AvatarPreview } from "@/components/AvatarPreview";
import { FigureItemIcon } from "@/components/AvatarFigure";
import { useAvatarKit } from "@/lib/avatars/kitContext";
import { DEFAULT_KIT, KIT_SLOTS, isKitSlot, kitColors } from "@/lib/avatars/kit";
import { Check, Loader2, Lock, X } from "lucide-react";
import { maybeOwned } from "@/features/store/maybeOwned";
import { purchaseStoreWithCoins } from "@/lib/repositories/store.repo";
import { queryKeys } from "@/lib/queries/queryKeys";
import { ApiError } from "@/lib/api/api";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { translatePartName } from "@/lib/avatars/partNames";
import { WL_FRAME_PARTS, wlFramePart } from "@/lib/avatars/frames";
import { useCardAnimationLocker } from "@/features/card-animations/api";
import { PREVIEW_PLAY_GAP_S } from "@/features/card-animations/catalog";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { useTierLabel } from "@/hooks/useTierLabel";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { AvatarCustomization } from "@/types/game";
import { PlayerRank } from "@/features/flair/PlayerRank";
import { RankFrameCard } from "./RankFrameCard";
import { AnimationTab, FramePreviewStatus, FrameTiles } from "./AvatarPickerCardTabs";
import type { MomentTap } from "@/features/matchday-loadout/MomentPicker";
import { MATCHDAY_TAB_LABEL_KEY, MatchdayPreview, MatchdayTabContent, isMatchdayTab, type MatchdayTab } from "@/features/matchday-loadout/MatchdayTabs";
import { ToxicPreview, ToxicTabContent } from "@/features/matchday-loadout/ToxicTab";
import { TOXIC, TOXIC_ITEMS } from "@/features/store/toxic/catalog";
import { shirtName, starName } from "@/features/star-packs/catalog";
import { StarPackHint } from "@/features/star-packs/StarStrip";
import { STAR_PARTS, starPackOfPart } from "@/features/star-packs/parts";
import { sellsToxic } from "@/features/store/toxic/onSale";

// Its offers are only needed by a player short of coins.
const CoinTopUp = dynamic(() => import("@/features/store/coins/CoinTopUp").then((m) => m.CoinTopUp), { ssr: false });

export type AvatarPickerTab = "skin" | AvatarSlot | "frame" | "title" | "badges" | "animation" | MatchdayTab | "toxic";
type SlotTab = AvatarPickerTab;

/** The editor's tabs in four groups: the player, the kit, the card, and what plays in a match (including Toxic Cards). */
const TAB_GROUPS: { label: MessageKey; tabs: SlotTab[] }[] = [
  { label: "profile.avatarPicker.groupPlayer", tabs: ["skin", "hair", "facialHair", "glasses", ...EXTRA_SLOTS] },
  { label: "profile.avatarPicker.groupKit", tabs: ["jersey", ...KIT_SLOTS] },
  { label: "profile.avatarPicker.groupCard", tabs: ["frame", "title", "badges", "animation"] },
  { label: "profile.avatarPicker.groupMatchday", tabs: ["ball", "celebration", "tifo", "toxic"] },
];

/** The player's card as the profile draws it (tier art + labels), for the frame and animation previews. */
export interface AvatarPickerCard {
  tier: string;
  tierLabel: string;
  rpLabel?: string;
}

const SELECTED = "var(--color-white)";
/** Where a Star Pack is offered: the slots its look fills. */
const STAR_TABS: ReadonlySet<SlotTab> = new Set<SlotTab>(["hair", "facialHair", "jersey", "boots"]);

interface AvatarPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentCustomization?: AvatarCustomization | null;
  onSelect: (avatarUrl: string) => void;
  isSaving?: boolean;
  localPreview?: { ownedPartIds: readonly string[]; onPurchase: (slug: string) => void };
  /** Tab shown each time the editor opens (default: the last one used). */
  initialTab?: AvatarPickerTab;
  /** The card the previews stand on; without it, the signed-in player's ranked card. */
  card?: AvatarPickerCard;
}

export function AvatarPicker({
  open,
  onOpenChange,
  currentCustomization,
  onSelect,
  isSaving = false,
  localPreview,
  initialTab,
  card,
}: AvatarPickerProps) {
  const isMobile = useIsMobile();
  const ballId = useOwnedBall(open && !localPreview);
  const queryClient = useQueryClient();
  const { t, locale } = useLocale();
  const { data: inventoryData } = useStoreInventory(!localPreview);
  // Until the inventory answers, nothing is claimed locked (a winner would see "Locked" on their own frame).
  const ownershipKnown = Boolean(localPreview) || inventoryData !== undefined;
  const { data: productsData } = useStoreProducts(!localPreview);
  const { data: wallet } = useStoreWallet({ enabled: open && !localPreview });
  const [activeTab, setActiveTab] = useState<SlotTab>(initialTab ?? "skin");
  const [framePreview, setFramePreview] = useState<string | null>(null);
  const [matchdayReplay, setMatchdayReplay] = useState(0);
  // The Dark Art being played in the preview (none: the equipped goal celebration).
  const [momentTap, setMomentTap] = useState<MomentTap | null>(null);
  const [toxicPreviewGoal, setToxicPreviewGoal] = useState<string | null>(null);
  const endMoment = useCallback(() => setMomentTap(null), []);
  const showKit = useAvatarKit() || Boolean(localPreview);
  const tierLabelOf = useTierLabel();
  const { data: rankedData } = useRankedProfile({ enabled: open && !card && !localPreview });
  // A disabled query still hands back the cache: a local preview never shows the account's rank.
  const ranked = card || localPreview ? undefined : rankedData;
  const previewCard: AvatarPickerCard = card
    ?? (ranked?.placementStatus === "placed"
      ? { tier: ranked.tier, tierLabel: tierLabelOf(ranked.tier), rpLabel: `${ranked.rp} ${t("leaderboard.colRP")}` }
      : { tier: "Academy", tierLabel: localPreview ? "" : t("profileScreen.unranked") });
  const { locker, failed: lockerFailed, signedIn } = useCardAnimationLocker(!localPreview);
  // Season 3, signed in, and not switched off on the server (shown while the locker loads).
  const animationTab = SEASON_3_ENABLED && !localPreview && signedIn && locker?.enabled !== false;
  // The Toxic Cards while they are sold, and always for who has any of them.
  const toxicTab = animationTab && (sellsToxic(productsData?.items) || (inventoryData?.items ?? []).some((item) => TOXIC_ITEMS.some((toxic) => toxic.slug === item.slug)));
  // Season 3 identity (server says so): frames through the loadout with stamps, earned titles, pinned badges.
  const { loadout: identity } = useIdentityLoadout(open && SEASON_3_ENABLED && !localPreview && signedIn);
  // Frames go through the loadout only while items are on (it refuses frame changes otherwise); else the WL tab as today.
  const identityFrames = Boolean(identity?.enabled);
  const { busy: identityBusy } = useSetIdentityLoadout();
  const identityBadges = Boolean(identity?.badgesEnabled);
  const { copy: flairCopy, locale: flairLocale } = useFlairCopy();
  const tab: SlotTab =
    ((activeTab === "animation" || isMatchdayTab(activeTab)) && !animationTab) || (activeTab === "toxic" && !toxicTab) || ((activeTab === "title" || activeTab === "badges") && !identityBadges) ? "skin" : activeTab;

  /**
   * Live coin price for a part. The backend catalogue is the source of truth
   * (priceCents holds the coin amount for coin-priced products); the priceCoins
   * in parts.ts is only a fallback, so server-side repricing needs no release.
   */
  const partPriceCoins = (part?: { productSlug?: string; priceCoins?: number }) => {
    const product = part?.productSlug
      ? (productsData?.items ?? []).find((item) => item.slug === part.productSlug)
      : undefined;
    return product?.priceCents ?? part?.priceCoins;
  };

  const TAB_LABELS: Record<SlotTab, string> = {
    headwear: t("store.headwearTitle"), earwear: t("store.earringsTitle"), armwear: t("store.armbandsTitle"), wristwear: t("store.wristbandsTitle"), facePaint: t("store.facePaintTitle"),
    skin: t('profile.avatarPicker.tabSkin'),
    jersey: t('profile.avatarPicker.tabJersey'),
    shorts: t('profile.avatarPicker.tabShorts'),
    socks: t('profile.avatarPicker.tabSocks'),
    boots: t('profile.avatarPicker.tabBoots'),
    hair: t('profile.avatarPicker.tabHair'),
    glasses: t('profile.avatarPicker.tabGlasses'),
    facialHair: t('profile.avatarPicker.tabFacialHair'),
    frame: t('wlRewards.framesTab'),
    title: flairCopy.ui.title,
    badges: flairCopy.ui.badges,
    animation: t('profile.avatarPicker.tabAnimation'),
    ball: t(MATCHDAY_TAB_LABEL_KEY.ball),
    celebration: t(MATCHDAY_TAB_LABEL_KEY.celebration),
    tifo: t(MATCHDAY_TAB_LABEL_KEY.tifo),
    toxic: t("store.rm.toxicCards"),
  };
  const [pendingPurchase, setPendingPurchase] = useState<{
    type: "skin" | "part";
    skin?: SkinPart;
    part?: AvatarPart;
    /** The account the window was opened on: its coins, nobody else's. */
    owner?: string;
  } | null>(null);

  /** The committed customization (from props). Missing → default avatar. Resolved, so adding a key (a frame) to an
   *  old `base`-only look never drops its jersey and hair. */
  const current = useMemo<AvatarCustomization>(
    () => resolveAvatarCustomization(currentCustomization ?? customizationFromAvatarValue(null)),
    [currentCustomization],
  );

  // Working "draft" look — selecting items only PREVIEWS them here; nothing is
  // saved until the user taps Save. Lets the user try multiple parts together.
  // Re-seeded from the committed look on each OPEN transition (so reopening
  // discards an unsaved draft). Uses the React "adjust state during render"
  // pattern (compare a tracked value, no setState-in-effect).
  const [draft, setDraft] = useState<AvatarCustomization>(current);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(current); // re-seed on the closed→open transition
      setFramePreview(null);
      if (initialTab) setActiveTab(initialTab);
    }
  }
  const isDirty = encodeAvatarCustomization(draft) !== encodeAvatarCustomization(current);

  /** Set of part ids the user owns (free + purchased). Mirrors the backend's
   *  ownership check (`assertAvatarCustomizationAllowed`) — no dev-mode
   *  unlock here, since saving an unowned part is rejected server-side
   *  anyway and the mismatch made local saves fail confusingly. */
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
      const frame = WL_FRAME_PARTS.find((f) => f.productSlug === entry.slug);
      if (frame) set.add(frame.id);
      const skin = SKIN_PARTS.find((s) => s.productSlug === entry.slug);
      if (skin) set.add(skin.id);
    }
    return set;
  }, [inventoryData, localPreview]);

  // Commit the draft look (called by the Save button).
  const handleSave = () => {
    onSelect(encodeAvatarCustomization(draft));
  };

  const wearBought = (slug: string, p: NonNullable<typeof pendingPurchase>) => {
    // Its window was left meanwhile: bought, but the look chosen since stays.
    if (pendingItem?.productSlug !== slug) {
      toast.success(t('store.purchaseCompleted'));
      return;
    }
    // Apply the freshly-bought item to the DRAFT (preview). It's saved when the
    // user taps Save, like any other selection.
    if (p.type === "skin" && p.skin) {
      setDraft((d) => ({ ...d, skin: p.skin!.id }));
      toast.success(t('profile.skinEquipped', { name: translatePartName(p.skin.name, t) }));
    } else if (p.type === "part" && p.part) {
      setDraft((d) => ({ ...d, [p.part!.slot]: p.part!.id }));
      toast.success(t('profile.partEquipped', { name: translatePartName(p.part.name, t) }));
    }
    setPendingPurchase(null);
  };

  const purchaseMutation = useMutation({
    mutationFn: async ({ slug: productSlug, price, owner }: { slug: string; price: number; owner?: string; item: NonNullable<typeof pendingPurchase> }) => {
      if (localPreview) { localPreview.onPurchase(productSlug); return; }
      // Never more than the price on screen, and never from another account's coins.
      return purchaseStoreWithCoins({ productSlug, maxPrice: price }, owner);
    },
    onSuccess: (result, { slug, price, item: p }) => {
      if (!localPreview) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
      }
      if (!localPreview) trackItemPurchased(slug, slug, result?.receipt?.coinsSpent ?? price);
      wearBought(slug, p);
    },
    onError: (error, { slug, item: p }) => {
      const code = error instanceof ApiError ? (error.data as { code?: unknown } | null)?.code : null;
      if (!localPreview && (code === "already_owned" || maybeOwned(slug))) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.inventory() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
      }
      // An earlier try went through after all, its answer lost on the way.
      if (code === "already_owned") {
        wearBought(slug, p);
        return;
      }
      if (code === "price_changed") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.store.products() });
        toast.error(t('store.priceChanged'));
        return;
      }
      if (error instanceof ApiError && error.status === 400) {
        toast.error(t('profile.notEnoughCoins'));
        return;
      }
      toast.error(localPreview && error instanceof Error ? error.message : t('profile.purchaseFailedRetry'));
    },
  });

  const pendingItem = pendingPurchase?.type === "skin" ? pendingPurchase.skin : pendingPurchase?.part;
  const pendingPrice = partPriceCoins(pendingItem);
  // Unknown while the balance loads: the server has the last word then.
  const coins = wallet?.coins ?? null;
  const short = coins !== null && pendingPrice ? Math.max(0, pendingPrice - coins) : 0;

  // On its way, or gone through unheard: the balance may already be the one after it, and the server says.
  const unsure = purchaseMutation.isPending || maybeOwned(pendingItem?.productSlug);
  // Opened before the owned list had loaded: theirs already, nothing to buy.
  const alreadyTheirs = !purchaseMutation.isPending && Boolean(pendingItem && ownedPartIds.has(pendingItem.id));

  const openBuy = (next: NonNullable<typeof pendingPurchase>) => {
    const item = next.type === "skin" ? next.skin : next.part;
    if (!localPreview && item?.productSlug) trackCoinItemOpened(item.productSlug, partPriceCoins(item), coins, "customise");
    setPendingPurchase({ ...next, owner: useAuthStore.getState().user?.id });
  };

  const handleSelectSkin = (skin: SkinPart) => {
    // Owned/free → preview in the draft (saved on Save). Locked → buy first.
    if (skin.free || ownedPartIds.has(skin.id)) {
      setDraft((d) => ({ ...d, skin: skin.id }));
      return;
    }
    if (skin.productSlug) {
      openBuy({ type: "skin", skin });
    }
  };

  const handleSelectPart = (
    slot: AvatarSlot,
    part: AvatarPart | null,
  ) => {
    if (part === null) {
      setDraft((d) => {
        const next = { ...d };
        delete next[slot];
        return next;
      });
      return;
    }
    if (part.free || ownedPartIds.has(part.id)) {
      setDraft((d) => ({ ...d, [slot]: part.id }));
      return;
    }
    if (part.productSlug) {
      openBuy({ type: "part", part });
    }
  };

  const shownTab = (item: SlotTab) =>
    (!(EXTRA_SLOTS as readonly string[]).includes(item) || getPartsBySlot(item as AvatarSlot).length > 0)
    && (!isKitSlot(item) || showKit)
    && ((item !== "animation" && !isMatchdayTab(item)) || animationTab)
    && (item !== "toxic" || toxicTab)
    && ((item !== "title" && item !== "badges") || identityBadges);

  const TabBar = (
    <div className="space-y-1.5 border-b border-line pb-2.5" data-avatar-tab-groups>
      {TAB_GROUPS.map((group) => {
        const tabs = group.tabs.filter(shownTab);
        if (tabs.length === 0) return null;
        return (
          <div key={group.label} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5" data-avatar-tab-group={group.label}>
            <span className="w-[76px] shrink-0 font-poppins text-xs font-bold text-white/50">{t(group.label)}</span>
            <div className="flex flex-wrap gap-1.5">
              {tabs.map((item) => {
                const isActive = tab === item;
                const isToxic = item === "toxic";
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={isActive}
                    data-avatar-tab={item}
                    onClick={() => {
                      setActiveTab(item);
                      setFramePreview(null);
                      setMomentTap(null);
                    }}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-black transition-colors",
                      isActive ? "text-black" : "text-white/70 hover:text-white",
                    )}
                    style={{
                      backgroundColor: isActive ? SELECTED : "var(--color-raised)",
                      border: `1.5px solid transparent`,
                    }}
                  >
                    {TAB_LABELS[item]}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  /** Skin tab — shows 4 skins; locked ones open the buy modal. */
  const SkinTab = (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {SKIN_PARTS.map((skin) => {
        const owned = ownedPartIds.has(skin.id);
        const selected = draft.skin === skin.id;
        const previewCustomization: AvatarCustomization = { ...draft, skin: skin.id };
        return (
          <button
            key={skin.id}
            type="button"
            disabled={isSaving}
            onClick={() => handleSelectSkin(skin)}
            className="group relative flex flex-col items-center gap-2 rounded-2xl bg-surface-card py-3 transition-all active:translate-y-[1px]"
            style={{
              border: `2px solid ${selected ? SELECTED : "rgba(255,255,255,0.1)"}`,
            }}
          >
            <div className="relative flex h-32 sm:h-36 items-center justify-center">
              <AvatarPreview customization={previewCustomization} width={isMobile ? 100 : 120} />
              {!owned && (
                <div className="absolute inset-0 rounded-2xl bg-black/25 flex items-center justify-center">
                  <Lock className="size-5 text-white/70" />
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-white/70">
                {translatePartName(skin.name, t)}
              </span>
              {!owned && partPriceCoins(skin) && (
                <span className="text-xs font-black text-brand-yellow">
                  {partPriceCoins(skin)}
                </span>
              )}
            </div>
            {selected && (
              <div
                className="absolute top-2 right-2 size-5 rounded-full flex items-center justify-center"
                style={{ backgroundColor: SELECTED }}
              >
                <Check className="size-3 text-black" strokeWidth={3} />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );

  /** The frame on the preview card: the tapped one, else the draft's. */
  const shownFrame = wlFramePart(framePreview ?? draft.frame);
  const FramesTab = (
    <FrameTiles
      ballId={ballId}
      owned={(id) => ownedPartIds.has(id)}
      ownershipKnown={ownershipKnown}
      customization={draft}
      equipped={draft.frame}
      previewing={shownFrame?.id ?? null}
      disabled={isSaving}
      onNone={() => {
        setFramePreview(null);
        setDraft((d) => ({ ...d, frame: undefined }));
      }}
      onPreview={setFramePreview}
    />
  );

  /** The frame the identity tabs preview: the tapped one (owned or for sale), else the equipped one with its stamp. */
  const identityPreviewFrame: FrameRef | null = (() => {
    if (!identity) return null;
    const item = framePreview ?? identity.frame.equipped?.item ?? null;
    if (!item) return null;
    const owned = identity.frame.owned.find((f) => f.item === item);
    if (owned) {
      const stampRef = item === identity.frame.equipped?.item ? identity.frame.equipped.stampRef : null;
      const stamp = owned.stamps.find((s) => s.ref === stampRef) ?? owned.stamps[0] ?? null;
      return frameRefOf({ item, kind: owned.kind, stamp: stamp ? { ref: stamp.ref, kind: owned.kind === "season" ? "season" : "wl", params: stamp.params } : null }, flairCopy, flairLocale);
    }
    return item in STORE_FRAME_BY_ID ? { kind: "store", id: item as keyof typeof STORE_FRAME_BY_ID } : null;
  })();

  const cardPreview = (customization: AvatarCustomization, animation: Parameters<typeof RankFrameCard>[0]["animation"] = null, flairFrame: FrameRef | null = null) => (
    <div className="flex flex-col items-center gap-2">
      <RankFrameCard
        previewFrame={tab === "frame" && !!(flairFrame || customization.frame)}
        portrait
        ballId={ballId}
        flairFrame={flairFrame}
        tier={previewCard.tier}
        tierLabel={previewCard.tierLabel}
        rpLabel={previewCard.rpLabel}
        rewardFrame
        customization={customization}
        animation={animation}
        animationGap={PREVIEW_PLAY_GAP_S}
        className="w-[120px] sm:w-[144px]"
        sizes="144px"
      />
      {SEASON_3_ENABLED && <PlayerRank tier={previewCard.tier} label={previewCard.tierLabel} rp={previewCard.rpLabel} />}
    </div>
  );

  const withPacks = (slot: AvatarSlot, parts: readonly AvatarPart[]) => [...parts, ...STAR_PARTS.filter((part) => part.slot === slot)];
  const partLabel = (part: AvatarPart) => {
    const star = part.packOnly ? starPackOfPart(part.id) : null;
    if (!star) return translatePartName(part.name, t);
    const shirt = star.shirts.findIndex(({ id }) => id === part.id);
    return shirt < 0 ? starName(star, locale) : `${starName(star, locale)} · ${shirtName(star, shirt, locale)}`;
  };

  /** What a slot's grid lists: earned (never sold) and Star Pack parts only once owned, and
   *  those first, so a Weekend League jersey is not buried under sixty kits. */
  const visibleParts = (parts: AvatarPart[]) => {
    const listed = parts.filter((part) => (localPreview || !part.localOnly) && (!(part.rewardOnly || part.packOnly) || ownedPartIds.has(part.id))
      // Paid kit is listed once its catalogue product is on sale (seeded inactive).
      && (!part.kit || part.free || localPreview || ownedPartIds.has(part.id) || (productsData?.items ?? []).some((item) => item.slug === part.productSlug)));
    const first = (part: AvatarPart) => Boolean(part.rewardOnly || part.packOnly);
    return [...listed.filter(first), ...listed.filter((part) => !first(part))];
  };

  /** Generic owned-parts grid for jersey/hair/glasses/facialHair. */
  const renderSlotGrid = (
    slot: AvatarSlot,
    parts: AvatarPart[],
  ) => {
    // Kit slots always show something: an empty slot wears the free default.
    const kitSlot = isKitSlot(slot) ? slot : null;
    const currentValue = draft[slot] ?? (kitSlot ? DEFAULT_KIT[kitSlot].id : undefined);

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {/* "None" option */}
          {!kitSlot && <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSelectPart(slot, null)}
            className="group relative flex flex-col items-center justify-center gap-2 rounded-2xl bg-surface-card py-3 transition-all active:translate-y-[1px]"
            style={{
              border: `2px solid ${!currentValue ? SELECTED : "rgba(255,255,255,0.1)"}`,
            }}
          >
            <div className="flex size-20 sm:size-24 items-center justify-center rounded-full border-2 border-dashed border-line">
              <X className="size-8 text-white/50" strokeWidth={2.5} />
            </div>
            <span className="text-xs font-black text-white/70">
              {t('profile.avatarPicker.none')}
            </span>
            {!currentValue && (
              <div
                className="absolute top-2 right-2 size-5 rounded-full flex items-center justify-center"
                style={{ backgroundColor: SELECTED }}
              >
                <Check className="size-3 text-black" strokeWidth={3} />
              </div>
            )}
          </button>}

          {visibleParts(parts).map((part) => {
            const owned = ownedPartIds.has(part.id);
            const selected = currentValue === part.id;
            const earned = Boolean(part.rewardOnly);
            return (
              <button
                key={part.id}
                type="button"
                disabled={isSaving}
                onClick={() => handleSelectPart(slot, part)}
                aria-pressed={selected}
                className="group relative flex flex-col items-center gap-2 rounded-2xl bg-surface-card py-3 transition-all active:translate-y-[1px]"
                style={{
                  border: `2px solid ${selected ? SELECTED : earned ? "rgba(255,215,0,0.55)" : "rgba(255,255,255,0.1)"}`,
                }}
              >
                {earned && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-gold px-2 py-0.5 text-xs font-black text-black">
                    {t("wlRewards.eyebrow")}
                  </span>
                )}
                <div className="relative flex size-20 sm:size-24 items-center justify-center">
                  {kitSlot && part.kit ? (
                    <FigureItemIcon garment={kitSlot} colors={kitColors(kitSlot, part.id, draft.jersey)} art={part.art} className="w-full" />
                  ) : (
                    <Image
                      src={partOnSkin(part, draft.skin)?.asset ?? part.asset}
                      alt={partLabel(part)}
                      width={96}
                      height={96}
                      unoptimized
                      className="max-h-full w-auto object-contain"
                    />
                  )}
                  {!owned && (
                    <div className="absolute inset-0 rounded-2xl bg-black/25 flex items-center justify-center">
                      <Lock className="size-4 text-white/70" />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <span className={`max-w-[96px] text-center text-xs font-black leading-tight ${earned ? "text-brand-gold" : "text-white/70 line-clamp-2"}`}>
                    {partLabel(part)}
                  </span>
                  {!owned && partPriceCoins(part) && (
                    <span className="text-xs font-black text-brand-yellow">
                      {partPriceCoins(part)}
                    </span>
                  )}
                </div>
                {selected && (
                  <div
                    className="absolute top-2 right-2 size-5 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: SELECTED }}
                  >
                    <Check className="size-3 text-black" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const Content = (
    <div className="space-y-4">
      {/* Live preview of the avatar — solid panel, lifted above the store-card
          modal bg so dark assets (black hair etc.) stay visible. */}
      <div className="flex justify-center rounded-2xl bg-surface-card pt-1 pb-2">
        {tab === "frame" && identityFrames ? (
          <div className="py-3" data-avatar-frame-preview={framePreview ?? identity?.frame.equipped?.item ?? "none"}>
            {cardPreview(draft, null, identityPreviewFrame)}
          </div>
        ) : tab === "title" || tab === "badges" ? (
          <div className="flex flex-col items-center gap-2 py-3" data-avatar-identity-preview>
            {cardPreview(draft, null, identityPreviewFrame)}
            {identity?.title.equipped && <PlayerTitle title={titleView(identity.title.equipped, flairCopy, flairLocale)} size="md" />}
          </div>
        ) : tab === "frame" ? (
          <div className="flex flex-col items-center gap-3 px-3 py-3 sm:flex-row sm:gap-6" data-avatar-frame-preview={shownFrame?.id ?? "none"}>
            {cardPreview({ ...draft, frame: shownFrame?.id })}
            {shownFrame && ownershipKnown && (
              <FramePreviewStatus
                frame={shownFrame}
                owned={ownedPartIds.has(shownFrame.id)}
                equipped={draft.frame === shownFrame.id}
                disabled={isSaving}
                onEquip={() => setDraft((d) => ({ ...d, frame: shownFrame.id }))}
              />
            )}
          </div>
        ) : tab === "toxic" ? (
          <ToxicPreview customization={draft} moment={momentTap} previewGoal={toxicPreviewGoal} onMomentDone={endMoment} />
        ) : isMatchdayTab(tab) ? (
          <MatchdayPreview kind={tab} customization={draft} replay={matchdayReplay} moment={momentTap} onMomentDone={endMoment} />
        ) : tab === "animation" ? (
          <div className="py-3" data-avatar-animation-preview={locker?.on ? locker.equipped : "off"}>
            {cardPreview(draft, locker?.on ? locker.equipped : null)}
          </div>
        ) : (
          <AvatarPreview customization={draft} width={showKit ? (isMobile ? 118 : 132) : (isMobile ? 140 : 160)} fullBody={showKit} />
        )}
      </div>

      {STAR_TABS.has(tab) && !localPreview && <StarPackHint enabled={open} />}
      {TabBar}
      {tab === 'hair' && <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm text-white/70">{t("store.hairColour")}</legend>
        {HAIR_COLORS.map(color => <button key={color} type="button" aria-pressed={(draft.hairColor ?? 'natural') === color}
          onClick={() => setDraft(d => ({ ...d, hairColor: color }))}
          className="rounded-full border border-line px-3 py-2 text-xs aria-pressed:border-fuchsia-400 aria-pressed:bg-fuchsia-950">
          {t(`store.${color}`)}
        </button>)}
      </fieldset>}

      <div className="pt-1 pb-20">
        {(EXTRA_SLOTS as readonly string[]).includes(tab) && renderSlotGrid(tab as AvatarSlot, getPartsBySlot(tab as AvatarSlot))}
        {tab === "skin" && SkinTab}
        {tab === "jersey" && renderSlotGrid("jersey", withPacks("jersey", JERSEY_PARTS))}
        {showKit && isKitSlot(tab) && renderSlotGrid(tab, getPartsBySlot(tab))}
        {tab === "frame" && (identityFrames
          ? <IdentityFramesTab ballId={ballId} customization={draft} previewing={framePreview} onPreview={setFramePreview}
              onEquipped={(item) => setDraft((d) => { const next = { ...d }; if (item) next.frame = item; else delete next.frame; return next; })} />
          : FramesTab)}
        {tab === "title" && <IdentityTitleTab />}
        {tab === "badges" && <IdentityBadgesTab />}
        {tab === "toxic" && <ToxicTabContent onPicked={(id) => { setMomentTap(null); setToxicPreviewGoal(id); }}
          onMoment={(moment, art) => setMomentTap((tap) => ({ moment, art, n: (tap?.n ?? 0) + 1 }))} />}
        {isMatchdayTab(tab) && <MatchdayTabContent kind={tab} customization={draft} onPicked={() => { setMomentTap(null); setMatchdayReplay((n) => n + 1); }}
          onMoment={(moment, art) => setMomentTap((tap) => ({ moment, art, n: (tap?.n ?? 0) + 1 }))} />}
        {tab === "animation" && <AnimationTab locker={locker} failed={lockerFailed} customization={draft} />}
        {tab === "hair" && renderSlotGrid("hair", withPacks("hair", HAIR_PARTS))}
        {tab === "glasses" && renderSlotGrid("glasses", GLASSES_PARTS)}
        {tab === "facialHair" && renderSlotGrid("facialHair", withPacks("facialHair", FACIAL_HAIR_PARTS))}
      </div>

      {/* In-picker buy confirmation for locked items — brand-styled like the
          mode-confirm modal: red square close, green confirm, red-outline cancel. */}
      {pendingPurchase && !alreadyTheirs && (
        <Dialog open onOpenChange={() => setPendingPurchase(null)}>
          <DialogContent className="sm:max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl bg-store-card [&>button:last-child]:hidden">
            <ModalCloseButton onClose={() => setPendingPurchase(null)} />
            <DialogHeader>
              <DialogTitle className="pr-12 text-lg font-black text-white">
                {t('profile.purchase.confirmTitle')}
              </DialogTitle>
              <DialogDescription className="text-white/70">
                {pendingPurchase.type === "skin"
                  ? t('profile.purchase.unlockSkin', { name: translatePartName(pendingPurchase.skin?.name ?? '', t) })
                  : t('profile.purchase.unlockPart', { name: translatePartName(pendingPurchase.part?.name ?? '', t) })}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-2">
              <AvatarPreview
                customization={
                  pendingPurchase.type === "skin"
                    ? { ...draft, skin: pendingPurchase.skin!.id }
                    : { ...draft, [pendingPurchase.part!.slot]: pendingPurchase.part!.id }
                }
                width={140}
                fullBody={showKit && pendingPurchase.type === "part" && (isKitSlot(pendingPurchase.part!.slot) || pendingPurchase.part!.slot === "jersey")}
              />
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-white/70">{t('profile.purchase.price')}</span>
                <span className="text-3xl" style={{ fontFamily: "'Poppins', sans-serif", color: SELECTED }}>
                  {pendingPurchase.type === "skin"
                    ? partPriceCoins(pendingPurchase.skin)
                    : partPriceCoins(pendingPurchase.part)}
                </span>
                <span className="text-xs text-white/70">{t('profile.purchase.coinsLabel')}</span>
              </div>
              {SEASON_3_ENABLED && short > 0 && coins !== null && !unsure ? (
                <CoinTopUp short={short} coins={coins} itemSlug={pendingItem?.productSlug} place="customise"
                  onLeave={() => { setPendingPurchase(null); onOpenChange(false); }} />
              ) : (
              <div className="flex w-full gap-3">
                <button
                  type="button"
                  onClick={() => setPendingPurchase(null)}
                  disabled={purchaseMutation.isPending}
                  className="h-12 flex-1 rounded-xl border-2 border-brand-red-soft/70 bg-transparent font-poppins text-sm font-semibold text-white transition-colors hover:bg-brand-red-soft/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  disabled={purchaseMutation.isPending || (!localPreview && !pendingPrice)}
                  onClick={() => {
                    const slug =
                      pendingPurchase.type === "skin"
                        ? pendingPurchase.skin?.productSlug
                        : pendingPurchase.part?.productSlug;
                    if (slug) purchaseMutation.mutate({ slug, price: pendingPrice ?? 0, owner: pendingPurchase.owner, item: pendingPurchase });
                  }}
                  className="h-12 flex-1 rounded-xl bg-brand-yellow font-poppins text-sm font-bold text-play-ink transition-colors hover:bg-brand-yellow-deep disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {purchaseMutation.isPending ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t('profile.purchase.processing')}
                    </span>
                  ) : (
                    t('profile.purchase.confirm')
                  )}
                </button>
              </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Save — commits the whole previewed look at once. Sticks to the bottom so
          it's reachable after trying several parts. Disabled until something changed. */}
      <div className="sticky bottom-0 -mx-5 mt-2 border-t border-line bg-store-card px-5 py-3 after:absolute after:inset-x-0 after:top-full after:h-5 after:bg-store-card sm:-mx-8 sm:px-8 md:after:h-8">
        <button
          type="button"
          onClick={handleSave}
          disabled={!isDirty || isSaving || identityBusy}
          className="h-12 w-full rounded-xl bg-brand-yellow font-poppins text-sm font-bold text-play-ink transition-colors hover:bg-brand-yellow-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? (
            <span className="inline-flex items-center justify-center gap-2">
              <Loader2 className="size-4 animate-spin" />
              {t('common.save')}
            </span>
          ) : (
            t('common.save')
          )}
        </button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="max-h-[92dvh] overflow-y-auto scroll-pb-24 rounded-t-3xl bg-store-card p-5 [&>button:last-child]:hidden"
        >
          <ModalCloseButton onClose={() => onOpenChange(false)} />
          <SheetHeader className="mb-3 text-left">
            <SheetTitle className="pr-14 text-lg font-bold text-white">{t('profile.avatarPicker.title')}</SheetTitle>
          </SheetHeader>
          {Content}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90dvh] overflow-y-auto scroll-pb-24 rounded-xl bg-store-card p-6 sm:p-8 [&>button:last-child]:hidden">
        <ModalCloseButton onClose={() => onOpenChange(false)} />
        <DialogHeader>
          <DialogTitle className="pr-14 font-poppins text-xl font-bold text-white sm:text-3xl">{t('profile.avatarPicker.title')}</DialogTitle>
          <DialogDescription className="font-poppins text-sm font-medium leading-snug text-white/70 sm:text-sm">
            {t('profile.avatarPicker.description')}
          </DialogDescription>
        </DialogHeader>
        {Content}
      </DialogContent>
    </Dialog>
  );
}
