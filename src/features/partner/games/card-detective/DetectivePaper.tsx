"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ClueCosts, ClueKey, DetectiveCardData } from "@/features/fifa-universe/components/DetectiveCard";
import { Flag } from "@/features/fifa-universe/components/Flag";
import { ClubCrest } from "@/features/mini-games/components/Badges";
import { playSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";

const STATS = ["pac", "sho", "pas", "dri", "def", "phy"] as const satisfies readonly ClueKey[];
const FACE = "absolute inset-0 [backface-visibility:hidden]";

export type ClueNames = Record<Exclude<ClueKey, (typeof STATS)[number]>, string> & { buy: (clue: string, cost: number) => string };

/**
 * The hidden player's FUT card in paper: rating and position in the corner, the player's shadow, the name line, six
 * stats, then nation, league and club. A closed clue shows only its price. It is dealt face down and turns over; once
 * resolved the face takes the shadow's place and the name line says who it was.
 */
export function DetectivePaper({ card, open, costs, points, outcome, names, busy, dealing, onReveal, onDealt }: {
  card: DetectiveCardData;
  open: ReadonlySet<ClueKey>;
  costs: ClueCosts;
  points: number;
  outcome: "solved" | "missed" | null;
  names: ClueNames;
  busy: boolean;
  /** The game waits for this card to land. */
  dealing: boolean;
  onReveal: (clue: ClueKey) => void;
  onDealt: () => void;
}) {
  const still = useReducedMotion() ?? false;
  useEffect(() => {
    if (!still) playSfx("playSwipe");
    const flip = still ? null : window.setTimeout(() => playSfx("openingCardFlip"), 260);
    return () => { if (flip) window.clearTimeout(flip); };
    // The card is mounted once per deal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!dealing) return;
    const id = window.setTimeout(onDealt, still ? 60 : 620);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealing]);

  const clue = (key: ClueKey, value: ReactNode, look: ClueLook) => {
    const label = key in names ? (names[key as keyof ClueNames] as string) : key.toUpperCase();
    return (
      <Clue key={key} clue={key} label={label} look={look} cost={costs[key]} isOpen={outcome !== null || open.has(key)} bought={open.has(key)} affordable={points >= costs[key]} disabled={busy || outcome !== null} buyLabel={names.buy(label, costs[key])} onReveal={onReveal}>
        {value}
      </Clue>
    );
  };

  return (
    <motion.div
      initial={still ? { opacity: 0 } : { x: 260, y: 40, rotate: 16, opacity: 0 }}
      animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
      exit={still ? { opacity: 0 } : { x: -300, rotate: -14, opacity: 0, transition: { duration: 0.22, ease: "easeIn" } }}
      transition={{ type: "spring", stiffness: 210, damping: 24 }}
      className="relative size-full [perspective:1400px]"
    >
      <motion.div initial={{ rotateY: still ? 0 : 180 }} animate={{ rotateY: 0 }} transition={{ delay: 0.24, duration: 0.4, ease: "easeInOut" }} className="relative size-full [transform-style:preserve-3d]">
        <div aria-hidden className={cn(FACE, "[transform:rotateY(180deg)]")}>
          <CardShape edge="text-[var(--cream)]" />
          <span className="absolute inset-0 flex items-center justify-center text-[150px] font-black leading-none text-[var(--navy)]">?</span>
        </div>
        <div className={FACE}>
          <CardShape edge={outcome === "solved" ? "text-[var(--leaf)]" : outcome === "missed" ? "text-[var(--coral)]" : "text-[var(--cream)]"} />
          <div className="relative flex size-full flex-col px-4 pb-6 pt-6 text-[var(--navy)] [@media(min-height:700px)]:px-5 [@media(min-height:700px)]:pb-9 [@media(min-height:700px)]:pt-10">
            <div className="flex min-h-0 flex-1">
              <div className="z-10 flex w-[32%] shrink-0 flex-col items-center justify-center gap-1 [@media(min-height:700px)]:justify-start [@media(min-height:700px)]:gap-3 [@media(min-height:700px)]:pt-3">
                {clue("rating", card.overall, "rating")}
                {clue("position", card.position, "position")}
              </div>
              <Player card={card} outcome={outcome} still={still} />
            </div>
            <NameLine name={outcome ? card.name : null} />
            <div className="grid shrink-0 grid-cols-6 py-1.5 [@media(min-height:700px)]:py-2.5">
              {STATS.map((key) => clue(key, card.stats[key], "stat"))}
            </div>
            <div className="grid shrink-0 grid-cols-3 divide-x-2 divide-[var(--navy)]/20 border-t-2 border-[var(--navy)]/20 pt-1.5 [@media(min-height:700px)]:pt-2.5">
              {clue("nation", <><Flag code={card.nationCode} width={33} height={22} /><span className="line-clamp-2">{card.nation}</span></>, "origin")}
              {clue("league", <span className="line-clamp-3 text-balance">{card.league || "—"}</span>, "origin")}
              {clue("club", <><ClubCrest club={card.club} size={26} /><span className="line-clamp-2">{card.club}</span></>, "origin")}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const OUTLINE = "M0 8c0-1.6 1.2-2.6 4-3C17 4 27 3.2 35 1.4 41 .2 45 0 50 0s9 .2 15 1.4C73 3.2 83 4 96 5c2.8.4 4 1.4 4 3v80c0 2-2 3.2-6 3.9-13 2-27 3-37 6.6q-7 2.6-14 0C33 94.9 19 93.9 6 91.9 2 91.2 0 90 0 88z";

/** The FUT outline: a raised crest between two shoulders and a point at the bottom, gold inside a coloured paper edge. */
function CardShape({ edge }: { edge: string }) {
  const id = useId();
  return (
    <span aria-hidden className="absolute inset-0">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={cn("absolute inset-0 size-full transition-colors duration-300", edge)}><path d={OUTLINE} fill="currentColor" /></svg>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-[7px] h-[calc(100%-14px)] w-[calc(100%-14px)]">
        <defs><clipPath id={id}><path d={OUTLINE} /></clipPath></defs>
        <g clipPath={`url(#${id})`}>
          <path d="M0 0h100v100H0z" fill="var(--sun)" />
          <g fill="#fdc566">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0-13-140H13z" transform={`translate(64 34) scale(1 .7) rotate(${i * 30 + 15})`} />)}</g>
        </g>
      </svg>
    </span>
  );
}

type ClueLook = "rating" | "position" | "origin" | "stat";

const BOX: Record<ClueLook, string> = {
  rating: "min-h-11 w-full gap-0.5",
  position: "min-h-11 w-full gap-0.5",
  origin: "h-[68px] gap-1 px-1.5 [@media(min-height:700px)]:h-[80px]",
  stat: "h-12 gap-1 [@media(min-height:700px)]:h-[54px]",
};
const VALUE: Record<ClueLook, string> = {
  rating: "text-[52px] leading-[0.9] tracking-tight [@media(min-height:700px)]:text-[68px]",
  position: "text-2xl leading-none [@media(min-height:700px)]:text-[32px]",
  origin: "flex flex-col items-center gap-1 text-[13px] leading-[1.1] [@media(min-height:700px)]:text-[15px]",
  stat: "flex h-7 items-center text-[22px] leading-none [@media(min-height:700px)]:h-8 [@media(min-height:700px)]:text-[26px]",
};

/** One clue: open it is printed on the card, closed it is a dark price tag. */
function Clue({ clue, label, look, cost, isOpen, bought, affordable, disabled, buyLabel, onReveal, children }: {
  clue: ClueKey;
  label: string;
  look: ClueLook;
  cost: number;
  isOpen: boolean;
  bought: boolean;
  affordable: boolean;
  disabled: boolean;
  buyLabel: string;
  onReveal: (clue: ClueKey) => void;
  children: ReactNode;
}) {
  const box = cn("flex min-w-0 flex-col items-center justify-center text-center", BOX[look]);
  const caption = <span className="max-w-full truncate text-xs font-bold leading-tight">{label}</span>;
  if (isOpen) {
    return (
      <div data-clue={clue} data-open="true" aria-label={label} role="group" className={box}>
        <motion.span initial={bought ? { scale: 1.7, rotate: -8, opacity: 0 } : { opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 20 }} className={cn("max-w-full font-black tabular-nums", VALUE[look])}>{children}</motion.span>
        {look === "stat" && caption}
      </div>
    );
  }
  const big = look === "rating" || look === "origin";
  return (
    <button type="button" data-clue={clue} data-open="false" aria-label={buyLabel} disabled={disabled || !affordable} onClick={() => onReveal(clue)} className={cn(box, "group focus-visible:outline-none", !affordable && "opacity-45")}>
      {look !== "stat" && caption}
      <span className={cn("flex items-center justify-center gap-1 rounded-xl bg-[var(--navy)] font-black tabular-nums text-[var(--sun)] transition-transform group-enabled:group-hover:scale-105 group-enabled:group-active:scale-90 group-focus-visible:ring-4 group-focus-visible:ring-[var(--cream)]", big ? "h-9 min-w-[62px] px-2.5 text-lg [@media(min-height:700px)]:h-11 [@media(min-height:700px)]:min-w-[74px] [@media(min-height:700px)]:text-xl" : "h-7 w-[calc(100%-6px)] max-w-12 text-base [@media(min-height:700px)]:h-8 [@media(min-height:700px)]:text-lg")}>
        {big && <Lock className="size-4" strokeWidth={3} aria-hidden />}
        {cost}
      </span>
      {look === "stat" && caption}
    </button>
  );
}

function NameLine({ name }: { name: string | null }) {
  return (
    <div className="z-10 flex h-9 shrink-0 items-center justify-center border-y-2 border-[var(--navy)] px-1 [@media(min-height:700px)]:h-12">
      <motion.span key={name ?? "hidden"} initial={{ scale: name ? 1.35 : 1, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 20 }} className={cn("truncate font-black leading-tight", !name ? "text-2xl tracking-[0.4em] indent-[0.4em]" : name.length > 20 ? "text-lg max-[359px]:text-base" : "text-2xl max-[359px]:text-xl")}>
        {name ?? "???"}
      </motion.span>
    </div>
  );
}

/** The shadow standing on the name line; it becomes the player. */
function Player({ card, outcome, still }: { card: DetectiveCardData; outcome: "solved" | "missed" | null; still: boolean }) {
  const [photo, setPhoto] = useState<"loading" | "ready" | "failed">("loading");
  const face = outcome && photo !== "failed" ? card.faceUrl : null;
  const ready = face !== null && photo === "ready";
  return (
    <div className="relative min-w-0 flex-1">
      <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMax meet" aria-hidden className="absolute inset-0 size-full overflow-visible">
        <AnimatePresence initial={false}>
          {!ready && (
            <motion.g key="shadow" exit={{ opacity: 0 }} fill="var(--navy)">
              <path d="M8 200c0-36 24-50 64-56v-22h56v22c40 6 64 20 64 56z" />
              <path d="M100 26c30 0 45 20 44 48-1 32-20 57-44 57S57 106 56 74c-1-28 14-48 44-48Z" />
              <path d="M58 88C38 74 42 48 56 42c-2-14 14-24 26-20 8-12 30-12 38-2 16-2 28 10 25 24 14 8 14 32-3 44z" />
              <text x="100" y="104" textAnchor="middle" fill="var(--sun)" style={{ font: "900 68px Poppins, sans-serif" }}>?</text>
            </motion.g>
          )}
        </AnimatePresence>
      </svg>
      {face && <motion.img src={face} alt="" onLoad={() => setPhoto("ready")} onError={() => setPhoto("failed")} initial={still ? { opacity: 0 } : { y: 40, opacity: 0 }} animate={ready ? { y: 0, opacity: 1 } : undefined} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="absolute inset-0 size-full object-contain object-bottom" />}
      {outcome && card.editionLabel && <span className="absolute right-0 top-0 rounded-lg bg-[var(--navy)] px-2 py-1 text-xs font-black text-[var(--cream)]">{card.editionLabel}</span>}
    </div>
  );
}

/** What the card is still worth; every clue bought takes a bite off it. */
export function WorthMeter({ points, start, label }: { points: number; start: number; label: string }) {
  const [last, setLast] = useState({ points, lost: 0, n: 0 });
  if (last.points !== points) setLast({ points, lost: Math.max(0, last.points - points), n: last.n + 1 });
  return (
    <div className="flex shrink-0 items-center gap-3">
      <div className="h-4 flex-1 overflow-hidden rounded-full bg-white/15">
        <div className={cn("h-full rounded-full transition-[width,background-color] duration-500", points <= 30 ? "bg-[var(--coral)]" : "bg-[var(--sun)]")} style={{ width: `${Math.min(100, (points / start) * 100)}%` }} />
      </div>
      <span className="relative">
        <motion.span key={points} initial={{ scale: 1.25 }} animate={{ scale: 1 }} data-testid="cd-card-points" className="block whitespace-nowrap text-base font-black tabular-nums text-[var(--sun)] lg:text-lg">{label}</motion.span>
        {last.lost > 0 && (
          <motion.span key={last.n} aria-hidden initial={{ y: 0, opacity: 1 }} animate={{ y: 30, opacity: 0 }} transition={{ duration: 0.9, ease: "easeOut" }} className="pointer-events-none absolute right-0 top-0 z-10 text-lg font-black text-[var(--coral)]">−{last.lost}</motion.span>
        )}
      </span>
    </div>
  );
}
