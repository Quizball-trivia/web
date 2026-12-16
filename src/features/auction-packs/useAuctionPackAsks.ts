"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import type { AuctionFriendlyPack } from "@/lib/queries/auctionFriendly.queries";
import { getSocket } from "@/lib/realtime/socket-client";
import { packTitle } from "./packs";
import { usePackAskStore } from "./packAsk.store";

/**
 * The host hears every member's ask for a pack, wherever the room screen is (the packs row may be hidden behind the
 * game picker): "See pack" brings the packs back and opens that pack's sheet.
 */
export function useAuctionPackAsks(lobbyId: string | null, listening: boolean, packs: readonly AuctionFriendlyPack[], showPacks: () => void) {
  const { t, locale } = useLocale();
  const latest = useRef({ packs, showPacks, locale, t });
  useEffect(() => {
    latest.current = { packs, showPacks, locale, t };
  }, [packs, showPacks, locale, t]);

  useEffect(() => {
    if (!lobbyId || !listening) return;
    let active = true;
    const socket = getSocket();
    const onAsked = (data: { lobbyId: string; pack: string; userId: string; username: string }) => {
      if (data.lobbyId !== lobbyId) return;
      const { packs, locale, t } = latest.current;
      const pack = packs.find((entry) => entry.slug === data.pack);
      toast.message(t("auctionPacks.askedBanner", { name: data.username, pack: pack ? packTitle(pack, locale) : data.pack }), {
        duration: 10_000,
        action: {
          label: t("auctionPacks.seePack"),
          onClick: () => {
            if (!active) return;
            latest.current.showPacks();
            usePackAskStore.getState().request(lobbyId, data.pack);
          },
        },
      });
    };
    socket.on("lobby:auction_pack_asked", onAsked);
    return () => {
      active = false;
      socket.off("lobby:auction_pack_asked", onAsked);
      // Another room, or no longer hosting: an ask looked at here is not opened there.
      usePackAskStore.getState().clear();
    };
  }, [lobbyId, listening]);
}
