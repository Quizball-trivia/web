"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { useLocale } from "@/contexts/LocaleContext";
import { useModalFocus } from "@/features/awards/ceremony/modal";
import { EMOTE_FACE, EMOTE_SETS, EMOTE_TEXT, isEmoteFace } from "@/features/emotes/emotes";
import { useRealMoneyShop } from "@/features/store/coins/CoinsSection";
import { useBuyer } from "@/features/store/coins/LinePreview";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { TOXIC, TOXIC_CELEBRATIONS, TOXIC_EMOTES, type ToxicItem } from "./catalog";
import { useToxicText } from "./ToxicContents";
import { ToxicStage } from "./ToxicStage";
import type { ToxicItemsState } from "./useToxicItems";

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
const BUTTON = "flex min-h-12 w-full items-center justify-center gap-2 rounded-[16px] px-4 py-2 text-center text-[15px] uppercase leading-tight transition-opacity disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

/** One item of the Toxic Cards, done by the buyer's own player: buy it, put it on, or take the whole pack instead. */
export function ToxicSheet({ item, state, onClose }: { item: ToxicItem; state: ToxicItemsState; onClose: () => void }) {
  const { t } = useLocale();
  const buyer = useBuyer();
  const text = useToxicText();
  const shop = useRealMoneyShop();
  const dialog = useRef<HTMLDivElement>(null);
  const [working, setWorking] = useState(false);
  useModalFocus(dialog);
  const { name, when } = text(item);
  const is = state.stateOf(item);
  const price = state.price.get(item.slug);
  const short = state.signedIn && state.coins !== null && price !== undefined && state.coins < price ? price - state.coins : 0;
  const pack = shop?.chests.find((chest) => chest.tier === "toxic_cards");
  const offer = pack && shop?.offerBySlug.get(pack.slug);
  const whole = shop && pack && offer && !offer.claimed ? { shop, pack, offer } : null;
  const run = async (what: () => Promise<boolean>, done: string) => {
    if (working) return;
    setWorking(true);
    const ok = await what();
    setWorking(false);
    if (ok) toast.success(done);
  };
  const owned = is !== "sale";
  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: "none" }} onClick={onClose}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4">
      <motion.div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={name} data-toxic-sheet={item.slug} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
        initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="relative flex max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[24px] border-[3px] border-b-0 text-white sm:rounded-[24px] sm:border-b-[3px] md:max-w-[640px]" style={{ borderColor: TOXIC.main, backgroundColor: TOXIC.floor }}>
        <ModalCloseButton onClose={onClose} />
        <div className="min-h-0 overflow-y-auto">
          <div className="h-[min(46dvh,340px)] w-full md:h-[400px]">
            <ToxicStage show={item.kind === "emotes" ? { kind: "emotes", id: item.id } : { kind: "art", id: item.id }} customization={buyer} />
          </div>
          <div className="space-y-4 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <div>
              <h2 className="text-[22px] uppercase leading-tight" style={heavy}>{name}</h2>
              <p className="mt-1 text-[14px] font-medium leading-snug text-white/75">{item.kind === "emotes" ? t("store.toxic.emotesSub") : when}</p>
            </div>
            {item.kind === "emotes" && (
              <ul className="flex flex-wrap gap-1.5" data-toxic-lines>
                {EMOTE_SETS[item.id].map((kind) => <li key={kind} className={isEmoteFace(kind) ? "text-[34px] leading-none" : "rounded-[12px] bg-white px-2.5 py-1.5 text-[12px] leading-tight text-black"} style={heavy}>{isEmoteFace(kind) ? <span role="img" aria-label={t(EMOTE_TEXT[kind])}>{EMOTE_FACE[kind]}</span> : t(EMOTE_TEXT[kind])}</li>)}
              </ul>
            )}
            {is === "equipped" || (owned && item.kind !== "goal") ? (
              <p className="flex min-h-12 items-center justify-center gap-2 rounded-[16px] bg-white/10 px-4 py-2 text-center text-[14px] uppercase leading-tight" style={{ ...heavy, color: TOXIC.main }} data-toxic-owned>
                <Check className="size-5 shrink-0" strokeWidth={3} aria-hidden />{t(is === "equipped" ? "cosmetics.equipped" : item.kind === "emotes" ? "store.toxic.ready" : "store.toxic.auto")}
              </p>
            ) : owned ? (
              <button type="button" disabled={working} onClick={() => void run(() => state.wear(item), t("store.equipped", { name }))} className={`${BUTTON} text-black`} style={{ ...heavy, backgroundColor: TOXIC.main }} data-toxic-wear>
                {working && <Loader2 className="size-4 animate-spin" aria-hidden />}{t("store.equip")}
              </button>
            ) : short > 0 ? (
              <Link href="/store#coins" onClick={onClose} className={`${BUTTON} border-2 border-brand-purple bg-black/30 text-white`} style={heavy} data-toxic-short>{t("store.moreCoins", { n: short.toLocaleString() })}<CoinIcon size={22} /></Link>
            ) : price !== undefined && (
              <button type="button" autoFocus disabled={working} onClick={() => void run(() => state.buy(item), t("store.purchaseCompleted"))} className={`${BUTTON} bg-brand-purple text-white`} style={heavy} data-toxic-buy>
                {working ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <><span className="tabular-nums">{price.toLocaleString()}</span><CoinIcon size={22} /></>}
              </button>
            )}
            {whole && (
              <button type="button" onClick={() => { onClose(); whole.shop.open({ kind: "chest", chest: whole.pack, offer: whole.offer }); }} data-toxic-whole
                className="flex w-full items-center gap-3 rounded-[16px] border-2 border-dashed px-4 py-2.5 text-start transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" style={{ borderColor: `${TOXIC.main}80` }}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] uppercase leading-tight" style={{ ...heavy, color: TOXIC.main }}>{t("store.toxic.wholePack")}</span>
                  <span className="mt-0.5 block text-[12px] font-medium leading-tight text-white/75">{t("store.toxic.tagline", { celebrations: TOXIC_CELEBRATIONS, emotes: TOXIC_EMOTES })}</span>
                </span>
                <span className="shrink-0 rounded-[10px] bg-brand-yellow px-3 py-2 text-[15px] tabular-nums leading-none text-black" style={heavy}><bdi dir="ltr">{whole.shop.buyLabel(whole.pack.slug, whole.pack.priceCents)}</bdi></span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
