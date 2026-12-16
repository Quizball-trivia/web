"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { Auction2Footballer } from "@/features/auction2/types";
import { checkoutSessionFromParams, fetchRealMoneyPurchase, type RealMoneyPurchase } from "@/features/store/coins/realMoney";
import { useAuctionFriendlyOptions } from "@/lib/queries/auctionFriendly.queries";
import { useAuthStore } from "@/stores/auth.store";
import { PackArt } from "./emblems";
import { PackOpening } from "./PackOpening";
import { packTitle } from "./packs";
import { fetchPackPreview, markOpenedInReturnTab, refundOutcome, unlockedPacks } from "./useAuctionPackCheckout";

const GIVE_UP_MS = 10 * 60_000;
const RETURN_FAILURE_KEY = { owned: "auctionPacks.refundedOwned", refunded: "auctionPacks.refundedDone", open: "auctionPacks.refundPending", failed: "auctionPacks.failed" } as const;
/** Read in callbacks and effects only (never while rendering). */
const wallClock = () => Date.now();

/** Back to the room: this tab was opened by the room, so closing it lands there; else the friends page. */
function BackToRoom() {
  const { t } = useLocale();
  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" onClick={() => window.close()} className="h-12 rounded-2xl bg-brand-yellow px-6 text-base font-black text-black">
        {t("auctionPacks.backToRoom")}
      </button>
      <Link href="/play/friend" className="text-xs font-semibold text-white/55 underline-offset-2 hover:underline">{t("auctionPacks.closeTab")}</Link>
    </div>
  );
}

/** Follows the payment, then opens what it bought right here (the room only says "unlocked" afterwards). */
export function AuctionPackReturn() {
  const { t, locale } = useLocale();
  const params = useSearchParams();
  const sessionId = checkoutSessionFromParams(params);
  const cancelled = params.get("purchase") === "cancelled";
  const buyerId = useAuthStore((s) => s.status === "authenticated" ? s.user?.id : null);
  const signedIn = Boolean(buyerId);
  const [startedAt] = useState(wallClock);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), 2 * 60_000);
    return () => window.clearTimeout(id);
  }, []);
  const catalog = useAuctionFriendlyOptions(true).data;
  const purchase = useQuery({
    queryKey: ["auction", "packs", "return", buyerId, sessionId],
    queryFn: () => fetchRealMoneyPurchase(sessionId!),
    enabled: Boolean(sessionId) && signedIn,
    retry: false,
    refetchInterval: (q) => {
      const data = q.state.data as RealMoneyPurchase | undefined;
      if (data && (data.status === "completed" || data.status === "refunded" || data.status === "failed" || data.voided)) return false;
      return wallClock() - startedAt > GIVE_UP_MS ? false : 1_500;
    },
  });
  const packs = unlockedPacks(purchase.data);
  const [cards, setCards] = useState<Auction2Footballer[] | null>(null);
  const [closed, setClosed] = useState(false);
  const unlocked = signedIn && packs.length > 0;
  const packsKey = packs.join(",");

  useEffect(() => {
    if (!unlocked || !sessionId) return;
    const slugs = packsKey.split(",");
    let live = true;
    void (slugs.length === 1
      ? fetchPackPreview(slugs[0])
      : Promise.all(slugs.slice(0, 5).map(async (slug) => (await fetchPackPreview(slug))[0])).then((firsts) => firsts.filter((card): card is Auction2Footballer => Boolean(card)))
    ).then((found) => {
      if (!live || useAuthStore.getState().user?.id !== buyerId) return;
      // Marked only as the opening shows here: a tab closed before that leaves the opening to the room.
      markOpenedInReturnTab(sessionId);
      setCards(found);
    });
    return () => {
      live = false;
    };
  }, [buyerId, unlocked, sessionId, packsKey]);

  const titleOf = (slug: string) => {
    const pack = catalog?.packs.find((entry) => entry.slug === slug);
    return pack ? packTitle(pack, locale) : slug;
  };
  const openingPacks = packs.map((slug) => {
    const pack = catalog?.packs.find((entry) => entry.slug === slug);
    return { slug, title: pack ? packTitle(pack, locale) : slug, faces: pack?.cover };
  });
  const opening = unlocked && cards !== null && !closed;
  const failed = Boolean(purchase.data?.voided) || purchase.data?.status === "refunded" || purchase.data?.status === "failed" || (purchase.data?.status === "completed" && !unlocked);
  // Not readable (signed out, gone) or no answer in time: stop the spinner, say what happens next.
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setGaveUp(true), Math.max(0, startedAt + GIVE_UP_MS - wallClock()));
    return () => window.clearTimeout(id);
  }, [startedAt]);
  const stuck = !failed && !unlocked && (purchase.isError || gaveUp || (Boolean(sessionId) && !signedIn));

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      {cancelled ? (
        <>
          <p className="max-w-sm text-lg font-black text-white">{t("auctionPacks.closedNothingCharged")}</p>
          <BackToRoom />
        </>
      ) : failed ? (
        <>
          <p className="max-w-sm text-lg font-black text-white">{t(RETURN_FAILURE_KEY[refundOutcome(purchase.data) ?? "failed"])}</p>
          <BackToRoom />
        </>
      ) : !sessionId || stuck ? (
        <>
          <p className="max-w-sm text-lg font-black text-white">{t("auctionPacks.notConfirmed")}</p>
          <BackToRoom />
        </>
      ) : unlocked && closed ? (
        <>
          <div className="flex -space-x-6">
            {packs.slice(0, 5).map((slug) => (
              <PackArt key={slug} slug={slug} className="h-24 w-[74px] rounded-xl shadow-xl ring-2 ring-surface-darkest" emblemClassName="h-[70%] w-[70%]" />
            ))}
          </div>
          <p className="text-xl font-black text-white">
            {packs.length === 1 ? t("auctionPacks.unlocked", { pack: titleOf(packs[0]) }) : t("auctionPacks.unlockedAll", { count: packs.length })}
          </p>
          <BackToRoom />
        </>
      ) : opening ? null : (
        <p role="status" className="flex items-center gap-3 text-base font-bold text-white/80">
          <Loader2 className="size-5 animate-spin text-brand-yellow" aria-hidden="true" />
          {slow ? t("auctionPacks.slow") : t("auctionPacks.waiting")}
        </p>
      )}
      <PackOpening
        packs={opening ? openingPacks : null}
        cards={cards ?? []}
        onClose={() => setClosed(true)}
      />
    </main>
  );
}
