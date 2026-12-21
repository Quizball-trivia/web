"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { Lives, TenableTower } from "@/features/tenable/TenableTower";
import { emptySlots, type TenableSlot } from "@/features/tenable/tenable.view";
import { Brand, SeatCard } from "@/features/wordgames/ui";
import { lerp, pop, setStyle, smooth, span, useSceneClock, type PlayMode } from "../clock";
import { RIVAL, TENABLE_LIST, TENABLE_ROWS, YOU } from "../fixtures";
import { celebrationOf, tifoColors, tifoGrid, tifoSignature } from "../items";
import { TifoPatch } from "../art";
import { celebrationRigFrame, LockerRig } from "../LockerRig";
import { BeatStrip, lightBeat, SceneCard, type SceneProps, type Translation } from "../SceneCard";
import { BEATS, MoveChip, peakTime, poseMove, useRig } from "./shared";

export const TENABLE_TRANSLATION: Translation = {
  entrance: "Card stunt: in the 3 s count-in of a list you open, the 10 empty rows flip bottom to top into your tifo, like a stand holding up cards, and flip back before the first turn clock.",
  ball: "Not used: there is no ball on a list board.",
  celebration: "Find #10 (the 10-point slot) or clear the list: at list end (5 s, nobody can act) your found rows glow in your colours from the bottom up, your tile on the list-end card lights up and you do your move on it, beside your points.",
  rival: "Both at their Full / Short / Off setting. Off: your tile lit with the move's name, no figure. The list title, rows and scores are never covered.",
};

/** 10 bars from the 13 stand rows (the picture keeps its top and bottom). */
const BAR_ROW = Array.from({ length: 10 }, (_, i) => Math.round((i * 12) / 9));
const COLS = 30;
const MINE = [7, 10];

const FULL = { stuntIn: 0.25, stuntOut: 2.1, listEnd: BEATS.tenableIntro, glow: 3.3, tile: 3.75, figIn: 3.85, move: 4.0 };
const SHORT = { stuntIn: 0.1, stuntOut: 0.7, listEnd: 1.0, glow: 1.05, tile: 1.1, figIn: 1.15, move: 1.15 };

export function TenableScene({ items, mode, replay, onReplay }: SceneProps & { onReplay: () => void }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [rows, setRows] = useState<{ rank: number; top: number; height: number; left: number; width: number }[]>([]);
  const [ended, setEnded] = useState(false);
  const endedRef = useRef(false);
  const strips = useRef<(HTMLDivElement | null)[]>([]);
  const fig = useRef<HTMLDivElement>(null);
  const [rig, onRig] = useRig();
  const beats = useRef<(HTMLSpanElement | null)[]>([]);
  const chip = useRef<HTMLDivElement>(null);
  const tile = useRef<HTMLDivElement>(null);
  const countIn = useRef<HTMLSpanElement>(null);

  const celebration = celebrationOf(items.celebration);
  const peak = peakTime(celebration);
  const rest = useMemo(() => celebrationRigFrame(celebration.frame(peak)), [celebration, peak]);
  const sig = useMemo(() => tifoSignature(items.tifo, YOU.colors), [items.tifo]);
  const [c1] = tifoColors(sig);
  const grid = useMemo(() => tifoGrid(sig, COLS, 13), [sig]);

  // The count-in: an empty tower. The list end: everything revealed, yours green.
  const slots: TenableSlot[] = useMemo(
    () =>
      emptySlots().map((s) => {
        if (!ended) return s;
        const e = TENABLE_ROWS[s.rank - 1];
        const by = s.rank === 4 ? 1 : MINE.includes(s.rank) ? 0 : null;
        return { ...s, name: e.name, detail: e.detail, by, missed: by === null };
      }),
    [ended],
  );

  /** The tower's rows, measured once laid out (callback ref + ResizeObserver). */
  const towerRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      setRows(
        Array.from(el.querySelectorAll<HTMLElement>("[data-tenable-slot]")).map((li) => {
          const r = li.getBoundingClientRect();
          return { rank: Number(li.dataset.tenableSlot), top: r.top - base.top, height: r.height, left: r.left - base.left, width: r.width };
        }),
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const render = (t: number, m: PlayMode) => {
    const S = m === "short" ? SHORT : FULL;
    const off = m === "off";
    const isEnd = off || t >= S.listEnd;
    if (isEnd !== endedRef.current) {
      endedRef.current = isEnd;
      setEnded(isEnd);
    }
    const digit = String(Math.max(1, 3 - Math.floor(t)));
    if (countIn.current && countIn.current.textContent !== digit) countIn.current.textContent = digit;
    strips.current.forEach((el, i) => {
      const rank = i + 1;
      if (!el) return;
      let k = 0;
      let glow = 0;
      if (!off && !isEnd) {
        // 1 · The card stunt over the empty tower.
        const inAt = m === "short" ? S.stuntIn : S.stuntIn + (10 - rank) * 0.07;
        const outAt = m === "short" ? S.stuntOut : S.stuntOut + (rank - 1) * 0.05;
        k = Math.min(smooth(span(t, inAt, inAt + 0.22)), 1 - smooth(span(t, outAt, outAt + 0.2)));
      } else if (MINE.includes(rank)) {
        // 2 · Your found rows glow in your colours, bottom up (an outline: the names stay readable).
        const at = S.glow + (rank === 10 ? 0 : 0.18);
        glow = off ? 0 : Math.min(span(t, at, at + 0.15), 1 - span(t, at + 0.35, at + 0.6));
      }
      el.dataset.mode = isEnd ? "glow" : "stunt";
      setStyle(el, isEnd ? "none" : `scaleY(${k.toFixed(3)})`, isEnd ? glow : k > 0.01 ? 1 : 0);
    });
    const end = m === "short" ? S.move + 1.0 : S.move + celebration.length;
    const lit = off ? 1 : Math.min(smooth(span(t, S.tile, S.tile + 0.25)), 1 - smooth(span(t, end + 0.2, end + 0.5)) * 0.6);
    setStyle(tile.current, null, isEnd ? lit : 0);
    // 3 · The move on your tile.
    const show = off ? 0 : Math.min(smooth(span(t, S.figIn, S.figIn + 0.2)), 1 - smooth(span(t, end, end + 0.3)));
    setStyle(fig.current, `translateY(${lerp(24, 0, pop(span(t, S.figIn, S.figIn + 0.45))).toFixed(1)}px)`, show);
    setStyle(chip.current, null, off ? 1 : show);
    poseMove(rig.current, celebration, m === "short" ? peak : t - S.move, show > 0);
    lightBeat(beats.current, isEnd ? 1 : 0);
  };

  const timing = useMemo(() => ({ full: FULL.move + celebration.length + 0.6, short: SHORT.move + 1.4 }), [celebration]);
  useSceneClock(box, timing, mode, replay, render, FULL.move + peak);

  return (
    <SceneCard game="Tenable" tagline="A list board: the tower is the stand, the list-end card is the stage" translation={TENABLE_TRANSLATION} onReplay={onReplay} testId="tenable">
      <div ref={setBox} className="absolute inset-0 flex flex-col gap-2 px-3 pb-3 pt-3">
        <header className="flex items-center gap-3">
          <Brand words={["Football", "Tenable"]} className="flex-1 text-[13px]" />
          <span className="text-[11px] font-black text-white/70">LIST 2/3</span>
        </header>
        <div className="flex gap-2">
          <SeatCard name={YOU.name} avatar={YOU.look} tone="you" active={!ended} score={ended ? 34 : 17} marks={<Lives lives={2} max={2} label="2 lives" small />} />
          <SeatCard name={RIVAL.name} avatar={RIVAL.look} tone="rival" active={false} score={ended ? 16 : 12} marks={<Lives lives={1} max={2} label="1 life" small />} />
        </div>
        {ended ? (
          <div key="list-end" className="h-[150px] shrink-0 rounded-3xl bg-brand-blue px-3 pb-2 pt-2" data-tenable-list-end>
            <div className="flex items-center">
              <p className="flex-1 text-lg font-black" style={{ fontFamily: "'Poppins', sans-serif" }}>List complete</p>
              <span className="text-[11px] font-black text-white/70">LIST 2/3</span>
            </div>
            <div className="mt-1.5 grid grid-cols-[1.35fr_1fr] gap-2">
              <div className="relative h-[80px] overflow-hidden rounded-2xl bg-white/15">
                <div ref={tile} className="absolute inset-0" style={{ opacity: 0 }} aria-hidden>
                  <TifoPatch sig={sig} cols={COLS} rows={13} gap={false} className="size-full" />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/10 via-black/30 to-black/70" />
                </div>
                <div ref={fig} data-locker-figure className="pointer-events-none absolute -bottom-1 left-1 w-[50px]" style={{ opacity: 0 }}>
                  <LockerRig customization={YOU.look} ball={items.ball} onRig={onRig} rest={rest} shadow={false} />
                </div>
                <div className="absolute inset-y-0 right-2 flex flex-col items-end justify-center text-right">
                  <p className="text-xs font-bold text-white/85">You</p>
                  <p className="text-2xl font-black" style={{ fontFamily: "'Poppins', sans-serif" }}>+17</p>
                </div>
                <div ref={chip} className="pointer-events-none absolute left-1.5 top-1.5" style={{ opacity: 0 }}><MoveChip id={items.celebration} /></div>
              </div>
              <div className="flex flex-col items-center justify-center rounded-2xl bg-white/15">
                <p className="truncate text-xs font-bold text-white/85">{RIVAL.name}</p>
                <p className="text-2xl font-black" style={{ fontFamily: "'Poppins', sans-serif" }}>+4</p>
              </div>
            </div>
            <p className="mt-1.5 text-[12px] font-semibold text-white/80">34 – 16 · Next list coming…</p>
          </div>
        ) : (
          <div key="count-in" className="flex h-[150px] shrink-0 flex-col justify-center rounded-3xl bg-brand-green px-4 text-black">
            <p className="text-[11px] font-black uppercase tracking-wide">List 2 · you start</p>
            <p className="text-4xl font-black" style={{ fontFamily: "'Poppins', sans-serif" }}><span ref={countIn}>3</span></p>
            <p className="text-[11px] font-bold text-black/70">Get ready…</p>
          </div>
        )}
        <div ref={towerRef} className="relative">
          <TenableTower list={TENABLE_LIST} slots={slots} mySeat={0} fresh={null} finder={(s) => (s === 1 ? RIVAL.look : YOU.look)}
            hiddenLabel="Hidden list" asOfLabel={(d) => `As of ${d}`} compact dense />
          {rows.map((r) => (
            <div key={r.rank} ref={(el) => { strips.current[r.rank - 1] = el; }} data-mode="stunt"
              className="pointer-events-none absolute overflow-hidden rounded-2xl data-[mode=glow]:bg-transparent"
              style={{ top: r.top, left: r.left, width: r.width, height: r.height, transform: "scaleY(0)", opacity: 0, boxShadow: `inset 0 0 0 3px ${c1}, 0 0 14px ${c1}` }} aria-hidden>
              <svg viewBox={`0 0 ${COLS} 1`} preserveAspectRatio="none" className="block h-full w-full [[data-mode=glow]>&]:hidden">
                {grid[BAR_ROW[r.rank - 1]].map((v, c) => (
                  <rect key={c} x={c} y={0} width={1.02} height={1} fill={sig.palette[v % sig.palette.length] ?? sig.palette[0]} />
                ))}
              </svg>
            </div>
          ))}
        </div>
        <BeatStrip beats={[`Count-in · ${BEATS.tenableIntro} s`, `List end · ${BEATS.tenableListEnd} s`]} refs={(i) => (el) => { beats.current[i] = el; }} />
      </div>
    </SceneCard>
  );
}
