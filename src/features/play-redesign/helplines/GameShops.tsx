"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Lock, X } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { ArtPanel } from "@/features/play-redesign/v2/ArtPanel";
import { cn } from "@/lib/utils";
import { HELPLINES, HELPLINE_BY_ID } from "./helplineDefs";
import { PackOpening } from "./HelplineStore";
import { PACKS, bag, type HelplinePack } from "./helplineBag";
import { BUY_ERROR, LOCKER_ERROR, useQuizMatchItems } from "./quizMatchItems";
import { BagBar, CARD_BG, GRID, H, PURPLE, PackCard, SectionHeader, SingleCard, type Buy } from "./StoreHelplineOptions";
import { CosmeticsSections } from "./CosmeticsShop";
import { BALL_ITEMS, CELEBRATION_ITEMS, TIFO_ITEMS, locker } from "./locker";

/* The store's per-game shops. Each game can sell its own extras; Quiz Match (helplines, cosmetics) is the first. Other
   games are placeholders. Season 3: real coins and the account's items (quizMatchItems); the browser prototype
   otherwise (dev pages). */

interface GameShop {
  slug: string;
  name: string;
  blurb: string;
  live: boolean;
}

const SHOPS: GameShop[] = [
  { slug: "match", name: "Quiz Match", blurb: `${HELPLINES.length} helplines · ${CELEBRATION_ITEMS.length} celebrations · ${TIFO_ITEMS.length} tifos · ${BALL_ITEMS.length} balls`, live: true },
  { slug: "auction", name: "Auction", blurb: "Coming soon", live: false },
  { slug: "football-draft", name: "Football Draft", blurb: "Coming soon", live: false },
  { slug: "mini-football-grid", name: "Tic Tac Toe", blurb: "Coming soon", live: false },
];

function ShopTile({ shop, owned, onOpen }: { shop: GameShop; owned: number; onOpen: () => void }) {
  return (
    <motion.div whileHover={shop.live ? { scale: 1.02, y: -2 } : undefined} whileTap={shop.live ? { scale: 0.98 } : undefined} className="h-full">
      <button type="button" onClick={shop.live ? onOpen : undefined} disabled={!shop.live} data-game-shop={shop.slug}
        className={cn("flex h-full w-full flex-col overflow-hidden rounded-[16px] border-[3px] text-left sm:rounded-[20px]", !shop.live && "cursor-not-allowed")}
        style={{ backgroundColor: CARD_BG, borderColor: shop.live ? PURPLE : "rgba(255,255,255,0.12)" }}>
        <div className="relative">
          <ArtPanel slug={shop.slug} className={cn("aspect-[16/10] w-full", !shop.live && "opacity-40 grayscale")} artClassName="size-[64%]" sizes="320px" />
          {!shop.live && <Lock className="absolute left-1/2 top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 text-white/80" />}
          {shop.live && owned > 0 && (
            <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[9px] uppercase text-white backdrop-blur sm:text-[11px]" style={H}>You have {owned}</span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2.5 px-2.5 pb-3 pt-2.5 sm:px-4 sm:pb-4">
          <div className="text-center">
            <div className="text-[12px] uppercase text-white sm:text-[16px]" style={H}>{shop.name}</div>
            <div className="mt-1 text-[8px] uppercase tracking-[0.04em] text-white/50 sm:text-[10px]" style={H}>{shop.blurb}</div>
          </div>
          <span className={cn("mt-auto flex h-9 items-center justify-center rounded-[16px] text-[12px] uppercase sm:h-[44px] sm:rounded-[20px] sm:text-[16px]", shop.live ? "text-white" : "bg-white/[0.06] text-white/35")}
            style={{ ...H, backgroundColor: shop.live ? PURPLE : undefined }}>
            {shop.live ? "Open shop" : "Soon"}
          </span>
        </div>
      </button>
    </motion.div>
  );
}

export type ShopSection = "balls" | "celebrations" | "tifos";

/** One game's shop: its art on top, what you own, then everything it sells. `focus`: open scrolled to that section. */

function ShopSheet({ shop, onClose, focus, consumables = false }: { shop: GameShop; onClose: () => void; focus?: ShopSection; consumables?: boolean }) {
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
          <ShopItems shop={shop} canvasHost={canvasHost} onBusy={setBusy} consumables={consumables} />
        </div>
        </div>
      </motion.div>
    </>,
    document.body,
  );
}

/**
 * Everything a game's shop sells, with its buy flow: in the shop sheet, and inline in the store while a search is on
 * (`match`: only the matching items, by `quizMatchKey`; groups with none are left out). `onBusy`: a confirm or a pack
 * opening is up (Escape is theirs, not the sheet's).
 */
function ShopItems({ shop, canvasHost, onBusy, match, rank, consumables = false }: { shop: GameShop; canvasHost: HTMLElement | null; onBusy?: (busy: boolean) => void; match?: (key: string) => boolean; rank?: (key: string) => number; consumables?: boolean }) {
  const items = useQuizMatchItems();
  const { coins, owned } = items;
  const [buy, setBuy] = useState<Buy | null>(null);
  const [opening, setOpening] = useState<HelplinePack | null>(null);
  const [cosmeticBusy, setCosmeticBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const price = buy ? (buy.kind === "single" ? items.helplinePrice(buy.id) : items.packPrice(buy.pack)) ?? 0 : 0;
  // A purchase in flight counts too: Escape mustn't close the sheet before its pack opens or its error shows.
  const busy = !!buy || !!opening || cosmeticBusy || items.busy;
  useEffect(() => onBusy?.(busy), [busy, onBusy]);

  const helplines = HELPLINES.filter((h) => items.helplinePrice(h.id) !== null && (!match || match(`helpline:${h.id}`)));
  const packs = PACKS.filter((p) => items.packPrice(p) !== null && (!match || match(`pack:${p.id}`)));
  if (rank) {
    helplines.sort((a, b) => rank(`helpline:${b.id}`) - rank(`helpline:${a.id}`));
    packs.sort((a, b) => rank(`pack:${b.id}`) - rank(`pack:${a.id}`));
  }

  const confirm = async () => {
    if (!buy || items.busy) return;
    const pending = buy;
    setBuy(null);
    setError(null);
    const result = pending.kind === "single" ? await items.buyHelpline(pending.id, price) : await items.buyPack(pending.pack, price);
    // The pack opens once the server has granted it.
    if (result.ok && pending.kind === "pack") setOpening(pending.pack);
    if (!result.ok) setError(BUY_ERROR[result.reason]);
  };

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
      {items.ready && !match && <BagBar owned={owned} />}
      {helplines.length > 0 && (
        <section>
          <SectionHeader title="Helplines" subtitle="Take up to 3 into a match · used up only when you play one" />
          <div className={GRID}>
            {helplines.map((h) => <SingleCard key={h.id} h={h} have={items.ready ? owned[h.id] : null} onBuy={setBuy} price={items.helplinePrice(h.id)!} />)}
          </div>
        </section>
      )}
      {packs.length > 0 && (
        <section>
          <SectionHeader title="Packs" subtitle="Fixed contents · you see exactly what's inside" />
          <div className={GRID}>
            {packs.map((p) => <PackCard key={p.id} pack={p} onBuy={setBuy} price={items.packPrice(p)!} ribbon={p.id === "matchday" ? "Best value" : undefined} />)}
          </div>
        </section>
      )}
      {shop.slug === "match" && !consumables && <CosmeticsSections canvasHost={canvasHost} onBusy={setCosmeticBusy} onError={setError} match={match} />}
      {!items.server && !match && (
        <p className="text-center text-[10px] uppercase tracking-[0.04em] text-white/35" style={H}>Prototype · test coins in this browser · <button type="button" className="underline" onClick={() => bag.grant(10000)}>+10,000</button> · <button type="button" className="underline" onClick={() => { bag.reset(); locker.reset(); }}>reset</button></p>
      )}
      </div>
      {/* On the page, above the sheet and the shell's bottom bar (it opens only on a tap: client-side). */}
      {buy && createPortal(
        <PurchaseConfirmModal open onClose={() => setBuy(null)} onConfirm={confirm}
          name={buy.kind === "single" ? HELPLINE_BY_ID[buy.id].name : buy.pack.name}
          price={price.toLocaleString()} priceInCoins affordable={coins === null || coins >= price} />,
        document.body,
      )}
      <AnimatePresence>{opening && <PackOpening key={opening.id} pack={opening} onClose={() => setOpening(null)} />}</AnimatePresence>
    </>
  );
}

/** The Quiz Match shop on its own, e.g. from the pick screen's "Get" on a helpline you don't have. */
export function QuizMatchShopSheet({ onClose, focus }: { onClose: () => void; focus?: ShopSection }) {
  return <ShopSheet shop={SHOPS[0]} onClose={onClose} focus={focus} />;
}

/**
 * Season 3 store section: games sell consumables only (SHARED-LOCKER decision), so this is a pointer — each game's
 * helplines are picked inside the game before a match; a tile opens that game's helpline shop. Style items have their
 * own slot sections. `match` (the store's search): the matching helplines and packs inline.
 */
export function StoreGameShopsSection({ id, match, rank, title = "Game items", pointer }: { id?: string; match?: (key: string) => boolean; rank?: (key: string) => number; title?: string; pointer?: string } = {}) {
  const items = useQuizMatchItems();
  const { owned } = items;
  const [open, setOpen] = useState<GameShop | null>(null);
  const total = Object.values(owned).reduce((a, b) => a + b, 0);
  if (match) {
    const shown =
      HELPLINES.some((h) => items.helplinePrice(h.id) !== null && match(`helpline:${h.id}`)) ||
      PACKS.some((p) => items.packPrice(p) !== null && match(`pack:${p.id}`));
    if (!shown) return null;
    return (
      <section id={id} data-store-game-shops="results">
        <SectionHeader title={title} subtitle={SHOPS[0].name} />
        <ShopItems shop={SHOPS[0]} canvasHost={null} match={match} rank={rank} consumables />
      </section>
    );
  }
  return (
    <section id={id} data-store-game-shops="pointer">
      <SectionHeader title={title} subtitle={pointer ?? "Helplines are picked inside each game, before a match"} />
      <div className={GRID}>
        {SHOPS.map((shop) => <ShopTile key={shop.slug} shop={shop} owned={shop.slug === "match" ? total : 0} onOpen={() => setOpen(shop)} />)}
      </div>
      <AnimatePresence>{open && <ShopSheet key={open.slug} shop={open} onClose={() => setOpen(null)} consumables />}</AnimatePresence>
    </section>
  );
}
