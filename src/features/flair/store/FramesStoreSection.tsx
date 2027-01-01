"use client";

/**
 * Season 3 store: frames, style only (never a stamp — earned frames are never sold). Each card previews the frame on
 * the viewer's own card; owned → Equip (the profile loadout) → Equipped. Bought with coins and a kept request id.
 * Hidden while the server says items are off. The store search shows and hides each card (`SearchItem`).
 */

import { trackCoinItemOpened, trackItemPurchased } from "@/lib/analytics/game-events";
import { useLocalCosmetic } from "@/features/store/useLocalCosmetic";
import { useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { SEASON_3_ENABLED } from "@/lib/config";

import { useLocale } from "@/contexts/LocaleContext";
import { useGameStandings } from "@/features/online-kit/useGameStandings";
import { PlayerRank } from "../PlayerRank";
import { useOwnedBall } from "@/features/zone-match/api/zoneItems";
import { RankFrameCard } from "@/features/profile/components/RankFrameCard";
import { profileRanks } from "@/features/profile/season3/rankRows";
import { BuyButton, TickIcon } from "@/features/store/components/BuyButton";
import { TileName } from "@/features/store/components/TileName";
import { RarityDot } from "@/features/store/rarity";
import afford from "@/features/store/afford.module.css";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { SearchItem } from "@/features/store/search/StoreSearchProvider";
import { useTierLabel } from "@/hooks/useTierLabel";
import type { MessageKey } from "@/lib/i18n/messages";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import { useBuyProfileItem, useFrameCatalogue, useIdentityLoadout, useSetIdentityLoadout, type ProfileItemBuyFailure } from "../api";
import { fanOrder, useFan, whoseIs } from "@/lib/fanOrder";
import { STORE_FRAMES, type StoreFrameDef } from "../catalog";
import { storeFrameName, useFlairCopy } from "../copy";

const HEADER = { fontFamily: "'Poppins', sans-serif", fontWeight: 500, lineHeight: 1 } as const;
const BUY = { backgroundColor: "var(--color-raised)", color: "var(--color-white)" } as const;

const FAILURE_KEY = {
  insufficient_coins: "store.notEnoughCoins",
  already_owned: "cardAnimations.alreadyOwned",
  unavailable: "cardAnimations.unavailable",
  price_changed: "cardAnimations.priceChanged",
  sign_in: "cardAnimations.signIn",
  failed: "store.purchaseFailed",
} as const satisfies Record<ProfileItemBuyFailure, MessageKey>;

/** Cheapest first: Starter, then the stories by price band. */
const ORDER = (f: StoreFrameDef) => (f.group === "starter" ? 0 : f.rarity === "common" ? 1 : f.rarity === "rare" ? 2 : f.rarity === "epic" ? 3 : 4);

export function FramesStoreSection() {
  const ballId = useOwnedBall();
  const { t, locale } = useLocale();
  const { copy } = useFlairCopy();
  const tierLabel = useTierLabel();
  const user = useAuthStore((s) => s.user);
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const { data: ranked } = useRankedProfile();
  const standings = useGameStandings(signedIn);
  const catalogue = useFrameCatalogue();
  const { loadout } = useIdentityLoadout();
  const { buy, busy } = useBuyProfileItem();
  const { set, busy: saving } = useSetIdentityLoadout();
  const { data: wallet } = useStoreWallet({ enabled: signedIn });
  const [pending, setPending] = useState<{ def: StoreFrameDef; slug: string; price: number } | null>(null);

  const local = useLocalCosmetic("frame", loadout?.enabled === false);
  const owned = new Set(local ? STORE_FRAMES.map(f => f.id) : (loadout?.frame.owned ?? []).filter((f) => f.kind === "store").map((f) => f.item));
  const equipped = local?.selected ?? loadout?.frame.equipped?.item ?? null;
  const fan = useFan();
  const frames = fanOrder(STORE_FRAMES.filter((f) => owned.has(f.id) || catalogue.items[f.id]).sort((a, b) => ORDER(a) - ORDER(b)), fan, (f) => whoseIs(fan, f));
  if ((!local && loadout?.enabled === false) || frames.length === 0) return null;

  // The same card the profile shows: the best tier held in any game, else unranked.
  const best = profileRanks(SEASON_3_ENABLED ? null : ranked ?? null, null, null, standings).best;
  const card = { ballId, tier: best?.tier ?? "Academy", tierLabel: best ? tierLabel(best.tier) : t("profileScreen.unranked"), rpLabel: best ? `${best.rp} ${t("leaderboard.colRP")}` : undefined };
  const customization: AvatarCustomization = user?.avatar_customization ?? {};
  const coins = (n: number) => n.toLocaleString(locale);
  const preview = (def: StoreFrameDef, width: string) => (
    <div className="flex flex-col items-center gap-2">
      <RankFrameCard previewFrame
        portrait
        {...card}
        customization={customization}
        flairFrame={{ kind: "store", id: def.id }}
        className={width}
        sizes="160px"
      />
      <PlayerRank tier={card.tier} label={card.tierLabel} rp={card.rpLabel} />
    </div>
  );

  const equip = async (id: string) => {
    if (local) {
      if (local.choose(id)) toast.success(copy.ui.equipped);
      else toast.error(copy.ui.saveFailed);
      return;
    }
    const ownerId = useAuthStore.getState().user?.id;
    const result = await set({ frame: id });
    if (!result.ok) {
      toast.error(copy.ui.saveFailed);
      return;
    }
    const { user: current, setAuthenticated } = useAuthStore.getState();
    if (!current || current.id !== ownerId) return;
    setAuthenticated({ ...current, avatar_customization: { ...(current.avatar_customization ?? {}), frame: id } });
    toast.success(copy.ui.equipped);
  };

  const confirm = async () => {
    if (!pending || busy) return;
    const result = await buy(pending.slug, pending.price);
    if (!result.ok) {
      toast.error(t(FAILURE_KEY[result.reason]));
      if (result.reason !== "insufficient_coins") setPending(null);
      return;
    }
    trackItemPurchased(pending.slug, pending.slug, result.spent ?? pending.price);
    toast.success(t("store.purchaseCompleted"));
    setPending(null);
  };
  const affordable = !pending || wallet == null || wallet.coins >= pending.price;
  const text = (def: StoreFrameDef) => {
    const idea = (copy.kitFrames as Record<string, { idea: string } | undefined>)[def.id]?.idea ?? (copy.frameIdeas as Record<string, string | undefined>)[def.id];
    return { name: storeFrameName(def.id, copy), idea: idea ?? def.idea, ideaLang: idea ? locale : "en" };
  };

  return (
    <section id="frames" data-store-frames>
      <div className="mb-6">
        <h3 className="text-3xl text-white sm:text-3xl" style={HEADER}>{copy.ui.framesStoreTitle}</h3>
        <p className="mt-1.5 text-sm text-white/70 sm:text-base" style={HEADER}>{copy.ui.framesStoreSub}</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {frames.map((def) => {
          const has = owned.has(def.id);
          const inUse = equipped === def.id;
          const product = catalogue.items[def.id];
          const words = text(def);
          return (
            <SearchItem key={def.id} section="frames" itemKey={def.id}>
            <div className={`relative flex flex-col items-center rounded-xl bg-store-card px-3 pb-3 pt-4 [contain-intrinsic-size:auto_330px] [content-visibility:auto]${!has && product ? ` ${afford.card}` : ""}`}
              style={!has && product ? ({ ["--price" as string]: product.price } as CSSProperties) : undefined} data-store-frame={def.id}>
              <RarityDot rarity={def.rarity} label={t(`cosmetics.rarity.${def.rarity}` as MessageKey)} />
              <div className={afford.art}>
                <RankFrameCard previewFrame
                  portrait
                  {...card}
                  customization={customization}
                  flairFrame={{ kind: "store", id: def.id }}
                  className="w-[112px] sm:w-[128px]"
                  sizes="128px"
                />
              </div>
              <TileName name={words.name} country={def.country} className="mt-3 text-sm" />
              <p className="mt-1.5 min-h-[3.6em] text-center font-poppins text-xs leading-[1.2] text-white/70" lang={words.ideaLang}>{words.idea}</p>
              <div className={`mt-auto w-full pt-3 ${afford.price}`}>
                {inUse ? (
                  <div className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-green/15 text-xs font-bold text-brand-green-light">
                    <TickIcon />{copy.ui.equipped}
                  </div>
                ) : has ? (
                  <button type="button" disabled={saving} onClick={() => void equip(def.id)} data-store-frame-equip={def.id}
                    className="h-10 w-full rounded-xl border-2 border-brand-green text-xs font-bold text-white transition-colors hover:bg-brand-green/15 disabled:opacity-50">
                    {copy.ui.equip}
                  </button>
                ) : product ? (
                  <BuyButton price={product.price} coins={wallet?.coins} disabled={busy || !signedIn} onClick={() => {
                      trackCoinItemOpened(product.slug, product.price, wallet?.coins);
                      setPending({ def, slug: product.slug, price: product.price });
                    }}
                    style={{ ...HEADER, ...BUY }} data-store-frame-buy={def.id} label={words.name} />
                ) : null}
              </div>
            </div>
            </SearchItem>
          );
        })}
      </div>
      <PurchaseConfirmModal
        open={!!pending && !owned.has(pending.def.id)}
        onClose={() => {
          if (!busy) setPending(null);
        }}
        onConfirm={() => void confirm()}
        isPending={busy}
        name={pending ? text(pending.def).name : ""}
        price={pending ? coins(pending.price) : ""}
        priceInCoins
        preview={pending ? preview(pending.def, "w-[150px]") : undefined}
        affordable={affordable}
        shortfall={pending && wallet ? { coins: wallet.coins, price: pending.price, slug: pending.slug } : undefined}
      />
    </section>
  );
}
