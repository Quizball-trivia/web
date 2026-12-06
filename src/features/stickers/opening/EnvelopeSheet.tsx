"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Megaphone } from "lucide-react";

import type { PackSticker } from "./fixtures";
import { EASE_OUT, PackCard, isWide, useBeats, type PlayProps, type Size } from "./shared";

const T = { shut: 450, open: 650, pull: 950, every: 600 };
const PULL_S = 0.8;
const arrive = (i: number) => T.pull + i * T.every + PULL_S * 1000;

function envelopeOf(size: Size) {
  const w = Math.round(Math.min(size.w * 0.62, isWide(size) ? 300 : 240));
  const h = Math.round(w * 0.6);
  return { x: (size.w - w) / 2, y: size.h - (isWide(size) ? 48 : 40) - h, w, h, flap: Math.round(h * 0.52) };
}

/**
 * D. Team-sheet envelope: the match official's envelope comes up, the seal breaks and the flap opens, then the stickers
 * are pulled out one at a time like a team sheet being read, each announced as it turns over.
 */
export function EnvelopeSheet({ pack, size, slots, onDone }: PlayProps) {
  const n = pack.length;
  const marks = useMemo(() => [T.shut, T.open, ...pack.flatMap((_, i) => [T.pull + i * T.every, arrive(i)])], [pack]);
  const now = useBeats(marks, arrive(n - 1) + 1100, onDone);
  const env = envelopeOf(size);
  const read = pack.reduce((last, _, i) => (now >= arrive(i) ? i : last), -1);

  return (
    <>
      <EnvelopeParts size={size} live now={now} />
      {pack.map((s, i) => {
        if (now < T.pull + i * T.every) return null;
        const slot = slots[i]!;
        const inX = env.x + (env.w - slot.w) / 2;
        const inY = env.y + 6 - slot.h * 0.075;
        return (
          <PackCard
            key={s.code + s.finish}
            s={s}
            slot={slot}
            initial={{ x: inX, y: inY, scale: 0.85, rotate: 0, opacity: 1 }}
            animate={{ x: [inX, inX, slot.x], y: [inY, env.y - slot.h * 0.98, slot.y], scale: [0.85, 1, 1], rotate: [0, (i % 2 ? 3 : -3), 0], opacity: 1 }}
            transition={{ duration: PULL_S, times: [0, 0.42, 1], ease: ["easeOut", [0.3, 0.7, 0.2, 1]] }}
            faceUp={now >= arrive(i)}
            z={2}
          />
        );
      })}
      <Announcer size={size}>
        {read >= 0 ? <Call key={read} no={read + 1} s={pack[read]!} /> : <span key="wait" className="text-white/45">Match official · Team sheet</span>}
      </Announcer>
    </>
  );
}

/** The opened, empty envelope under the final spread. */
export function EnvelopeScene({ size, pack }: { size: Size; pack: PackSticker[] }) {
  return (
    <>
      <EnvelopeParts size={size} live={false} now={Infinity} />
      <Announcer size={size}>
        <span key="read" className="text-white/55">Sheet read · {pack.length} stickers</span>
      </Announcer>
    </>
  );
}

function Call({ no, s }: { no: number; s: PackSticker }) {
  return (
    <motion.span className="inline-flex items-center gap-2" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.22 }}>
      <span className="text-white/45">No. {no}</span>
      <span className="font-extrabold text-white">{s.code}</span>
      <span className="truncate text-white/80">{s.finish === "extra" ? "Extra · Gold" : s.name}</span>
      <span className={s.isNew ? "text-brand-yellow" : "text-white/45"}>{s.isNew ? "New" : "Spare"}</span>
    </motion.span>
  );
}

function Announcer({ size, children }: { size: Size; children: ReactNode }) {
  return (
    <div className="absolute inset-x-0 flex items-center justify-center gap-2 font-poppins text-[12px] font-semibold uppercase tracking-[0.08em]" style={{ top: size.h - (isWide(size) ? 36 : 30), height: 22, zIndex: 40 }}>
      <Megaphone className="size-3.5 shrink-0 text-white/45" aria-hidden />
      <span className="relative flex h-full items-center overflow-hidden whitespace-nowrap" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>{children}</AnimatePresence>
      </span>
    </div>
  );
}

const KRAFT = "#E3C48F";

function EnvelopeParts({ size, live, now }: { size: Size; live: boolean; now: number }) {
  const env = envelopeOf(size);
  const box = (y: number, h: number, z: number): CSSProperties => ({ position: "absolute", left: env.x, top: y, width: env.w, height: h, zIndex: z });
  const enter = live ? { y: 50, opacity: 0 } : false;
  const shown = { y: 0, opacity: 1 };
  const rise = { duration: 0.4, ease: EASE_OUT };
  const opening = now >= T.open;

  return (
    <>
      {opening && (
        <motion.div style={{ ...box(env.y - env.flap, env.flap, 0), clipPath: "polygon(0 100%, 50% 0, 100% 100%)", background: "#C89D60", originY: 1, transformPerspective: 700 }}
          initial={live ? { rotateX: 90 } : false} animate={{ rotateX: 0 }} transition={{ duration: 0.22, ease: EASE_OUT }} aria-hidden />
      )}
      <motion.div style={{ ...box(env.y, env.h, 1), background: "#A57C45", borderRadius: "0 0 6px 6px" }} initial={enter} animate={shown} transition={rise} aria-hidden />
      <motion.div style={{ ...box(env.y, env.h, 3), background: KRAFT, borderRadius: "0 0 6px 6px", overflow: "hidden" }} initial={enter} animate={shown} transition={rise} aria-hidden>
        <div className="absolute inset-0" style={{ background: "#DCBB84", clipPath: "polygon(0 0, 50% 58%, 0 100%)" }} />
        <div className="absolute inset-0" style={{ background: "#D6B47B", clipPath: "polygon(100% 0, 50% 58%, 100% 100%)" }} />
        <div className="absolute inset-0" style={{ background: "#E8CB98", clipPath: "polygon(0 100%, 50% 46%, 100% 100%)" }} />
        <div className="absolute inset-x-0 bottom-[12%] flex flex-col items-center gap-1">
          <span className="-rotate-3 rounded-[4px] border-2 border-[#C8312E] px-2 py-0.5 font-poppins text-[12px] font-extrabold uppercase leading-none tracking-[0.14em] text-[#C8312E]">Team sheet</span>
          <span className="font-poppins text-[8px] font-bold uppercase tracking-[0.18em] text-[#6B4F25]">Match official · Season 3</span>
        </div>
      </motion.div>
      {!opening && (
        <motion.div style={{ ...box(env.y, env.flap + 8, 4) }} initial={enter} animate={shown} transition={rise} aria-hidden>
          <motion.div className="relative size-full" style={{ originY: 0, transformPerspective: 700 }} initial={false}
            animate={now >= T.shut ? { rotateX: -90 } : { rotateX: 0 }} transition={{ duration: 0.2, ease: [0.4, 0, 1, 1] }}>
            <div className="absolute inset-0" style={{ background: "#D2AC72", clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
            <div className="absolute bottom-[2px] left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-[#C8312E] font-poppins text-[11px] font-extrabold text-white">S3</div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
