"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { X } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { BUY_ERROR, LOCKER_ERROR, useQuizMatchItems } from "./quizMatchItems";
import { H, PURPLE } from "./CosmeticControls";
import { CosmeticsSections } from "./CosmeticsShop";
import { bag } from "./prototypeWallet";
import { locker } from "./locker";


interface GameShop {
  slug: string;
  name: string;
}

const SHOPS: GameShop[] = [{ slug: "match", name: "Kick Off" }];
export type ShopSection = "balls" | "celebrations" | "tifos";

/** One game's shop: its art on top, what you own, then everything it sells. `focus`: open scrolled to that section. */

function ShopSheet({ shop, onClose, focus }: { shop: GameShop; onClose: () => void; focus?: ShopSection }) {
  const items = useQuizMatchItems();
  const { coins } = items;
  const [busy, setBusy] = useState(false);
  const scrollArea = useRef<HTMLDivElement>(null);
  const [canvasHost, setCanvasHost] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  useEffect(() => {
    if (!focus) return;
    const id = window.setTimeout(() => scrollArea.current?.querySelector(`[data-shop-section="${focus}"]`)?.scrollIntoView({ block: "start" }), 60);
    return () => window.clearTimeout(id);
  }, [focus]);

  return createPortal(
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[45] bg-black/70 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <motion.div role="dialog" aria-label={`${shop.name} shop`} data-game-shop-sheet={shop.slug}
        initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 28 }}
        className="fixed inset-x-0 bottom-0 top-[6vh] z-[46] mx-auto flex max-w-5xl flex-col overflow-hidden rounded-t-[24px] border-[3px] border-b-0 sm:inset-x-4 sm:bottom-[4vh] sm:rounded-[24px] sm:border-b-[3px]"
        style={{ backgroundColor: "#081013", borderColor: PURPLE }}>
        <div className="relative shrink-0">
          <ArtPanel slug={shop.slug} className="h-28 w-full sm:h-36" artClassName="h-[80%] w-auto" sizes="600px" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-page via-surface-page/30 to-transparent" aria-hidden />
          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3 sm:inset-x-6">
            <div>
              <div className="text-[10px] uppercase tracking-[0.12em] text-white/60 sm:text-[12px]" style={H}>Game shop</div>
              <div className="text-[24px] uppercase leading-none text-white sm:text-[32px]" style={H}>{shop.name}</div>
            </div>
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-yellow px-3 text-[13px] tabular-nums text-black" style={H} title={items.server ? "Your coins" : "Test coins (prototype)"} data-shop-coins>
              <CoinIcon size={16} />{coins === null ? "…" : coins.toLocaleString()}
            </span>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70">
            <X className="size-4" />
          </button>
        </div>
        <div ref={setCanvasHost} className="relative min-h-0 flex-1">
        <div ref={scrollArea} className="absolute inset-0 overflow-y-auto px-3 pb-10 pt-4 sm:px-6">
          <ShopItems shop={shop} canvasHost={canvasHost} onBusy={setBusy} />
        </div>
        </div>
      </motion.div>
    </>,
    document.body,
  );
}

function ShopItems({ shop, canvasHost, onBusy }: { shop: GameShop; canvasHost: HTMLElement | null; onBusy?: (busy: boolean) => void }) {
  const items = useQuizMatchItems();
  const [cosmeticBusy, setCosmeticBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = cosmeticBusy || items.busy;
  useEffect(() => onBusy?.(busy), [busy, onBusy]);

  return (
    <>
      <div className="space-y-8">
      {error && (
        <div role="alert" className="rounded-[14px] bg-brand-red/90 px-4 py-2.5 text-center text-[12px] uppercase text-white" style={H} data-shop-error>{error}</div>
      )}
      {items.failed && (
        <div role="alert" className="rounded-[14px] bg-brand-red/90 px-4 py-2.5 text-center text-[12px] uppercase text-white" style={H} data-shop-locker-error>{LOCKER_ERROR}</div>
      )}
      {items.server && !items.signedIn && (
        <div className="rounded-[14px] border border-white/15 bg-white/[0.06] px-4 py-2.5 text-center text-[12px] uppercase text-white/80" style={H} data-shop-sign-in>{BUY_ERROR.sign_in}</div>
      )}
      {shop.slug === "match" && <CosmeticsSections canvasHost={canvasHost} onBusy={setCosmeticBusy} onError={setError} />}
      {!items.server && (
        <p className="text-center text-[10px] uppercase tracking-[0.04em] text-white/35" style={H}>Prototype · test coins in this browser · <button type="button" className="underline" onClick={() => bag.grant(10000)}>+10,000</button> · <button type="button" className="underline" onClick={() => { bag.reset(); locker.reset(); }}>reset</button></p>
      )}
      </div>
    </>
  );
}

export function QuizMatchShopSheet({ onClose, focus }: { onClose: () => void; focus?: ShopSection }) {
  return <ShopSheet shop={SHOPS[0]} onClose={onClose} focus={focus} />;
}
