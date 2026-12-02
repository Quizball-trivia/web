"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { PurchaseConfirmModal } from "@/features/store/components/PurchaseConfirmModal";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import afford from "@/features/store/afford.module.css";
import { HELPLINES, HELPLINE_BY_ID, type HelplineDef, type HelplineId } from "./helplineDefs";
import { HelplineBadge } from "./HelplinePicker";
import { PackArt, PackOpening } from "./HelplineStore";
import { PACKS, SINGLE_PRICE, bag, packCount, packWorth, useHelplineBag, type HelplinePack } from "./helplineBag";

/* Prototype: four ways to put helplines into today's store, in the store's own card style (dark card, purple border,
   title on top, art in the middle, purple price pill). Sample prices from docs/season3/ECONOMY.md v3. */

export const PURPLE = "#BA02E8";
export const CARD_BG = "#0B1619";
export const H = { fontFamily: "'Poppins', sans-serif", fontWeight: 600, letterSpacing: "0", lineHeight: 1 } as const;
export const GRID = "grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4";
const SHORT: Record<HelplineId, string> = {
  fifty: "Two wrong answers gone",
  swap: "New question for both",
  fog: "Rival's answers fogged",
  fans: "See the fans' answers",
  freeze: "Stop your timer 5 s",
  second: "One more try",
  noise: "Rival's answers shake",
  shuffle: "Rival's answers swap",
};
const BY_PACK = Object.fromEntries(PACKS.map((p) => [p.id, p])) as Record<string, HelplinePack>;
const save = (pack: HelplinePack) => Math.round((1 - pack.price / packWorth(pack)) * 100);

export type Buy = { kind: "single"; id: HelplineId } | { kind: "pack"; pack: HelplinePack };

export function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h3 className="text-[28px] uppercase text-white sm:text-[32px]" style={H}>{title}</h3>
      {subtitle && <p className="mt-1.5 text-[13px] uppercase tracking-[0.04em] text-white/70 sm:text-[15px]" style={H}>{subtitle}</p>}
    </div>
  );
}

function SubHeader({ children, color }: { children: ReactNode; color?: string }) {
  return <h4 className="mb-3 mt-1 text-[15px] uppercase text-white/85 sm:text-[18px]" style={{ ...H, color }}>{children}</h4>;
}

/** `coins`: the buyer's balance; short of the price, the pill says how many more coins it takes (the confirm shows the price). */
export function PricePill({ price, onBuy, small, coins }: { price: number; onBuy: () => void; small?: boolean; coins?: number | null }) {
  const { t } = useLocale();
  const short = coins != null && coins < price ? price - coins : null;
  return (
    <button type="button" onClick={onBuy} data-coins-short={short ?? undefined}
      aria-label={short ? `${price.toLocaleString()} · ${t("store.moreCoins", { n: short.toLocaleString() })}` : undefined}
      className={cn("flex w-full items-center justify-center gap-1 rounded-[16px] uppercase text-white transition-transform active:translate-y-[2px] sm:gap-2 sm:rounded-[20px]",
        small ? "h-9 text-[12px] sm:h-10 sm:text-[15px]" : "h-9 text-[12px] sm:h-[44px] sm:text-[18px]",
        short && "border-2 text-white/75")}
      style={{ ...H, ...(short ? { borderColor: `${PURPLE}99` } : { backgroundColor: PURPLE }) }}>
      <span className="tabular-nums">{short ? t("store.moreCoins", { n: short.toLocaleString() }) : price.toLocaleString()}</span><CoinIcon size={small ? 18 : 22} />
    </button>
  );
}

function Owned({ n }: { n: number }) {
  return (
    <motion.span key={n} initial={{ scale: 1.5 }} animate={{ scale: 1 }}
      className={cn("rounded-full px-2 py-0.5 text-[8px] uppercase sm:text-[10px]", n ? "bg-white text-black" : "bg-white/10 text-white/50")} style={H}>
      You have {n}
    </motion.span>
  );
}

/** Today's store card (the ticket card's frame): title + subtitle, art in the middle, price pill (or `action` in its place). */
export function StoreCard({ title, subtitle, art, price, onBuy, note, ribbon, compact, action, data, corner, cost }: {
  title: string; subtitle: string; art: ReactNode; price: number; onBuy: () => void; note?: ReactNode; ribbon?: string; compact?: boolean; action?: ReactNode; data?: string;
  /** Pinned to the card's top-left corner (the rarity dot). */
  corner?: ReactNode;
  /** The store's buy price while not owned: its art greys out while the balance is short of it (CSS, afford.module). */
  cost?: number | null;
}) {
  const priced = cost != null && cost > 0;
  return (
    <motion.div whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={cn("relative flex h-full flex-col", priced && afford.card)} style={priced ? ({ ["--price" as string]: cost } as CSSProperties) : undefined} data-store-card={data}>
      <div className={cn("relative flex h-full flex-col rounded-[16px] border-[3px] px-2.5 py-3 sm:rounded-[20px] sm:px-5 sm:py-5", compact ? "aspect-[4/5] min-h-[190px] sm:min-h-[220px]" : "aspect-[4/5] min-h-[218px] sm:min-h-[270px]")}
        style={{ backgroundColor: CARD_BG, borderColor: PURPLE }}>
        {corner}
        {ribbon && (
          <span className="absolute -left-[3px] -top-[3px] rounded-br-[12px] rounded-tl-[16px] bg-brand-yellow px-2 py-1 text-[8px] uppercase text-black sm:rounded-tl-[20px] sm:text-[10px]" style={H}>{ribbon}</span>
        )}
        <div className="text-center">
          <div className="line-clamp-2 min-h-[2.3em] break-words text-[11px] uppercase leading-[1.15] text-white sm:text-[16px]" style={H}>{title}</div>
          <div className="mt-1 text-[7px] uppercase leading-snug tracking-[0.04em] text-white/50 sm:mt-1.5 sm:text-[10px]" style={H}>{subtitle}</div>
        </div>
        <div className={cn("relative mb-1.5 flex min-h-0 flex-1 flex-col items-center justify-center gap-1 py-1.5 sm:mb-2 sm:py-2", priced && afford.art)}>{art}{note}</div>
        <div className={cn(priced && afford.price)}>{action ?? <PricePill price={price} onBuy={onBuy} small={compact} />}</div>
      </div>
    </motion.div>
  );
}

function BigMedal({ id, compact }: { id: HelplineId; compact?: boolean }) {
  return (
    <motion.span className={cn("origin-center", compact ? "scale-[0.62] sm:scale-[0.85]" : "scale-[0.72] sm:scale-100")} whileHover={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 0.5 }}>
      <HelplineBadge id={id} size={96} />
    </motion.span>
  );
}

function Fan({ pack }: { pack: HelplinePack; size?: number }) {
  return (
    <motion.div className="w-[78%] max-w-[150px] sm:w-[82%]" whileHover={{ rotate: [0, -4, 4, 0], scale: 1.05 }} transition={{ duration: 0.5 }}>
      <PackArt pack={pack} still />
    </motion.div>
  );
}

/** `price`: the server's price (Season 3); the prototype's list price otherwise. */
export function SingleCard({ h, have, onBuy, compact, price }: { h: HelplineDef; have: number | null; onBuy: (b: Buy) => void; compact?: boolean; price?: number }) {
  return <StoreCard compact={compact} title={h.name} subtitle={SHORT[h.id]} art={<BigMedal id={h.id} compact={compact} />} price={price ?? SINGLE_PRICE[h.id]} onBuy={() => onBuy({ kind: "single", id: h.id })} note={have === null ? undefined : <Owned n={have} />} data={`helpline-${h.id}`} />;
}

/** What's inside a pack: each helpline's icon with how many. */
function PackContents({ pack }: { pack: HelplinePack }) {
  const items = (Object.entries(pack.contents) as [HelplineId, number][]).filter(([, n]) => n > 0);
  return (
    <div className="mb-1 flex max-w-full flex-wrap justify-center gap-x-1 gap-y-1.5 sm:mb-0 sm:gap-x-1.5" data-pack-contents={pack.id}
      aria-label={items.map(([id, n]) => `${n} × ${HELPLINE_BY_ID[id].name}`).join(", ")}>
      {items.map(([id, n]) => (
        <span key={id} className="relative" title={`${n} × ${HELPLINE_BY_ID[id].name}`}>
          <HelplineBadge id={id} size={24} />
          <span className="absolute -bottom-1 -right-1.5 rounded-full bg-black/85 px-1 text-[8px] leading-[13px] text-white ring-1 ring-white/20 sm:text-[9px]" style={H}>×{n}</span>
        </span>
      ))}
    </div>
  );
}

export function PackCard({ pack, onBuy, ribbon, price }: { pack: HelplinePack; onBuy: (b: Buy) => void; ribbon?: string; price?: number }) {
  const cost = price ?? pack.price;
  return (
    <StoreCard title={pack.name} subtitle={`${packCount(pack)} helplines · save ${Math.round((1 - cost / packWorth(pack)) * 100)}%`}
      art={<div className="w-[44%] max-w-[110px] sm:w-[62%]"><Fan pack={pack} /></div>} note={<PackContents pack={pack} />} price={cost}
      onBuy={() => onBuy({ kind: "pack", pack })} ribbon={ribbon} data={`pack-${pack.id}`} />
  );
}

/** Wide purple-framed banner for one pack (option B, C). */
function PackBanner({ pack, onBuy }: { pack: HelplinePack; onBuy: (b: Buy) => void }) {
  return (
    <motion.div whileHover={{ scale: 1.01 }} className="relative overflow-hidden rounded-[16px] border-[3px] p-4 sm:rounded-[20px] sm:p-6" style={{ backgroundColor: CARD_BG, borderColor: PURPLE }}>
      <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full opacity-30 blur-3xl" style={{ background: PURPLE }} aria-hidden />
      <div className="relative flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
        <div className="shrink-0 py-2"><Fan pack={pack} size={68} /></div>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <span className="inline-block rounded-full bg-brand-yellow px-2 py-1 text-[10px] uppercase text-black" style={H}>Best value · save {save(pack)}%</span>
          <div className="mt-2 text-[22px] uppercase text-white sm:text-[30px]" style={H}>{pack.name}</div>
          <div className="mt-1.5 text-[11px] uppercase tracking-[0.04em] text-white/60 sm:text-[13px]" style={H}>{packCount(pack)} helplines · {pack.tagline} · for Quiz Match</div>
        </div>
        <div className="w-full shrink-0 sm:w-[200px]">
          <div className="mb-1.5 text-center text-[11px] uppercase text-white/40 line-through" style={H}>{packWorth(pack).toLocaleString()}</div>
          <PricePill price={pack.price} onBuy={() => onBuy({ kind: "pack", pack })} />
        </div>
      </div>
    </motion.div>
  );
}

/** Purple-framed row for one helpline (option C list). */
function SingleRow({ h, have, onBuy }: { h: HelplineDef; have: number; onBuy: (b: Buy) => void }) {
  return (
    <div className="flex items-center gap-3 rounded-[16px] border-[3px] px-3 py-2.5 sm:gap-4 sm:px-4" style={{ backgroundColor: CARD_BG, borderColor: PURPLE }}>
      <HelplineBadge id={h.id} size={48} />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] uppercase text-white sm:text-[16px]" style={H}>{h.name}</div>
        <div className="mt-1 truncate text-[10px] uppercase tracking-[0.04em] text-white/50 sm:text-[11px]" style={H}>{h.what}</div>
      </div>
      <span className="hidden text-[12px] uppercase text-white/60 sm:block" style={H}>You have {have}</span>
      <span className="text-[11px] uppercase text-white/60 sm:hidden" style={H}>×{have}</span>
      <div className="w-[96px] shrink-0 sm:w-[130px]"><PricePill price={SINGLE_PRICE[h.id]} onBuy={() => onBuy({ kind: "single", id: h.id })} small /></div>
    </div>
  );
}

export function BagBar({ owned }: { owned: Record<HelplineId, number> }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[16px] border-[3px] border-dashed px-4 py-3 sm:rounded-[20px]" style={{ borderColor: `${PURPLE}88`, backgroundColor: CARD_BG }}>
      <span className="text-[12px] uppercase text-white/70 sm:text-[14px]" style={H}>Your helplines</span>
      <div className="flex flex-1 flex-wrap gap-2.5">
        {HELPLINES.map((h) => (
          <span key={h.id} className="relative" title={h.name}>
            <HelplineBadge id={h.id} size={38} used={owned[h.id] === 0} />
            <motion.span key={owned[h.id]} initial={{ scale: 1.8 }} animate={{ scale: 1 }}
              className={cn("absolute -bottom-1 -right-1 min-w-5 rounded-full px-1 text-center text-[10px] leading-5", owned[h.id] ? "bg-white text-black" : "bg-white/15 text-white/60")} style={H}>
              {owned[h.id]}
            </motion.span>
          </span>
        ))}
      </div>
      <span className="text-[10px] uppercase tracking-[0.04em] text-white/45 sm:text-[11px]" style={H}>Used up only when you play one</span>
    </div>
  );
}

type Opt = "A" | "B" | "C" | "D";
const OPTIONS: { id: Opt; name: string; what: string }[] = [
  { id: "A", name: "Same cards", what: "Helplines and packs as store cards, exactly like tickets today" },
  { id: "B", name: "Best pack on top", what: "One wide pack banner, then single helplines, then the other packs" },
  { id: "C", name: "Your bag + list", what: "What you own on top, packs as cards, singles as a compact list" },
  { id: "D", name: "Help vs attack", what: "Grouped: helplines that help you, ones that hit your rival, mixed packs" },
];

function OptionView({ opt, owned, onBuy }: { opt: Opt; owned: Record<HelplineId, number>; onBuy: (b: Buy) => void }) {
  const helps = HELPLINES.filter((h) => h.targets !== "opponent");
  const hits = HELPLINES.filter((h) => h.targets === "opponent");
  return (
    <section>
      <SectionHeader title="Helplines" subtitle="For Quiz Match · used up only when you play one" />
      {opt === "A" && (
        <div className={GRID}>
          {HELPLINES.map((h) => <SingleCard key={h.id} h={h} have={owned[h.id]} onBuy={onBuy} />)}
          <PackCard pack={BY_PACK.starter} onBuy={onBuy} />
          <PackCard pack={BY_PACK.matchday} onBuy={onBuy} ribbon="Best value" />
          <PackCard pack={BY_PACK["mind-games"]} onBuy={onBuy} />
        </div>
      )}
      {opt === "B" && (
        <div className="flex flex-col gap-6">
          <PackBanner pack={BY_PACK.matchday} onBuy={onBuy} />
          <div>
            <SubHeader>Single helplines</SubHeader>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
              {HELPLINES.map((h) => <SingleCard key={h.id} h={h} have={owned[h.id]} onBuy={onBuy} compact />)}
            </div>
          </div>
          <div>
            <SubHeader>More packs</SubHeader>
            <div className={GRID}>
              {PACKS.filter((p) => p.id !== "matchday").map((p) => <PackCard key={p.id} pack={p} onBuy={onBuy} />)}
            </div>
          </div>
        </div>
      )}
      {opt === "C" && (
        <div className="flex flex-col gap-5">
          <BagBar owned={owned} />
          <div className={GRID}>
            {PACKS.map((p) => <PackCard key={p.id} pack={p} onBuy={onBuy} ribbon={p.id === "matchday" ? "Best value" : undefined} />)}
          </div>
          <div className="flex flex-col gap-2.5">
            <SubHeader>Single helplines</SubHeader>
            {HELPLINES.map((h) => <SingleRow key={h.id} h={h} have={owned[h.id]} onBuy={onBuy} />)}
          </div>
        </div>
      )}
      {opt === "D" && (
        <div className="flex flex-col gap-6">
          <div>
            <SubHeader color="#8fd3ff">Help yourself</SubHeader>
            <div className={GRID}>
              {helps.map((h) => <SingleCard key={h.id} h={h} have={owned[h.id]} onBuy={onBuy} />)}
              <PackCard pack={BY_PACK["safe-hands"]} onBuy={onBuy} />
            </div>
          </div>
          <div>
            <SubHeader color="#ff9a9a">Hit your rival</SubHeader>
            <div className={GRID}>
              {hits.map((h) => <SingleCard key={h.id} h={h} have={owned[h.id]} onBuy={onBuy} />)}
              <PackCard pack={BY_PACK["mind-games"]} onBuy={onBuy} />
            </div>
          </div>
          <div>
            <SubHeader>Mixed packs</SubHeader>
            <div className={GRID}>
              <PackCard pack={BY_PACK.starter} onBuy={onBuy} />
              <PackCard pack={BY_PACK.matchday} onBuy={onBuy} ribbon="Best value" />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function StoreHelplineOptions() {
  const { coins, owned } = useHelplineBag();
  const [opt, setOpt] = useState<Opt>("A");
  const [buy, setBuy] = useState<Buy | null>(null);
  const [opening, setOpening] = useState<HelplinePack | null>(null);
  const price = buy ? (buy.kind === "single" ? SINGLE_PRICE[buy.id] : buy.pack.price) : 0;

  const confirm = () => {
    if (!buy) return;
    if (buy.kind === "single") bag.buySingle(buy.id);
    else if (bag.buyPack(buy.pack)) setOpening(buy.pack);
    setBuy(null);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="sticky top-0 z-30 -mx-4 mb-8 flex flex-wrap items-center gap-2 border-b border-white/10 bg-surface-page/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-1 flex-wrap gap-1.5">
          {OPTIONS.map((o) => (
            <button key={o.id} type="button" onClick={() => setOpt(o.id)} data-option={o.id}
              className={cn("rounded-full px-3 py-1.5 text-[12px] uppercase transition-colors", opt === o.id ? "bg-white text-black" : "bg-white/[0.08] text-white/70 hover:bg-white/[0.14]")} style={H}>
              {o.id} · {o.name}
            </button>
          ))}
        </div>
        <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-yellow px-3 text-[14px] tabular-nums text-black" style={H}><CoinIcon size={16} />{coins.toLocaleString()}</span>
        <button type="button" onClick={() => bag.reset()} className="inline-flex h-8 items-center gap-1 rounded-full bg-white/[0.08] px-3 text-[11px] uppercase text-white/70" style={H}><RotateCcw className="size-3.5" />Reset</button>
      </div>

      <p className="-mt-4 mb-8 text-[12px] uppercase tracking-[0.04em] text-white/45" style={H}>
        Option {opt}: {OPTIONS.find((o) => o.id === opt)!.what}. Shown where Tickets are today; the rest of the store is unchanged.
      </p>

      <AnimatePresence mode="wait">
        <motion.div key={opt} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="space-y-14">
          <OptionView opt={opt} owned={owned} onBuy={setBuy} />
          <section className="pointer-events-none opacity-40" aria-hidden>
            <SectionHeader title="Jerseys" />
            <div className={GRID}>
              {[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[4/5] rounded-[20px] border-[3px]" style={{ borderColor: PURPLE, backgroundColor: CARD_BG }} />)}
            </div>
          </section>
        </motion.div>
      </AnimatePresence>

      <PurchaseConfirmModal open={!!buy} onClose={() => setBuy(null)} onConfirm={confirm}
        name={buy ? (buy.kind === "single" ? HELPLINE_BY_ID[buy.id].name : buy.pack.name) : ""}
        price={price.toLocaleString()} priceInCoins affordable={coins >= price} />
      <AnimatePresence>{opening && <PackOpening key={opening.id} pack={opening} onClose={() => setOpening(null)} />}</AnimatePresence>
    </div>
  );
}

/**
 * Season 3 store: the Helplines section that replaces Tickets in the real store. Prototype until the backend sells
 * helplines — the bag and its coins live in this browser (helplineBag), not on the account. The A–D switch is there so
 * the owner can compare layouts in place; drop it once one is chosen.
 */
export function StoreHelplinesSection() {
  const { coins, owned } = useHelplineBag();
  const [opt, setOpt] = useState<Opt>("A");
  const [buy, setBuy] = useState<Buy | null>(null);
  const [opening, setOpening] = useState<HelplinePack | null>(null);
  const price = buy ? (buy.kind === "single" ? SINGLE_PRICE[buy.id] : buy.pack.price) : 0;

  const confirm = () => {
    if (!buy) return;
    if (buy.kind === "single") bag.buySingle(buy.id);
    else if (bag.buyPack(buy.pack)) setOpening(buy.pack);
    setBuy(null);
  };

  return (
    <div data-store-helplines>
      <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-[14px] border border-dashed border-white/15 px-3 py-2">
        <span className="mr-1 text-[10px] uppercase tracking-[0.06em] text-white/45" style={H}>Prototype layout</span>
        {OPTIONS.map((o) => (
          <button key={o.id} type="button" onClick={() => setOpt(o.id)} data-option={o.id} title={o.what}
            className={cn("rounded-full px-2.5 py-1 text-[10px] uppercase transition-colors", opt === o.id ? "bg-white text-black" : "bg-white/[0.08] text-white/65 hover:bg-white/[0.14]")} style={H}>
            {o.id} · {o.name}
          </button>
        ))}
        <span className="ml-auto inline-flex items-center gap-1 text-[10px] uppercase text-white/45" style={H}>
          Test coins <CoinIcon size={13} />{coins.toLocaleString()}
          <button type="button" onClick={() => bag.reset()} className="ml-1 rounded-full bg-white/[0.08] px-2 py-0.5 text-white/60 hover:text-white">Reset</button>
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={opt} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          <OptionView opt={opt} owned={owned} onBuy={setBuy} />
        </motion.div>
      </AnimatePresence>
      <PurchaseConfirmModal open={!!buy} onClose={() => setBuy(null)} onConfirm={confirm}
        name={buy ? (buy.kind === "single" ? HELPLINE_BY_ID[buy.id].name : buy.pack.name) : ""}
        price={price.toLocaleString()} priceInCoins affordable={coins >= price} />
      <AnimatePresence>{opening && <PackOpening key={opening.id} pack={opening} onClose={() => setOpening(null)} />}</AnimatePresence>
    </div>
  );
}
