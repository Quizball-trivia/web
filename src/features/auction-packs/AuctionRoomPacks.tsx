"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import type { AuctionFriendlyPack, AuctionPackBundle } from "@/lib/queries/auctionFriendly.queries";
import type { Auction2Footballer } from "@/features/auction2/types";
import { getSocket } from "@/lib/realtime/socket-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { AuctionPacksPanel } from "./AuctionPacksPanel";
import { PackSheet, type SheetTarget } from "./PackSheet";
import { PackOpening, type OpeningPack } from "./PackOpening";
import { usePackAskStore } from "./packAsk.store";
import { bundleWorthIt, packDraftPossible, packInPlay, packTitle } from "./packs";
import { MY_AUCTION_PACKS_KEY, fetchPackPreview, openedInReturnTab, useAuctionPackCheckout, useMyAuctionPacks, type CheckoutFailure } from "./useAuctionPackCheckout";

const FAILURE_KEY: Record<Exclude<CheckoutFailure, "signIn" | "popupBlocked">, MessageKey> = {
  owned: "auctionPacks.owned",
  busy: "auctionPacks.checkoutOpen",
  refunded: "auctionPacks.refundedOwned",
  refundedDone: "auctionPacks.refundedDone",
  failed: "auctionPacks.failed",
  changed: "auctionPacks.offerChanged",
  timeout: "auctionPacks.notConfirmed",
  refundPending: "auctionPacks.refundPending",
};

const ASK_ACK_MS = 6_000;

/** The cards an opening shows: a single's headline five, or the best card of each of a bundle's first five packs. */
async function openingCards(packs: readonly string[]): Promise<Auction2Footballer[]> {
  if (packs.length === 1) return fetchPackPreview(packs[0]);
  const firsts = await Promise.all(packs.slice(0, 5).map(async (slug) => (await fetchPackPreview(slug))[0]));
  return firsts.filter((card): card is Auction2Footballer => Boolean(card));
}

type RoomPacksProps = {
  lobbyId: string | null;
  hostUserId?: string | null;
  packs: readonly AuctionFriendlyPack[];
  bundle: AuctionPackBundle | null;
  /** The host's pick as stored on the room; null when none. */
  chosen: string | null;
  /** The paid packs the host holds (from the room's state). */
  unlocked: readonly string[] | undefined;
  memberCount: number;
  isHost: boolean;
  /** The host may change the pick now (not while everyone is ready). */
  canPick?: boolean;
  /** The server lets the table block packs in turns when the host chose none. */
  draft?: boolean;
  onSelect: (slug: string | null) => void;
};

/** What the room plays, and whether that is settled by blocking. */
function inPlay({ packs, chosen, memberCount, draft }: RoomPacksProps, unlocked: ReadonlySet<string>): { playing: string | null; draft?: "on" | "off" } {
  const possible = draft === true && packDraftPossible(packs, unlocked, memberCount);
  if (possible && !chosen) return { playing: null, draft: "on" };
  return { playing: packInPlay(packs, chosen, unlocked, memberCount)?.slug ?? null, ...(possible ? { draft: "off" } : {}) };
}

/**
 * The Auction room's packs: what plays, what the host may pick, and buying the rest (a single or the bundle), then the
 * pack opening. The host's packs count for the whole room; a member who is not the host asks the host for one.
 * With nothing for sale (paid packs off) it is the plain pick, with no checkout behind it.
 */
export function AuctionRoomPacks(props: RoomPacksProps) {
  const { packs, chosen, memberCount, isHost, canPick, onSelect } = props;
  const buyerId = useAuthStore((s) => s.user?.id);
  if (packs.some((pack) => pack.paid)) return <PaidRoomPacks key={JSON.stringify([props.lobbyId, buyerId])} {...props} />;
  const none = new Set<string>();
  return (
    <AuctionPacksPanel packs={packs} bundle={null} {...inPlay(props, none)} unlocked={none}
      chosen={chosen} canPick={canPick} isHost={isHost} memberCount={memberCount} asked={null} onSelect={onSelect} onOpenPack={() => undefined} onOpenBundle={() => undefined} onAsk={() => undefined} />
  );
}

function PaidRoomPacks(props: RoomPacksProps) {
  const { lobbyId, hostUserId = null, packs, bundle, chosen, unlocked: unlockedList, memberCount, isHost, canPick, onSelect } = props;
  const { t, locale } = useLocale();
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const unlockedKey = (unlockedList ?? []).join(",");
  const unlocked = useMemo(() => new Set(unlockedKey ? unlockedKey.split(",") : []), [unlockedKey]);
  const [target, setTarget] = useState<SheetTarget | null>(null);
  if (!isHost && target) setTarget(null);
  const [opening, setOpening] = useState<{ packs: OpeningPack[]; cards: Auction2Footballer[] } | null>(null);
  // An ask belongs to the host it went to, holding the packs it held: a hand-over or a purchase clears it.
  const askScope = `${hostUserId ?? ""}|${unlockedKey}`;
  const [askedFor, setAskedFor] = useState<{ slug: string; scope: string } | null>(null);
  const asked = askedFor && askedFor.scope === askScope ? askedFor.slug : null;
  const titleOf = useCallback((slug: string) => {
    const pack = packs.find((entry) => entry.slug === slug);
    return pack ? packTitle(pack, locale) : slug;
  }, [packs, locale]);

  const onUnlocked = useCallback((bought: string[], sessionId: string) => {
    setTarget(null);
    usePackAskStore.getState().clear();
    const sayUnlocked = () => toast.success(bought.length === 1 ? t("auctionPacks.unlocked", { pack: titleOf(bought[0]) }) : t("auctionPacks.unlockedAll", { count: bought.length }));
    if (openedInReturnTab(sessionId)) {
      sayUnlocked();
      return;
    }
    const buyer = useAuthStore.getState().user?.id;
    void openingCards(bought).then((cards) => {
      if (useAuthStore.getState().user?.id !== buyer) return;
      // Asked again once the cards are in: the payment tab may have shown the opening meanwhile.
      if (openedInReturnTab(sessionId)) {
        sayUnlocked();
        return;
      }
      setOpening({ packs: bought.map((slug) => ({ slug, title: titleOf(slug), faces: packs.find((pack) => pack.slug === slug)?.cover })), cards });
    });
  }, [titleOf, t, packs]);
  const onFailure = useCallback((failure: Exclude<CheckoutFailure, "popupBlocked">) => {
    if (failure === "signIn") {
      toast.message(t("auctionPacks.signInToBuy"));
      openAuthPrompt();
      return;
    }
    toast.error(t(FAILURE_KEY[failure]));
    setTarget(null);
    usePackAskStore.getState().clear();
  }, [openAuthPrompt, t]);
  const handlers = useMemo(() => ({ onUnlocked, onFailure }), [onUnlocked, onFailure]);
  const checkout = useAuctionPackCheckout(handlers);

  const queryClient = useQueryClient();
  // Bought, refunded or given back elsewhere: the server also re-sends the room's state.
  useEffect(() => {
    const socket = getSocket();
    const onChanged = () => void queryClient.invalidateQueries({ queryKey: MY_AUCTION_PACKS_KEY });
    socket.on("auction:packs_changed", onChanged);
    return () => {
      socket.off("auction:packs_changed", onChanged);
    };
  }, [queryClient]);

  // A member's ask the host chose to look at (heard by the room screen, useAuctionPackAsks): its sheet opens here.
  const requested = usePackAskStore((state) => state.requested);
  const clearRequested = usePackAskStore((state) => state.clear);
  const requestedHere = requested && requested.lobbyId === lobbyId && !unlocked.has(requested.slug) ? requested.slug : null;
  const shownTarget: SheetTarget | null = target ?? (isHost && requestedHere ? { kind: "pack", slug: requestedHere } : null);

  useMyAuctionPacks(isHost && shownTarget !== null && !checkout.paying);
  const ask = (slug: string) => {
    if (!lobbyId) return;
    void getSocket().timeout(ASK_ACK_MS).emitWithAck("lobby:auction_pack_ask", { lobbyId, pack: slug }).then(
      (reply) => {
        if (reply?.result === "sent") {
          setAskedFor({ slug, scope: askScope });
          toast.message(t("auctionPacks.askSent"));
        } else if (reply?.result === "wait") toast.message(t("auctionPacks.askWait"));
        else toast.error(t("auctionPacks.askFailed"));
      },
      () => toast.error(t("auctionPacks.askFailed")),
    );
  };
  const singleBought = opening && opening.packs.length === 1 ? opening.packs[0].slug : null;

  return (
    <>
      <AuctionPacksPanel
        packs={packs}
        bundle={bundle}
        {...inPlay(props, unlocked)}
        chosen={chosen}
        canPick={canPick}
        unlocked={unlocked}
        isHost={isHost}
        memberCount={memberCount}
        asked={asked}
        onSelect={onSelect}
        onOpenPack={(slug) => setTarget({ kind: "pack", slug })}
        onOpenBundle={() => setTarget({ kind: "bundle" })}
        onAsk={ask}
      />
      {isHost && <PackSheet
        target={checkout.paying ? null : shownTarget}
        packs={packs}
        bundle={isHost ? bundleWorthIt(packs, bundle, unlocked) : null}
        unlocked={unlocked}
        busy={checkout.starting}
        onBuy={(productSlug) => {
          const singles = packs.filter((pack) => pack.productSlug === productSlug);
          const shown = bundle?.productSlug === productSlug
            ? { packs: bundle.packs, priceCents: bundle.priceCents }
            : { packs: singles.map((pack) => pack.slug), priceCents: singles[0]?.priceCents };
          // The ask is answered once Buy is pressed: the sheet is not opened again for it (e.g. after the picker).
          clearRequested();
          void checkout.buy(productSlug, shown);
        }}
        onClose={() => {
          setTarget(null);
          clearRequested();
        }}
      />}
      {checkout.paying && typeof document !== "undefined" && createPortal(
        <div role="status" data-pack-paying="" className="fixed inset-x-4 bottom-24 z-[85] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-surface-map-panel px-4 py-3 shadow-lg md:bottom-8">
          <Loader2 className="size-5 shrink-0 animate-spin text-brand-yellow" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <b className="block text-sm font-black text-white">{t(checkout.checkoutUrl ? "auctionPacks.popupBlocked" : "auctionPacks.paying")}</b>
            {!checkout.checkoutUrl && <span className="block text-xs text-white/70">{t("auctionPacks.payingSub")}</span>}
          </span>
          {checkout.checkoutUrl && (
            <a href={checkout.checkoutUrl} target="_blank" rel="noopener noreferrer"
              className="shrink-0 rounded-xl bg-brand-yellow px-3 py-1.5 text-xs font-black text-black">
              {t("auctionPacks.openPayment")}
            </a>
          )}
          <button type="button" onClick={checkout.cancel} className="shrink-0 rounded-full bg-line/50 px-3 py-1.5 text-xs font-bold text-white">
            {t("auctionPacks.cancelWait")}
          </button>
        </div>,
        document.body,
      )}
      <PackOpening
        packs={opening?.packs ?? null}
        cards={opening?.cards ?? []}
        onPlay={isHost && canPick !== false && singleBought && packs.some((pack) => pack.slug === singleBought && pack.maxPlayers >= memberCount) ? () => {
          onSelect(singleBought);
          setOpening(null);
        } : undefined}
        onClose={() => setOpening(null)}
      />
    </>
  );
}
