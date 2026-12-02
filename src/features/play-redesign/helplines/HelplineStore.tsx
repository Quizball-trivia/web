"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Backpack, Check, Package, RotateCcw, Shirt, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { HELPLINES, HELPLINE_BY_ID, packArt, type HelplineId } from "./helplineDefs";
import { HelplineBadge } from "./HelplinePicker";
import { PACKS, SINGLE_PRICE, bag, packCount, packWorth, useHelplineBag, type HelplinePack } from "./helplineBag";

/* Prototype: the Season 3 store with helplines instead of tickets. Prices are placeholders. */

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;

function useNudge() {
  const [nudge, setNudge] = useState<{ key: string; n: number } | null>(null);
  return [nudge, (key: string) => setNudge((v) => ({ key, n: (v?.n ?? 0) + 1 }))] as const;
}

/** Your helplines and how many of each, always on top of the store. */
function BagStrip({ owned, coins }: { owned: Record<HelplineId, number>; coins: number }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[18px] bg-white/[0.05] p-3 ring-1 ring-white/10 md:gap-4 md:p-4" data-bag>
      <span className="flex items-center gap-2 font-poppins text-[11px] font-black uppercase tracking-[0.14em] text-white/55"><Backpack className="size-4" />Your helplines</span>
      <div className="flex flex-1 flex-wrap gap-2.5">
        {HELPLINES.map((h) => (
          <span key={h.id} className="relative" title={h.name} data-bag-item={h.id}>
            <HelplineBadge id={h.id} size={40} used={owned[h.id] === 0} />
            <motion.span key={owned[h.id]} initial={{ scale: 1.8 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className={cn("absolute -bottom-1 -right-1 min-w-5 rounded-full px-1 text-center font-poppins text-[10px] font-black leading-5", owned[h.id] ? "bg-white text-black" : "bg-white/20 text-white/60")}>
              {owned[h.id]}
            </motion.span>
          </span>
        ))}
      </div>
      <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-yellow px-3 text-[15px] tabular-nums text-black" style={poppins}><CoinIcon size={18} />{coins.toLocaleString()}</span>
    </div>
  );
}

/** A pack: its illustrated foil pack, gently shining. */
export function PackArt({ pack, className, still }: { pack: HelplinePack; className?: string; still?: boolean }) {
  return (
    <div className={cn("relative aspect-square", className)}>
      <div className="absolute inset-[8%] rounded-full opacity-50 blur-2xl" style={{ background: pack.colors[0] }} aria-hidden />
      <Image src={packArt(pack.id)} alt={pack.name} fill sizes="320px" className="relative object-contain" draggable={false} />
      {!still && (
        <motion.span className="pointer-events-none absolute inset-[14%] overflow-hidden" style={{ WebkitMaskImage: `url(${packArt(pack.id)})`, maskImage: `url(${packArt(pack.id)})`, WebkitMaskSize: "contain", maskSize: "contain", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat", WebkitMaskPosition: "center", maskPosition: "center" }} aria-hidden>
          <motion.span className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent"
            initial={{ x: "-150%" }} animate={{ x: "400%" }} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.8, ease: "easeInOut" }} />
        </motion.span>
      )}
    </div>
  );
}

function PriceButton({ price, coins, onBuy, label, shake }: { price: number; coins: number; onBuy: () => void; label?: string; shake: number }) {
  const short = coins < price;
  return (
    <motion.button type="button" onClick={onBuy} key={shake} animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : undefined} transition={{ duration: 0.35 }}
      className={cn("flex h-11 w-full items-center justify-center gap-1.5 rounded-[12px] text-[14px] uppercase transition-[filter]", short ? "bg-white/10 text-white/50" : "bg-brand-yellow text-black hover:brightness-105")} style={poppins}>
      {label && <span className="mr-1">{label}</span>}<CoinIcon size={16} />{price.toLocaleString()}
    </motion.button>
  );
}

function Contents({ pack }: { pack: HelplinePack }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {(Object.entries(pack.contents) as [HelplineId, number][]).map(([id, n]) => (
        <span key={id} className="inline-flex items-center gap-1 rounded-full bg-black/25 py-0.5 pl-0.5 pr-2 font-poppins text-[11px] font-black text-white">
          <HelplineBadge id={id} size={20} />×{n}
        </span>
      ))}
    </div>
  );
}

/** Opening a pack: it floats, shakes when tapped, tears open with a flash, and its helplines flip out one by one. */
export function PackOpening({ pack, onClose }: { pack: HelplinePack; onClose: () => void }) {
  const [stage, setStage] = useState<"sealed" | "tearing" | "open">("sealed");
  const timers = useRef<number[]>([]);
  const items = (Object.entries(pack.contents) as [HelplineId, number][]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const open = () => {
    if (stage !== "sealed") return;
    setStage("tearing");
    timers.current.push(window.setTimeout(() => setStage("open"), 900));
  };

  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-game-stadium-tunnel/95 px-4 backdrop-blur" data-pack-opening={stage}>
      <motion.div className="pointer-events-none absolute size-[640px] rounded-full" style={{ background: `radial-gradient(circle, ${pack.colors[0]}55, transparent 65%)` }}
        animate={{ scale: stage === "open" ? 1.4 : [1, 1.08, 1] }} transition={stage === "open" ? { duration: 0.6 } : { duration: 2.4, repeat: Infinity }} aria-hidden />

      {stage !== "open" && (
        <button type="button" onClick={open} className="relative flex flex-col items-center gap-5 outline-none" aria-label={`Open ${pack.name}`}>
          <motion.div className="relative w-[220px] md:w-[260px]"
            animate={stage === "sealed" ? { y: [0, -10, 0], rotate: [-1.5, 1.5, -1.5] } : { x: [0, -10, 10, -12, 12, -8, 8, 0], rotate: [0, -3, 3, -4, 4, 0], scale: [1, 1.05, 1.08] }}
            transition={stage === "sealed" ? { duration: 2.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.85 }}>
            <PackArt pack={pack} />
          </motion.div>
          <span className="font-poppins text-[13px] font-black uppercase tracking-[0.2em] text-white/70">{stage === "sealed" ? "Tap to open" : "Opening…"}</span>
        </button>
      )}

      <AnimatePresence>
        {stage === "open" && (
          <>
            <motion.div key="flash" className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} aria-hidden />
            <motion.div key="top" className="pointer-events-none absolute w-[220px] md:w-[260px]" style={{ clipPath: "inset(0 0 84% 0)" }}
              initial={{ y: 0, rotate: 0, opacity: 1 }} animate={{ y: -420, rotate: -35, opacity: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} aria-hidden>
              <PackArt pack={pack} still />
            </motion.div>
            <motion.div key="body" className="pointer-events-none absolute w-[220px] md:w-[260px]" style={{ clipPath: "inset(16% 0 0 0)" }}
              initial={{ y: 0, opacity: 1 }} animate={{ y: 380, opacity: 0 }} transition={{ duration: 0.7, delay: 0.1, ease: "easeIn" }} aria-hidden>
              <PackArt pack={pack} still />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {stage === "open" && (
        <div className="relative flex w-full max-w-3xl flex-col items-center gap-6">
          <motion.h2 initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="text-[24px] uppercase text-white md:text-[32px]" style={poppins}>
            {pack.name}
          </motion.h2>
          <div className="flex flex-wrap justify-center gap-3 md:gap-4" style={{ perspective: 900 }}>
            {items.map(([id, n], i) => {
              const h = HELPLINE_BY_ID[id];
              return (
                <motion.div key={id} className="relative h-[150px] w-[104px] md:h-[184px] md:w-[128px]" style={{ transformStyle: "preserve-3d" }}
                  initial={{ rotateY: 180, y: 160, scale: 0.4, opacity: 0 }} animate={{ rotateY: 0, y: 0, scale: 1, opacity: 1 }}
                  transition={{ delay: 0.45 + i * 0.28, duration: 0.75, type: "spring", stiffness: 120, damping: 14 }} data-pack-item={id}>
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[16px] p-2 ring-2" style={{ backfaceVisibility: "hidden", background: `linear-gradient(160deg, ${h.color}40, #0b1020 75%)`, ["--tw-ring-color" as string]: h.color }}>
                    <HelplineBadge id={id} size={72} />
                    <span className="text-center text-[11px] uppercase leading-tight text-white md:text-[12px]" style={poppins}>{h.name}</span>
                    <span className="rounded-full bg-white px-2 font-poppins text-[13px] font-black text-black">×{n}</span>
                  </div>
                  <div className="absolute inset-0 rounded-[16px] ring-1 ring-white/20" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", background: `linear-gradient(155deg, ${pack.colors[0]}, ${pack.colors[1]})` }} />
                </motion.div>
              );
            })}
          </div>
          <motion.button type="button" onClick={onClose} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 + items.length * 0.28 }}
            className="flex h-12 items-center gap-2 rounded-[14px] bg-brand-yellow px-8 text-[15px] uppercase text-black" style={poppins} data-pack-done>
            <Check className="size-5" strokeWidth={3} />Added to your bag
          </motion.button>
        </div>
      )}
    </motion.div>,
    document.body,
  );
}

const TABS = [
  { id: "helplines", label: "Helplines", Icon: Sparkles },
  { id: "avatar", label: "Avatar", Icon: Shirt },
  { id: "coins", label: "Coins", Icon: Package },
] as const;

export function HelplineStore() {
  const { coins, owned } = useHelplineBag();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("helplines");
  const [opening, setOpening] = useState<HelplinePack | null>(null);
  const [nudge, bump] = useNudge();
  const featured = PACKS[1];

  const buyPack = (pack: HelplinePack) => {
    if (bag.buyPack(pack)) setOpening(pack);
    else bump(pack.id);
  };
  const buySingle = (id: HelplineId) => {
    if (!bag.buySingle(id)) bump(id);
  };
  const shakeOf = (key: string) => (nudge?.key === key ? nudge.n : 0);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-poppins text-[11px] font-black uppercase tracking-[0.18em] text-brand-yellow">Season 3 · prototype</span>
          <h1 className="text-[32px] uppercase leading-none text-white md:text-[44px]" style={poppins}>Store</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/dev/helplines" className="inline-flex h-9 items-center rounded-full bg-white/[0.08] px-3 font-poppins text-[12px] font-bold uppercase text-white hover:bg-white/[0.14]">Try in a match →</Link>
          <button type="button" onClick={() => bag.reset()} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[0.08] px-3 font-poppins text-[12px] font-bold uppercase text-white/70 hover:bg-white/[0.14]">
            <RotateCcw className="size-3.5" />Reset
          </button>
        </div>
      </header>

      <BagStrip owned={owned} coins={coins} />

      <div className="flex gap-1 overflow-x-auto rounded-full bg-white/[0.06] p-1 [scrollbar-width:none]">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={cn("inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 font-poppins text-[12px] font-black uppercase tracking-wide transition-colors", tab === t.id ? "bg-white text-black" : "text-white/60 hover:text-white")}>
            <t.Icon className="size-4" />{t.label}
          </button>
        ))}
      </div>

      {tab === "helplines" && (
        <>
          <section className="grid items-center gap-5 overflow-hidden rounded-[24px] p-5 ring-1 ring-white/10 md:grid-cols-[240px_1fr] md:p-8"
            style={{ background: `linear-gradient(120deg, ${featured.colors[1]}, #0b1020 70%)` }} data-featured-pack>
            <motion.div className="mx-auto w-[180px] md:w-[240px]" whileHover={{ rotate: -2, scale: 1.03 }}>
              <PackArt pack={featured} />
            </motion.div>
            <div className="flex flex-col gap-3">
              <span className="w-fit rounded-full bg-brand-yellow px-2.5 py-0.5 font-poppins text-[10px] font-black uppercase tracking-wide text-black">Best value</span>
              <h2 className="text-[26px] uppercase leading-none text-white md:text-[34px]" style={poppins}>{featured.name}</h2>
              <p className="font-poppins text-[13px] text-white/65">{featured.tagline} — {packCount(featured)} helplines for every kind of match. Used up only when you play them.</p>
              <Contents pack={featured} />
              <div className="flex items-center gap-3">
                <span className="font-poppins text-[13px] font-bold text-white/40 line-through">{packWorth(featured).toLocaleString()}</span>
                <span className="font-poppins text-[12px] font-black uppercase text-brand-green-light">Save {Math.round((1 - featured.price / packWorth(featured)) * 100)}%</span>
              </div>
              <div className="max-w-[260px]"><PriceButton price={featured.price} coins={coins} onBuy={() => buyPack(featured)} label="Open" shake={shakeOf(featured.id)} /></div>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-[18px] uppercase text-white" style={poppins}>Packs</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {PACKS.map((pack) => {
                const worth = packWorth(pack);
                return (
                  <div key={pack.id} className="flex flex-col gap-2.5 rounded-[20px] bg-white/[0.04] p-3 ring-1 ring-white/10" data-pack={pack.id}>
                    <motion.div whileHover={{ y: -4, rotate: -1 }}><PackArt pack={pack} /></motion.div>
                    <span className="font-poppins text-[11px] font-semibold text-white/60">{pack.tagline}</span>
                    <Contents pack={pack} />
                    <span className="font-poppins text-[11px] font-bold text-white/40"><span className="line-through">{worth.toLocaleString()}</span> <span className="text-brand-green-light">−{Math.round((1 - pack.price / worth) * 100)}%</span></span>
                    <div className="mt-auto"><PriceButton price={pack.price} coins={coins} onBuy={() => buyPack(pack)} shake={shakeOf(pack.id)} /></div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-[18px] uppercase text-white" style={poppins}>Single helplines</h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-5">
              {HELPLINES.map((h) => (
                <div key={h.id} className="flex items-center gap-3 rounded-[18px] bg-white/[0.04] p-3 ring-1 ring-white/10 md:flex-col md:items-start" data-single={h.id}>
                  <HelplineBadge id={h.id} size={52} />
                  <div className="min-w-0 flex-1 md:w-full">
                    <div className="text-[14px] uppercase leading-tight text-white" style={poppins}>{h.name}</div>
                    <div className="mt-0.5 font-poppins text-[11px] leading-snug text-white/60">{h.what}</div>
                    <div className="mt-1 font-poppins text-[11px] font-bold text-white/45">You have {owned[h.id]}</div>
                  </div>
                  <div className="w-[96px] shrink-0 md:w-full"><PriceButton price={SINGLE_PRICE[h.id]} coins={coins} onBuy={() => buySingle(h.id)} shake={shakeOf(h.id)} /></div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab !== "helplines" && (
        <div className="rounded-[20px] bg-white/[0.04] p-8 text-center font-poppins text-[13px] text-white/60 ring-1 ring-white/10">
          {tab === "avatar" ? "Jerseys, hair, glasses and the rest stay as they are today — restyled to match once the helplines tab is approved." : "Coin packs stay as today. Tickets are gone in Season 3."}
        </div>
      )}

      <p className="text-center font-poppins text-[11px] text-white/35">Prototype · placeholder prices until the Season 3 economy is set · your bag is saved in this browser</p>

      <AnimatePresence>{opening && <PackOpening key={opening.id} pack={opening} onClose={() => setOpening(null)} />}</AnimatePresence>
    </div>
  );
}
