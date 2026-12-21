"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { DuelAvatar } from "@/features/duel/DuelAvatar";
import { GRID_WIN_LINE_HOLD_MS } from "@/features/football-grid/winLine";
import { cn } from "@/lib/utils";
import { Pennant } from "../art";
import { lerp, pop, setStyle, smooth, span, useSceneClock, type PlayMode } from "../clock";
import { PLAYERS, RIVAL, YOU } from "../fixtures";
import { celebrationOf, celebrationSignature, tifoSignature } from "../items";
import { celebrationRigFrame, LockerRig } from "../LockerRig";
import { BeatStrip, lightBeat, SceneCard, type SceneProps, type Translation } from "../SceneCard";
import { MoveChip, peakTime, poseMove, useRig } from "./shared";

export const TTT_TRANSLATION: Translation = {
  entrance: "Pennant exchange: while the board builds (3 s count-in) the two captains' pennants, each printed with its owner's tifo, cross inside the board's empty corner cell and stay there. Nothing on the cells: the seat colour is the mark.",
  ball: "Not used: the marks must stay plain on a grid.",
  celebration: "Three in a row: inside the 1.8 s line hold the line is drawn in your colour and your move's mark is stamped at its end. On the result, your square is your winning card, which turns over with you inside doing the move.",
  rival: "Pennants always (they are the two captains). The stamp and the turned card at their setting; Off is the stamp and your still figure on the result square.",
};

const COLS = ["Born 1990s", "Real Brisa", "Left-footed"];
const ROWS = ["Atl. Aurora", "Won a cup", "Wore No. 9"];
const START: Record<number, "you" | "rival"> = { 0: "you", 4: "you", 1: "rival", 6: "rival", 5: "rival" };
const LINE = [0, 4, 8];
const HOLD = GRID_WIN_LINE_HOLD_MS / 1000;

const FULL = { pennants: 0.25, claim: 3.1, line: 3.3, stamp: 4.2, results: 3.3 + HOLD, turn: 3.3 + HOLD + 0.5, move: 3.3 + HOLD + 0.95 };
const SHORT = { pennants: 0.05, claim: 0.75, line: 0.85, stamp: 1.3, results: 0.85 + HOLD * 0.5, turn: 1.85, move: 2.05 };

function TttCard({ i }: { i: number }) {
  const who = i === 8 ? "you" : START[i];
  const name = PLAYERS[(i * 5 + 2) % 16];
  return (
    <div className={cn("relative flex size-full flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 text-center", who === "you" ? "border-[#1CB0F6] bg-[#1CB0F6]/15" : "border-[#FF4B4B] bg-[#FF4B4B]/15")}>
      <span className="flex size-11 items-center justify-center rounded-full bg-white/15 text-[13px] font-black text-white/80 ring-2 ring-white/20">{name.split(" ").map((w) => w[0]).join("")}</span>
      <span className="line-clamp-2 text-[10px] font-bold leading-tight text-white">{name}</span>
    </div>
  );
}

export function TttScene({ items, mode, replay, onReplay }: SceneProps & { onReplay: () => void }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [result, setResult] = useState(false);
  const resultRef = useRef(false);
  const sig = useMemo(() => tifoSignature(items.tifo, YOU.colors), [items.tifo]);
  const rivalSig = useMemo(() => tifoSignature(RIVAL.tifo, RIVAL.colors), []);
  const celebration = celebrationOf(items.celebration);
  const peak = peakTime(celebration);
  const rest = useMemo(() => celebrationRigFrame(celebration.frame(peak)), [celebration, peak]);
  const beatSig = celebrationSignature(items.celebration);
  const mine = useRef<HTMLDivElement>(null);
  const theirs = useRef<HTMLDivElement>(null);
  const claim = useRef<HTMLDivElement>(null);
  const lineEl = useRef<HTMLDivElement>(null);
  const markEl = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLDivElement | null)[]>([]);
  const flipper = useRef<HTMLDivElement>(null);
  const [rig, onRig] = useRig();
  const chip = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLParagraphElement>(null);
  const beats = useRef<(HTMLSpanElement | null)[]>([]);
  const [line, setLine] = useState<{ x: number; y: number; len: number; deg: number } | null>(null);

  /** The winning line from cell 0 to cell 8, measured once laid out. */
  const gridRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const at = (i: number) => {
        const r = el.querySelector<HTMLElement>(`[data-grid-anchor="cell-${i}"]`)?.getBoundingClientRect();
        return r ? { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 } : { x: 0, y: 0 };
      };
      const a = at(LINE[0]);
      const b = at(LINE[2]);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      setLine({ x: a.x - (dx / d) * 22, y: a.y - (dy / d) * 22, len: d + 44, deg: (Math.atan2(dy, dx) * 180) / Math.PI });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const render = (t: number, m: PlayMode) => {
    const S = m === "short" ? SHORT : FULL;
    const off = m === "off";
    const isResult = off || t >= S.results;
    if (isResult !== resultRef.current) {
      resultRef.current = isResult;
      setResult(isResult);
    }
    const label = t < 3 ? `Starts in ${Math.max(1, 3 - Math.floor(t))}` : "Your turn";
    if (count.current && count.current.textContent !== label) count.current.textContent = label;
    // 1 · The pennants cross in the corner cell.
    const a = off ? 1 : pop(span(t, S.pennants, S.pennants + 0.6));
    const b = off ? 1 : pop(span(t, S.pennants + (m === "short" ? 0.05 : 0.35), S.pennants + (m === "short" ? 0.6 : 0.95)));
    setStyle(mine.current, `translateX(${lerp(-20, 0, a).toFixed(1)}px) rotate(${lerp(-50, -14, a).toFixed(1)}deg)`, Math.min(1, a * 2));
    setStyle(theirs.current, `translateX(${lerp(20, 0, b).toFixed(1)}px) rotate(${lerp(50, 14, b).toFixed(1)}deg) scaleX(-1)`, Math.min(1, b * 2));
    // 2 · The claim, the line in your colour, your mark at its end, one beat along the line.
    const c = off ? 1 : span(t, S.claim, S.claim + 0.35);
    setStyle(claim.current, `scale(${lerp(0.4, 1, pop(c)).toFixed(3)})`, c > 0 ? 1 : 0);
    const drawn = off ? 1 : smooth(span(t, S.line, S.line + 0.87));
    setStyle(lineEl.current, `rotate(${line?.deg.toFixed(2) ?? 0}deg) scaleX(${drawn.toFixed(3)})`, drawn > 0 ? 1 : 0);
    const st = off ? 1 : span(t, S.stamp, S.stamp + 0.3);
    setStyle(markEl.current, `scale(${lerp(2, 1, pop(st)).toFixed(3)})`, st > 0 ? 1 : 0);
    LINE.forEach((cell, i) => {
      const u = m === "full" ? span(t, S.stamp + i * 0.1, S.stamp + i * 0.1 + 0.55) : 0;
      const bt = beatSig.beat(u);
      setStyle(cells.current[cell], `translate(${(bt.x * 0.3).toFixed(1)}px, ${(bt.y * 0.35).toFixed(1)}px) rotate(${(bt.rot * 0.2).toFixed(1)}deg) scale(${bt.scale.toFixed(3)})`);
    });
    // 3 · The result: your square turns over and you do the move inside it.
    const turn = off ? 1 : smooth(span(t, S.turn, S.turn + 0.4));
    setStyle(flipper.current, `rotateY(${(180 * turn).toFixed(1)}deg)`);
    setStyle(chip.current, null, turn);
    poseMove(rig.current, celebration, m === "full" ? t - S.move : peak, turn > 0.5);
    lightBeat(beats.current, isResult ? 2 : t < S.claim - 0.1 ? 0 : 1);
  };

  const timing = useMemo(() => ({ full: FULL.move + celebration.length + 0.4, short: SHORT.move + 1.1 }), [celebration]);
  useSceneClock(box, timing, mode, replay, render, FULL.move + peak);

  const Icon = beatSig.icon;
  return (
    <SceneCard game="Tic Tac Toe" tagline="A grid of cards: captains' pennants, the line, the card that turns" translation={TTT_TRANSLATION} onReplay={onReplay} testId="ttt">
      <div ref={setBox} className="absolute inset-0 flex flex-col gap-3 px-3 pt-3">
        <div className="flex items-center gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-2xl bg-[#1CB0F6]/15 px-2 py-1.5 ring-2 ring-[#1CB0F6]">
            <DuelAvatar customization={YOU.look} size="xs" />
            <span className="text-xs font-black">You</span>
          </div>
          <span className="rounded-full bg-brand-blue px-3 py-1 text-sm font-black">{result ? "1 – 0" : "0 – 0"}</span>
          <div className="flex flex-1 items-center justify-end gap-2 rounded-2xl bg-white/[0.05] px-2 py-1.5">
            <span className="truncate text-xs font-black text-white/80">{RIVAL.name}</span>
            <DuelAvatar customization={RIVAL.look} size="xs" />
          </div>
        </div>
        {result ? (
          <div className="flex flex-1 flex-col items-center pt-4">
            <p className="text-3xl font-black uppercase text-brand-yellow" style={{ fontFamily: "'Poppins', sans-serif" }}>You win!</p>
            <p className="text-[12px] font-bold text-white/60">Three in a row · Atl. Aurora diagonal</p>
            <div className="mt-6 flex items-center gap-4">
              <div className="relative size-[136px]" style={{ perspective: 700 }}>
                <div ref={flipper} className="relative size-full" style={{ transformStyle: "preserve-3d" }}>
                  <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}><TttCard i={4} /></div>
                  <div className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-[#1CB0F6] bg-[radial-gradient(circle_at_50%_30%,#1d5a8a,#0a1a2e)]" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
                    <div className="absolute inset-x-0 -bottom-1 mx-auto w-[64%]">
                      <LockerRig customization={YOU.look} ball={items.ball} onRig={onRig} rest={rest} />
                    </div>
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-brand-blue px-3 py-1 text-lg font-black">1 – 0</span>
              <div className="flex size-[96px] items-center justify-center rounded-2xl border-2 border-white/15 bg-white/[0.05]">
                <DuelAvatar customization={RIVAL.look} size="md" />
              </div>
            </div>
            <div ref={chip} className="mt-4" style={{ opacity: 0 }}><MoveChip id={items.celebration} /></div>
          </div>
        ) : (
          <>
            <p ref={count} className="text-center text-[12px] font-black uppercase tracking-wide text-brand-yellow">Starts in 3</p>
            <div ref={gridRef} className="relative grid grid-cols-[62px_repeat(3,minmax(0,1fr))] gap-1.5">
              <div className="relative flex h-[62px] items-end justify-center overflow-hidden rounded-2xl bg-white/[0.03]" aria-label="Captains' pennants">
                <div ref={mine} className="absolute bottom-1 left-2 origin-bottom" style={{ opacity: 0 }}><Pennant sig={sig} size={26} /></div>
                <div ref={theirs} className="absolute bottom-1 right-2 origin-bottom" style={{ opacity: 0 }}><Pennant sig={rivalSig} size={26} /></div>
              </div>
              {COLS.map((c) => (
                <div key={c} className="flex h-[62px] items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFE500] to-[#F5B800] px-1 text-center text-[10px] font-black leading-tight text-black">{c}</div>
              ))}
              {ROWS.map((r, row) => (
                <div key={r} className="contents">
                  <div className="flex h-[104px] items-center justify-center rounded-2xl bg-gradient-to-b from-[#1645FF] to-[#0E2FB8] px-1 text-center text-[10px] font-black leading-tight">{r}</div>
                  {[0, 1, 2].map((col) => {
                    const i = row * 3 + col;
                    return (
                      <div key={i} ref={(el) => { cells.current[i] = el; }} data-grid-anchor={`cell-${i}`} className="relative h-[104px]">
                        {i === 8 ? (
                          <div ref={claim} className="size-full" style={{ opacity: 0 }}><TttCard i={8} /></div>
                        ) : START[i] ? (
                          <TttCard i={i} />
                        ) : (
                          <div className="flex size-full items-center justify-center rounded-2xl border-2 border-white/15 bg-white/[0.03] text-white/30">·</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
              {line && (
                <>
                  <div ref={lineEl} className="pointer-events-none absolute z-10 h-[12px] origin-left rounded-full bg-[#1CB0F6]"
                    style={{ left: line.x, top: line.y - 6, width: line.len, opacity: 0, transform: "scaleX(0)", boxShadow: "0 0 10px rgba(28,176,246,0.8)" }} aria-hidden />
                  <div ref={markEl} className="pointer-events-none absolute z-20 flex size-9 items-center justify-center rounded-full border-[3px] border-black/70 shadow-lg"
                    style={{ left: line.x + Math.cos((line.deg * Math.PI) / 180) * (line.len + 34) - 18, top: line.y + Math.sin((line.deg * Math.PI) / 180) * (line.len + 34) - 18, background: beatSig.accent, opacity: 0 }} aria-hidden>
                    <Icon className="size-5 text-black" strokeWidth={3} />
                  </div>
                </>
              )}
            </div>
          </>
        )}
        <BeatStrip beats={["Count-in · 3 s", `Line hold · ${HOLD} s`, "Result"]} refs={(i) => (el) => { beats.current[i] = el; }} />
      </div>
    </SceneCard>
  );
}
