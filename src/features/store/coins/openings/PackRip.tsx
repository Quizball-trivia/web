"use client";

import { useMemo } from "react";
import { motion } from "motion/react";

import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import { LineIcon, RarityChip, TIER_COLOR, useLineText } from "../ChestContents";
import { EmoteBubble } from "@/features/emotes/EmoteBubble";
import { EMOTE_SETS, isEmoteLine } from "@/features/emotes/emotes";
import { ToxicClip } from "@/features/store/toxic/ToxicClip";
import { LinePreview } from "../LinePreview";
import { FOIL, PACK_BODY, PACK_SEAL, PackFront } from "../PackArt";
import { usePackLook } from "../packLook";
import { isToxicLine, type ChestTier } from "../realMoney";
import { Shards, type RevealEntry } from "../Reveal";
import { OwnedChip, ROOM, SETTLE, backdropOf, bestLast, colorOf, slugOf, useScreen, useTimeline, type Cue, type SceneProps } from "./shared";

const T = { rip: 420, out: 640, deal: 1250, every: 1080 };
/** The best card: drumroll, turn, look. */
const LAST = { turn: 1150, show: 1900 };

/** A foil pack in the bundle's kit: it rips, the cards burst out and turn over by themselves, the best one last. */
export function PackScene({ tier, name, entries: bought, started, still = false, onDone }: SceneProps) {
  const { w, h } = useScreen();
  const look = usePackLook(tier);
  const entries = useMemo(() => bestLast(bought), [bought]);
  const n = entries.length;
  const last = T.deal + (n - 1) * T.every;
  const cues: Cue[] = [
    { at: 0, mark: true, sound: "openingPackShake" },
    { at: T.rip, mark: true, sound: "openingPackRip" },
    { at: T.out, mark: true, sound: "openingCardsBurst" },
    { at: T.out + 30, sound: "openingImpact" },
    ...entries.flatMap(({ line }, i): Cue[] => {
      const at = T.deal + i * T.every;
      if (i === n - 1) return [{ at, mark: true, sound: "openingDrumroll" }, { at: at + LAST.turn, mark: true, sound: "openingCardFlip" }, { at: at + LAST.turn + 60, sound: "openingStar" }, { at: at + LAST.turn + 120, sound: "openingCrowdRoar" }];
      return [{ at, mark: true, sound: "openingRush" }, { at: at + 230, sound: "openingCardFlip" }, ...(line.kind === "coins" ? [{ at: at + 260, sound: "openingCoins" as const }] : [])];
    }),
    { at: last + LAST.turn + LAST.show, run: onDone },
  ];
  const now = useTimeline(cues, started);
  const step = now < T.deal ? -1 : Math.min(n - 1, Math.floor((now - T.deal) / T.every));
  const torn = now >= T.rip;
  const out = now >= T.out;
  const best = now >= last + LAST.turn;

  const cw = Math.min(w * 0.66, h * 0.36, 330);
  const ch = cw * 1.42;
  const centre = { x: w / 2 - cw / 2, y: h * 0.41 - ch / 2 };
  const slotW = Math.min(104, (w - 24 - (n - 2) * 8) / (n - 1));
  const slot = (i: number) => ({ x: w / 2 + (i - (n - 2) / 2) * (slotW + 8) - cw / 2, y: h * 0.86 - ch / 2, scale: slotW / cw });
  const pw = Math.min(w * 0.62, h * 0.38);
  const color = step >= 0 ? colorOf(entries[step]!.line) : (look ?? TIER_COLOR[tier]).main;
  const { fill, edge } = backdropOf(color);
  const lit = step >= 0 && (step < n - 1 || best);

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ backgroundColor: ROOM }} data-reveal-step={step >= 0 ? slugOf(entries[step]!.line) : undefined}>
      {Array.from({ length: 9 }, (_, i) => <span key={i} className="absolute inset-y-[-20%] w-[9%] -skew-x-12 bg-white/[0.025]" style={{ left: `${i * 14 - 8}%` }} aria-hidden />)}
      {lit && (
        <motion.div key={step} className="absolute inset-x-[-10%] top-[24%] h-[34%]" style={{ backgroundColor: fill, borderBlock: edge ? `10px solid ${edge}` : undefined, skewY: -5, originX: step % 2 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.3, delay: best ? 0 : 0.2, ease: SETTLE }} aria-hidden />
      )}

      {entries.map((entry, i) => {
        const focus = i === step;
        const done = i < step;
        const mid = i - (n - 1) / 2;
        const isLast = i === n - 1;
        const up = done || (focus && (!isLast || best));
        const inside = { x: centre.x, y: centre.y + ch * 0.1, scale: 0.62, rotate: 0 };
        const fan = { x: centre.x + mid * cw * 0.2, y: centre.y + Math.abs(mid) * 12 + h * 0.03, scale: 0.72, rotate: mid * 9 };
        const suspense = focus && isLast && !best;
        return (
          <motion.div key={slugOf(entry.line)} className="absolute left-0 top-0 [perspective:1100px]" style={{ width: cw, height: ch, zIndex: focus ? 60 : done ? 40 + i : 30 - i }} initial={inside}
            animate={done ? { ...slot(i), rotate: 0 } : focus ? { ...centre, scale: suspense ? [0.8, 1.02, 1.12] : isLast ? [1.12, 1.24, 1.08] : 1, rotate: suspense ? [0, -2, 2, -3, 3, -4, 4, -5, 5, 0] : 0 } : out ? fan : inside}
            transition={suspense ? { duration: LAST.turn / 1000 } : focus ? { duration: 0.42, ease: SETTLE } : { type: "spring", stiffness: 210, damping: 21 }}>
            <motion.div className="relative size-full [transform-style:preserve-3d]" initial={false} animate={{ rotateY: up ? 0 : 180 }} transition={{ duration: isLast ? 0.4 : 0.36, delay: up && !isLast && focus ? 0.12 : 0, ease: SETTLE }}>
              <CardFront entry={entry} live={focus && up} />
              <CardBack tier={tier} />
            </motion.div>
            {best && isLast && <div className="absolute left-1/2 top-1/2"><Shards color={color} /></div>}
          </motion.div>
        );
      })}
      {best && <motion.div className="pointer-events-none absolute inset-0 z-[70] bg-white" initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.4 }} />}

      <motion.div className="absolute" style={{ width: pw, height: pw * 1.45, left: w / 2 - pw / 2, top: h * 0.44 - pw * 0.725, zIndex: 50 }}
        animate={out ? { y: h, rotate: -14 } : now >= 0 && !torn ? { rotate: [0, -5, 5, -6, 6, -3, 0], scale: [1, 1.04, 1.06] } : torn ? { rotate: 0, scale: [1.06, 1.12, 1] } : still ? { rotate: 0 } : { rotate: [-1.5, 1.5, -1.5], y: [0, -8, 0] }}
        transition={out ? { duration: 0.42, ease: [0.5, 0, 0.9, 0.5] } : now >= 0 ? { duration: 0.4 } : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }}>
        <Pack tier={tier} name={name} entries={bought} torn={torn} idle={!started && !still} />
      </motion.div>
    </div>
  );
}

function CardFront({ entry, live }: { entry: RevealEntry; live: boolean }) {
  const { t } = useLocale();
  const { name, kind } = useLineText()(entry.line);
  const { fill, edge } = backdropOf(colorOf(entry.line));
  // What the set says, not how much of it there is; the faces are their own picture.
  const bubbles = entry.line.kind === "emoteSet" ? EMOTE_SETS[entry.line.itemId].filter(isEmoteLine).slice(0, 3) : [];
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[7%] border-[6px] [backface-visibility:hidden]" style={{ backgroundColor: "#101B3A", borderColor: edge ?? "#FFFFFF" }}>
      <div className="relative min-h-0 flex-1 overflow-hidden" style={{ backgroundColor: fill }}>
        <span className="absolute inset-y-[-10%] left-[58%] w-[22%] -skew-x-12 bg-white/15" />
        <div className="absolute inset-2 grid place-items-center">{live && entry.line.kind !== "coins" && !isToxicLine(entry.line) ? <LinePreview line={entry.line} /> : <LineIcon line={entry.line} size={150} />}</div>
        {/* (A canvas of its own for a card that is up for a second would come too late: the recorded clip.) */}
        {isToxicLine(entry.line) && entry.line.kind !== "emoteSet" && entry.line.kind !== "coins" && <ToxicClip id={entry.line.itemId} play={live} className="absolute inset-0" />}
        {bubbles.length > 0 && (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-toxic-deep" aria-hidden>
            {bubbles.map((bubble, n) => (
              <motion.span key={bubble} className={cn("block", n % 2 === 0 ? "-translate-x-2" : "translate-x-2")} initial={false} animate={{ scale: live ? 1 : 0.6, rotate: n % 2 === 0 ? -3 : 3 }} transition={{ type: "spring", stiffness: 420, damping: 15, delay: live ? 0.25 + n * 0.16 : 0 }}>
                <EmoteBubble kind={bubble} size={128} compact />
              </motion.span>
            ))}
          </span>
        )}
      </div>
      <div className="flex min-h-[27%] flex-col items-center justify-center gap-1.5 px-2 py-2 text-center">
        <span className="line-clamp-2 text-[19px] font-extrabold leading-tight">{name}</span>
        {entry.line.kind !== "coins" && <span className="flex flex-wrap items-center justify-center gap-1.5 text-[12px] font-medium text-white/75">{kind}{!entry.line.unrated && <RarityChip rarity={entry.line.rarity} />}</span>}
        {entry.convertedTo !== undefined && <OwnedChip text={t("store.rm.owned", { count: entry.convertedTo.toLocaleString() })} />}
      </div>
    </div>
  );
}

function CardBack({ tier }: { tier: ChestTier }) {
  const look = usePackLook(tier);
  const { main, deep } = look ?? FOIL[tier];
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[7%] border-[6px] border-white [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ backgroundColor: deep }}>
      {[0, 1, 2, 3].map((i) => <span key={i} className="absolute inset-y-[-10%] w-[5%] -skew-x-12" style={{ left: `${i * 28 + 4}%`, backgroundColor: main }} />)}
      {/* eslint-disable-next-line @next/next/no-img-element -- the small logo mark. */}
      <img src="/assets/brand/quizball-icon-512.png" alt="" draggable={false} className="absolute left-1/2 top-1/2 w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-[22%]" />
    </div>
  );
}

function Pack({ tier, name, entries, torn, idle }: { tier: ChestTier; name: string; entries: RevealEntry[]; torn: boolean; idle: boolean }) {
  const look = { tier, name, lines: entries.map((entry) => entry.line) };
  return (
    <div className="relative size-full" aria-hidden data-pack={torn ? "torn" : "shut"}>
      <PackFront {...look} style={{ clipPath: torn ? PACK_BODY : undefined }}>
        {idle && <motion.span className="absolute inset-y-[-10%] w-[18%] -skew-x-12 bg-white/45" initial={{ left: "-40%" }} animate={{ left: ["-40%", "140%"] }} transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 1.5, ease: "easeInOut" }} />}
      </PackFront>
      <motion.div className="absolute inset-0" style={{ originX: 1, originY: 0 }} initial={false} animate={torn ? { x: "60%", y: "-55%", rotate: 48, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }} transition={{ duration: 0.42, ease: [0.3, 0, 0.7, 0.4], opacity: { delay: 0.3, duration: 0.12 } }}>
        <PackFront {...look} style={{ clipPath: PACK_SEAL }} />
      </motion.div>
    </div>
  );
}
