"use client";

/* eslint-disable @next/next/no-img-element -- Fixed local sprites (ball, helpline badges) inside a scaled stage. */

import { memo, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Trophy } from "lucide-react";

import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { CLASSIC_CELEBRATION } from "@/features/zone-match/zoneMatch.celebrations";
import {
  FULL_GROUND,
  FULL_H,
  FULL_W,
  GROUND_Y,
  STAND,
  bootPoint,
  crouchPose,
  idlePose,
  mixPose,
  reachArm,
  strikePose,
  type FullBodyPose,
} from "@/features/zone-match/zoneMatch.fullBody";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { Presence, useSnippetFrame } from "./snippetFrame";

/*
 * Quiz Match on the 320×200 snippet stage: the night stadium, the two full-body cut-outs face to face, the attack's
 * category, a question with the three helplines of the loadout (the 50/50 played), the pitch zones with the ball on their
 * side (a duel won from there is a goal), the shot and a celebration. One rAF loop (~30 fps, only while on screen) poses the
 * figures and moves the ball with transforms; React re-renders only on the dozen beats below.
 * The question is invented — quiz content never goes in code.
 */

const LOOP = 10;
const T = { banner: 0.3, card: 0.8, tap: 2.1, cut: 2.4, pick: 3.3, reveal: 3.9, out: 4.7, shot: 4.9, net: 6.25, goal: 6.3, cheer: 6.5, calm: 7.9, fade: 9.6 };
const STRIKE_CONTACT = 0.8;
const CONTACT = T.shot + STRIKE_CONTACT;
const BEATS = [0, T.banner, T.card, T.tap, T.cut, T.pick, T.reveal, T.out, T.goal, T.calm] as const;
const B = { idle: 0, banner: 1, card: 2, tap: 3, cut: 4, pick: 5, reveal: 6, out: 7, goal: 8, calm: 9 } as const;
/** Reduced motion: the reveal, held. */
const STILL_BEAT = B.reveal;
/** The Play page's snapshot: the reveal (seconds into the loop): question, 50/50, right answer, the rival's miss, score. */
export const QUIZ_MATCH_SNAPSHOT_T = 4.2;
const beatAt = (t: number) => {
  let b = 0;
  while (b + 1 < BEATS.length && t >= BEATS[b + 1]) b += 1;
  return b;
};

const YOU: AvatarCustomization = { skin: "skin_male_white", jersey: "jersey_green", hair: "hair_boy_basic" };
const RIVAL: AvatarCustomization = { skin: "skin_male_dark", jersey: "jersey_red", hair: "hair_boy_basic" };

const OPTIONS = ["1998", "2003", "2007", "2011"];
const RIGHT = 1;
const RIVAL_PICK = 2;
const CUT = [0, 3];

/* Stage-only colours (the stylised night stadium and its signage), not brand palette. */
const STAGE = { gridLine: "rgb(42 74 138 / 0.5)", windowFrame: "#1a2340", windowLit: "#f4faff", ticker: "#ff7a1a", trophyInk: "#0b1638", youTagInk: "#0b1020", rivalTag: "#080c1c" } as const;

/* Stage geometry (px). */
const GROUND = 191;
const FIG_H = 116;
const FIG_W = (FIG_H * FULL_W) / FULL_H;
const FIG_TOP = GROUND - FIG_H * FULL_GROUND;
const YOU_X = 52;
const RIVAL_X = 268;
const artX = (cx: number, x: number) => cx - FIG_W / 2 + (x / FULL_W) * FIG_W;
const artY = (y: number) => FIG_TOP + (y / FULL_H) * FIG_H;
const BALL = 12;
/** The ball waits where the shot's boot meets it. */
const BALL_REST: [number, number] = (() => {
  const [toe] = bootPoint(strikePose(STRIKE_CONTACT), "R", 84, 15);
  return [artX(YOU_X, toe) + BALL / 2 - 1, artY(GROUND_Y) - BALL / 2];
})();
const GOAL = { x: 158, w: 58, top: 39, line: 66 };
const NET_SPOT: [number, number] = [GOAL.x + GOAL.w * 0.68, GOAL.top + 9];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Hands on the head (the rival, after the goal). */
const HEAD_IN_HANDS = { L: reachArm("L", 176, 118, 160, "flat"), R: reachArm("R", 320, 118, -160, "flat") };
const SLUMP: FullBodyPose = { ...crouchPose(0.22), lean: 9 };

function youPose(t: number): { body: FullBodyPose; lift: number; spin: number } {
  if (t < T.shot - 0.3) return { body: idlePose(t), lift: 0, spin: 0 };
  if (t < T.shot) return { body: mixPose(idlePose(t), STAND, smooth((t - (T.shot - 0.3)) / 0.3)), lift: 0, spin: 0 };
  if (t < T.cheer) return { body: strikePose(t - T.shot), lift: 0, spin: 0 };
  const c = t - T.cheer;
  if (c < CLASSIC_CELEBRATION.length) {
    const f = CLASSIC_CELEBRATION.frame(c);
    return { body: f.body, lift: f.lift, spin: f.spin };
  }
  return { body: idlePose(t), lift: 0, spin: 0 };
}

function rivalPose(t: number): FullBodyPose {
  const idle = idlePose(t, 1.7);
  if (t < T.goal) return idle;
  const k = Math.min(smooth((t - T.goal) / 0.35), smooth((T.fade - t) / 0.3));
  const body = mixPose(idle, SLUMP, k);
  return k > 0.15 ? { ...body, arms: HEAD_IN_HANDS } : body;
}

/** The ball: resting, in flight (a lob into the far net, shrinking with distance), then dropping in the net. */
function ballAt(t: number): { x: number; y: number; s: number; rot: number; shadowY: number; shadow: number } {
  const [x0, y0] = BALL_REST;
  if (t < CONTACT) return { x: x0, y: y0, s: 1, rot: 0, shadowY: y0 + BALL / 2, shadow: 1 };
  const [gx, gy] = NET_SPOT;
  if (t < T.net) {
    const u = (t - CONTACT) / (T.net - CONTACT);
    const e = 1 - (1 - u) ** 1.6;
    const ground = lerp(y0 + BALL / 2, GOAL.line, e);
    return { x: lerp(x0, gx, e), y: lerp(y0, gy, e) - 30 * Math.sin(Math.PI * u), s: lerp(1, 0.45, e), rot: 900 * u, shadowY: ground, shadow: lerp(1, 0.4, e) };
  }
  const d = smooth((t - T.net) / 0.35);
  return { x: gx + 2 * d, y: gy + 13 * d, s: 0.45, rot: 900 + 60 * d, shadowY: GOAL.line, shadow: 0.4 };
}

const Cutout = memo(function Cutout({ customization, seed, mirror, onEls, movingArms }: { customization: AvatarCustomization; seed: number; mirror?: boolean; onEls: (els: FullBodyEls) => void; movingArms?: "auto" }) {
  return (
    <div style={{ transform: mirror ? "scaleX(-1)" : undefined }}>
      <AvatarFullBody customization={customization} seed={seed} onEls={onEls} movingArms={movingArms} style={{ width: FIG_W }} />
    </div>
  );
});

const CROWD = [
  "radial-gradient(circle at 2px 2px, #F2C29A 1.15px, transparent 1.6px)",
  "radial-gradient(circle at 5px 5px, #E04242 1.1px, transparent 1.6px)",
  "radial-gradient(circle at 1px 6px, #1CB0F6 1px, transparent 1.5px)",
  "radial-gradient(circle at 6px 1px, #FFE500 0.9px, transparent 1.4px)",
  "radial-gradient(circle at 4px 3px, #C27A4A 1.1px, transparent 1.6px)",
].join(", ");
const CROWD_SIZE = "8px 7px, 11px 8px, 9px 9px, 13px 7px, 7px 10px";
const FLASHES: [number, number, number][] = [[22, 20, 0], [74, 33, 0.25], [118, 18, 0.5], [205, 28, 0.15], [252, 17, 0.4], [296, 34, 0.65], [150, 40, 0.8]];
/** Horizontal mowing bands, closer together towards the far end. */
const BANDS = [GOAL.line, 74, 85, 99, 117, 140, 168, 200];

function Stadium({ cheering }: { cheering: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #060B1C 0%, #0B1638 30%, #0E1B3F 100%)" }} />
      {[40, 280].map((x) => (
        <div key={x} className="absolute" style={{ left: x - 90, top: -70, width: 180, height: 150, background: "radial-gradient(closest-side, rgba(210,230,255,0.5), rgba(120,170,255,0.12) 55%, transparent)" }} />
      ))}
      <motion.div className="absolute inset-x-0" style={{ top: 13, height: 44, backgroundImage: CROWD, backgroundSize: CROWD_SIZE, opacity: 0.85 }}
        animate={cheering ? { y: [0, -1.5, 0] } : { y: 0 }} transition={cheering ? { duration: 0.32, repeat: Infinity } : { duration: 0.2 }} />
      <div className="absolute inset-x-0" style={{ top: 12, height: 46, background: "linear-gradient(180deg, rgba(6,11,28,0.85), rgba(6,11,28,0.15) 45%, rgba(6,11,28,0.35))" }} />
      {[24, 37, 49].map((y) => <div key={y} className="absolute inset-x-0 h-px" style={{ top: y, backgroundColor: STAGE.gridLine }} />)}
      {cheering && FLASHES.map(([x, y, d]) => (
        <motion.span key={x} className="absolute size-[3px] rounded-full bg-white" style={{ left: x, top: y, boxShadow: "0 0 5px 2px rgba(255,255,255,0.8)" }}
          initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.3, delay: d, repeat: Infinity, repeatDelay: 0.6 }} />
      ))}
      {[[8, 6], [264, 6]].map(([x, y]) => (
        <div key={x} className="absolute grid grid-cols-4 gap-[2px] rounded-[2px] p-[2px]" style={{ left: x, top: y, backgroundColor: STAGE.windowFrame }}>
          {Array.from({ length: 8 }, (_, i) => <span key={i} className="size-[5px] rounded-[1px] shadow-[0_0_6px_2px_rgba(220,235,255,0.9)]" style={{ backgroundColor: STAGE.windowLit }} />)}
        </div>
      ))}
      <div className="absolute inset-x-0 flex items-center overflow-hidden whitespace-nowrap text-[5.5px] font-black uppercase italic tracking-wide text-white" style={{ top: 57, height: 9, backgroundColor: STAGE.ticker }}>
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="px-[7px]">quizball</span>)}
      </div>
      <svg className="absolute inset-0 size-full" viewBox="0 0 320 200" aria-hidden>
        {BANDS.slice(0, -1).map((y, i) => <rect key={y} x={0} y={y} width={320} height={BANDS[i + 1] - y} fill={i % 2 ? "#2B9412" : "#33A417"} />)}
        <rect x={0} y={GOAL.line} width={320} height={200 - GOAL.line} fill="url(#qm-vignette)" />
        <defs>
          <radialGradient id="qm-vignette" cx="0.5" cy="0.15" r="0.9">
            <stop offset="0.35" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.45" />
          </radialGradient>
        </defs>
        <g fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1">
          <line x1={0} y1={GOAL.line} x2={320} y2={GOAL.line} />
          <path d={`M126 ${GOAL.line} L112 96 H262 L248 ${GOAL.line}`} />
          <path d={`M164 ${GOAL.line} L161 74 H213 L210 ${GOAL.line}`} />
        </g>
        <circle cx={187} cy={86} r={1.2} fill="rgba(255,255,255,0.8)" />
      </svg>
    </div>
  );
}

function Goal({ net }: { net: React.Ref<SVGGElement> }) {
  const { x, w, top, line } = GOAL;
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 320 200" aria-hidden>
      <g ref={net} style={{ transformOrigin: `${x + w / 2}px ${top + 10}px` }}>
        <path d={`M${x + 4} ${top + 5} H${x + w - 4} L${x + w} ${line} H${x} Z`} fill="rgba(255,255,255,0.08)" />
        <g stroke="rgba(255,255,255,0.32)" strokeWidth="0.6">
          {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} x1={x + 4 + ((w - 8) * (i + 1)) / 10} y1={top + 5} x2={x + (w * (i + 1)) / 10} y2={line} />)}
          {Array.from({ length: 5 }, (_, i) => {
            const y = top + 5 + ((line - top - 5) * (i + 1)) / 6;
            const inset = 4 * (1 - (y - top - 5) / (line - top - 5));
            return <line key={`h${i}`} x1={x + inset} y1={y} x2={x + w - inset} y2={y} />;
          })}
        </g>
      </g>
      <path d={`M${x} ${line} V${top} H${x + w} V${line}`} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

function Hud({ score }: { score: number }) {
  return (
    <div className="absolute inset-x-0 top-0 z-30 flex justify-center pt-1.5" style={{ background: "linear-gradient(180deg, rgba(4,8,20,0.85), transparent)" }}>
      {/* The match HUD: your score, round + the blue answer clock, their score. */}
      <div className="flex items-end gap-2">
        <motion.span key={score} initial={score ? { scale: 1.7, color: "#FFE500" } : false} animate={{ scale: 1, color: "#fff" }}
          transition={{ type: "spring", stiffness: 420, damping: 18, color: { duration: 0.9 } }}
          className="text-[17px] font-black tabular-nums leading-[20px]">{score}</motion.span>
        <span className="flex flex-col items-center">
          <span className="text-[6px] font-black uppercase tracking-[0.1em] text-white/85">Round 3/10</span>
          <span className="mt-[1px] rounded-full bg-brand-blue px-2 text-[11px] font-black tabular-nums leading-[16px] text-white">07</span>
        </span>
        <span className="text-[17px] font-black tabular-nums leading-[20px] text-white">0</span>
      </div>
    </div>
  );
}

/** Each side's name over its player, with the attacks it has left (the corners stay free for the card's badges). */
function NameTag({ x, name, color, left, hidden = false }: { x: number; name: string; color: string; left: number; hidden?: boolean }) {
  return (
    <motion.div animate={{ opacity: hidden ? 0 : 1 }} transition={{ duration: 0.2 }} className="absolute z-[12] flex -translate-x-1/2 flex-col items-center gap-[2px] rounded-full bg-black/60 px-1.5 pb-[2px] pt-px leading-none" style={{ left: x, top: 55, boxShadow: `inset 0 0 0 1px ${color}` }}>
      <span className="text-[8px] font-black uppercase text-white">{name}</span>
      <span className="flex gap-[2px]">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="size-[3.5px] rounded-full" style={{ background: i < 5 - left ? "rgba(255,255,255,0.25)" : color }} />)}</span>
    </motion.div>
  );
}

function Banner() {
  return (
    <motion.div className="absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-[7px] bg-brand-blue py-[3px] pl-1 pr-3 shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
      style={{ top: 42 }}
      initial={{ y: -14, opacity: 0, scale: 0.85 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ type: "spring", stiffness: 480, damping: 26 }}>
      <span className="grid size-[15px] place-items-center rounded-full bg-white"><Trophy className="size-[9px]" style={{ color: STAGE.trophyInk }} strokeWidth={2.6} /></span>
      <span className="leading-none">
        <span className="block text-[5.5px] font-bold uppercase tracking-[0.12em] text-white/80">Your attack · category</span>
        <span className="block text-[10.5px] font-black uppercase text-white">World Cup</span>
      </span>
    </motion.div>
  );
}

function Answer({ text, i, beat }: { text: string; i: number; beat: number }) {
  const cut = beat >= B.cut && CUT.includes(i);
  const mine = beat >= B.pick && i === RIGHT;
  const right = beat >= B.reveal && i === RIGHT;
  const theirs = beat >= B.reveal && i === RIVAL_PICK;
  return (
    <motion.div animate={{ opacity: cut ? 0.28 : 1, scale: cut ? 0.94 : 1, backgroundColor: right ? "#38B60E" : theirs ? "rgba(224,66,66,0.85)" : mine ? "rgba(255,229,0,0.2)" : "rgba(255,255,255,0.05)" }}
      transition={{ duration: 0.25 }}
      className={cn("relative flex h-[27px] items-center justify-center rounded-[8px] border-[1.5px] text-[11.5px] font-black text-white", right || theirs ? "border-transparent" : "border-brand-yellow/80")}>
      {text}
      {cut && <motion.span className="absolute inset-x-[10%] top-1/2 h-[2.5px] origin-left -rotate-[10deg] rounded-full bg-brand-red-soft" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.3, delay: 0.1 }} />}
      {mine && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-[5px] left-1 rounded-full bg-white px-1 text-[6px] font-black uppercase leading-[9px]" style={{ color: STAGE.youTagInk }}>You{right ? " ✓" : ""}</motion.span>}
      {theirs && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-[5px] right-1 rounded-full px-1 text-[6px] font-black uppercase leading-[9px] text-white ring-1 ring-white/50" style={{ backgroundColor: STAGE.rivalTag }}>Rival ✗</motion.span>}
    </motion.div>
  );
}

function QuestionCard({ beat, still }: { beat: number; still: boolean }) {
  const timerTo = beat >= B.pick ? 0.62 : 1;
  return (
    <motion.div className="absolute z-20 flex flex-col gap-[5px] rounded-[12px] bg-store-card/[0.93] p-[7px] shadow-[0_8px_24px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
      style={{ left: 92, width: 136, top: 62, transformPerspective: 500 }}
      initial={still ? false : { rotateX: -80, opacity: 0, y: 10 }} animate={{ rotateX: 0, opacity: 1, y: 0 }} exit={{ rotateX: 75, opacity: 0, y: 8 }} transition={{ duration: 0.32, ease: "easeOut" }}>
      <p className="text-center text-[9.5px] font-semibold leading-[1.22] text-white">Which year did Kowal lift the Lantern Cup?</p>
      <div className="h-[3px] overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full origin-left rounded-full bg-brand-cyan" initial={still ? false : { scaleX: 1 }} animate={{ scaleX: still ? 0.62 : timerTo }} transition={{ duration: beat >= B.pick ? 0.4 : 2.6, ease: "linear" }} />
      </div>
      <div className="grid grid-cols-2 gap-[5px] pt-[2px]">
        {OPTIONS.map((o, i) => <Answer key={o} text={o} i={i} beat={beat} />)}
      </div>
      <div className="flex items-center justify-center gap-1.5 border-t border-white/10 pt-[5px]">
        <span className="text-[6px] font-bold uppercase tracking-[0.12em] text-white/45">Helplines</span>
        <span className={cn("relative flex h-[17px] items-center gap-[3px] rounded-full border-[1.5px] pl-[1px] pr-1.5 text-[8px] font-black uppercase text-white transition-opacity",
          beat >= B.cut ? "border-white/15 opacity-45" : "border-brand-yellow/70 bg-white/[0.06]")}>
          <img src="/assets/helplines/fifty.webp" alt="" className="size-[13px]" draggable={false} />50/50
          {beat === B.tap && (
            <>
              <motion.span className="absolute inset-0 rounded-full ring-2 ring-brand-yellow" initial={{ scale: 1, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.3, repeat: 1 }} />
              <motion.span className="absolute left-1/2 top-1/2 size-[11px] rounded-full bg-white/85 shadow" initial={{ x: 14, y: 16, opacity: 0 }} animate={{ x: -2, y: -2, opacity: [0, 1, 1], scale: [1, 1, 0.75] }} transition={{ duration: 0.28 }} />
            </>
          )}
        </span>
        {/* The other two helplines of the loadout, still in hand. */}
        {["fans", "freeze"].map((id) => (
          <span key={id} className="grid size-[17px] place-items-center rounded-full border-[1.5px] border-brand-yellow/70 bg-white/[0.06]">
            <img src={`/assets/helplines/${id}.webp`} alt="" className="size-[13px]" draggable={false} />
          </span>
        ))}
      </div>
    </motion.div>
  );
}

/** The pitch in three zones, the ball on their side: win this duel and it is a goal. */
function Zones({ scored }: { scored: boolean }) {
  return (
    <div className="absolute z-20 flex gap-[2px] rounded-full bg-black/60 p-px" style={{ left: 92, width: 136, top: 31 }} aria-hidden>
      {["Your side", "Centre", "Their side"].map((zone, i) => {
        const on = !scored && i === 2;
        return (
          <span key={zone} className={cn("flex h-[7px] flex-1 items-center justify-center gap-[2px] rounded-full text-[5px] font-black uppercase leading-none tracking-[0.06em]", on ? "bg-brand-yellow text-black" : "text-white/55")}>
            {on && <span className="size-[3.5px] rounded-full bg-black" />}{zone}
          </span>
        );
      })}
    </div>
  );
}

export function QuizMatchClip() {
  const reduce = useReducedMotion();
  const frame = useSnippetFrame();
  const frozen = frame?.frozen ?? false;
  const from = frame?.at ?? 0;
  const [you, setYou] = useState<FullBodyEls | null>(null);
  const [rival, setRival] = useState<FullBodyEls | null>(null);
  const [beat, setBeat] = useState(reduce ? STILL_BEAT : beatAt(from));
  const root = useRef<HTMLDivElement>(null);
  const youFig = useRef<HTMLDivElement>(null);
  const youShadow = useRef<HTMLSpanElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const ballSpin = useRef<HTMLImageElement>(null);
  const ballShadow = useRef<HTMLSpanElement>(null);
  const net = useRef<SVGGElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduce || !you || !rival) return;
    const node = root.current;
    const paint = (t: number) => {
      const y = youPose(t);
      applyFullBodyPose(you, y.body);
      applyFullBodyPose(rival, rivalPose(t));
      if (youFig.current) youFig.current.style.transform = `translateY(${(-y.lift).toFixed(1)}%) rotateY(${y.spin.toFixed(0)}deg)`;
      if (youShadow.current) youShadow.current.style.transform = `translateX(-50%) scale(${(1 - y.lift / 60).toFixed(2)})`;
      const p = ballAt(t);
      if (ball.current) ball.current.style.transform = `translate(${(p.x - BALL / 2).toFixed(1)}px, ${(p.y - BALL / 2).toFixed(1)}px) scale(${p.s.toFixed(3)})`;
      if (ballSpin.current) ballSpin.current.style.transform = `rotate(${p.rot.toFixed(0)}deg)`;
      if (ballShadow.current) ballShadow.current.style.transform = `translate(${(p.x - BALL / 2).toFixed(1)}px, ${(p.shadowY - 2).toFixed(1)}px) scale(${p.shadow.toFixed(2)})`;
      const bulge = Math.sin(Math.PI * clamp01((t - T.net) / 0.4));
      if (net.current) net.current.style.transform = bulge > 0 ? `scale(${(1 + 0.08 * bulge).toFixed(3)}, ${(1 - 0.05 * bulge).toFixed(3)})` : "";
      if (flash.current) flash.current.style.opacity = (0.55 * Math.max(0, 1 - Math.abs(t - T.goal - 0.06) / 0.18)).toFixed(2);
      if (node) node.style.opacity = Math.min(1, t / 0.25, (LOOP - t) / 0.3).toFixed(2);
    };
    // A snapshot: pose the figures once at its moment; nothing keeps running.
    if (frozen) {
      paint(from);
      return;
    }
    let raf = 0;
    let last = 0;
    let shown = -1;
    let visible = true;
    let start = -1;
    const io = typeof IntersectionObserver !== "undefined" && node ? new IntersectionObserver(([e]) => (visible = e.isIntersecting)) : null;
    if (io && node) io.observe(node);
    const tick = (ms: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible || ms - last < 30) return;
      last = ms;
      if (start < 0) start = ms - from * 1000;
      const t = ((ms - start) / 1000) % LOOP;
      const b = beatAt(t);
      if (b !== shown) {
        shown = b;
        setBeat(b);
      }
      paint(t);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, [reduce, you, rival, frozen, from]);

  const still = !!reduce || frozen;
  const shown = reduce ? STILL_BEAT : beat;
  const [bx, by] = BALL_REST;
  return (
    <div ref={root} className="absolute inset-0 overflow-hidden">
      <Stadium cheering={shown >= B.goal} />
      <Goal net={net} />
      <span ref={ballShadow} className="absolute left-0 top-0 z-[5] h-[4px] w-[10px] rounded-[50%] bg-black/40" style={{ transform: `translate(${bx - BALL / 2}px, ${by + BALL / 2 - 2}px)` }} />
      {[YOU_X, RIVAL_X].map((x, i) => (
        <span key={x} ref={i === 0 ? youShadow : undefined} className="absolute z-[5] h-[7px] w-[46px] rounded-[50%] bg-black/35" style={{ left: x, top: GROUND - 4, transform: "translateX(-50%)" }} />
      ))}
      <div className="absolute z-10" style={{ left: RIVAL_X - FIG_W / 2, top: FIG_TOP }}>
        <Cutout customization={RIVAL} seed={3} mirror onEls={setRival} movingArms="auto" />
      </div>
      <div className="absolute z-10" style={{ left: YOU_X - FIG_W / 2, top: FIG_TOP, perspective: 420 }}>
        <div ref={youFig}><Cutout customization={YOU} seed={0} onEls={setYou} /></div>
      </div>
      <div ref={ball} className="absolute left-0 top-0 z-[15]" style={{ width: BALL, height: BALL, transform: `translate(${bx - BALL / 2}px, ${by - BALL / 2}px)` }}>
        <img ref={ballSpin} src="/assets/brand/ball.webp" alt="" className="size-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]" draggable={false} />
      </div>
      <NameTag x={YOU_X} name="You" color="#2FB84A" left={shown >= B.out ? 2 : 3} hidden={shown >= B.goal} />
      <NameTag x={RIVAL_X} name="Rival" color="#FF4B4B" left={3} />
      <Hud score={shown >= B.goal ? 1 : 0} />
      <Zones scored={shown >= B.goal} />
      <Presence>{shown >= B.banner && shown < B.out && <Banner key="banner" />}</Presence>
      <Presence>{shown >= B.card && shown < B.out && <QuestionCard key="card" beat={shown} still={still} />}</Presence>
      <div ref={flash} className="pointer-events-none absolute inset-0 z-30 bg-white" style={{ opacity: 0 }} />
      <Presence>
        {shown === B.goal && (
          <motion.div key="goal" className="pointer-events-none absolute inset-x-0 z-30 flex justify-center" style={{ top: 70 }}
            initial={{ scale: 0.3, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: -4 }} exit={{ opacity: 0, scale: 1.2 }} transition={{ type: "spring", stiffness: 380, damping: 15 }}>
            <span className="text-[40px] font-black uppercase italic leading-none tracking-tight text-brand-yellow" style={{ WebkitTextStroke: "1.5px #0B1638", textShadow: "0 3px 0 #0B1638, 0 0 18px rgba(255,229,0,0.55)" }}>Goal!</span>
          </motion.div>
        )}
      </Presence>
    </div>
  );
}
