"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";

import { CategoryCard } from "@/features/darts501/D501Solo";
import { DuelAvatar } from "@/features/duel/DuelAvatar";
import { FIXTURE_CATEGORY } from "@/features/playground/fixtures/darts501";
import { Brand } from "@/features/wordgames/ui";
import { cn } from "@/lib/utils";
import { SkinnedDart, TifoPatch } from "../art";
import { lerp, pop, setStyle, smooth, span, useSceneClock, type PlayMode } from "../clock";
import { PLAYERS, RIVAL, YOU } from "../fixtures";
import { celebrationOf, tifoSignature } from "../items";
import { celebrationRigFrame, LockerRig } from "../LockerRig";
import { BeatStrip, lightBeat, SceneCard, type SceneProps, type Translation } from "../SceneCard";
import { BEATS, MoveChip, peakTime, poseMove, useRig } from "./shared";

export const DARTS_TRANSLATION: Translation = {
  entrance: "Your walk-on, in your own scoreboard row during the 3 s count-in: the row turns into your tifo, your name goes up in lights and the crowd's boards pop up along it. The category card stays clear.",
  ball: "Your flights: your darts carry your ball's pattern on their flights, in your row (in place of the darts-left icon) and on every throw of yours in the log. Theirs carry theirs. On desktop and solo the board shows them too.",
  celebration: "Game shot: on a checkout the leg-end card (4 s) becomes the oche. The caller's plate lands, the boards go up and you do your move on it; a move longer than the beat is cut to its peak.",
  rival: "Flights always (they are your darts). Walk-on and game shot at their Full / Short / Off setting; Off is the plate and the move's name, no figure.",
};

const FULL = { walk: 0.2, walkEnd: 2.7, legEnd: BEATS.dartsIntro, plate: BEATS.dartsIntro + 0.15, move: BEATS.dartsIntro + 0.3 };
const SHORT = { walk: 0.05, walkEnd: 0.9, legEnd: 1.0, plate: 1.05, move: 1.1 };
/** The move fits the leg end or is cut to its peak. */
const legEndRoom = BEATS.dartsLegEnd - 0.3 - 0.25;

function Row({ you, name, look, ball, score, children }: { you: boolean; name: string; look: typeof YOU.look; ball: string; score: number; children?: ReactNode }) {
  return (
    <li className={cn("relative flex items-center gap-2.5 overflow-hidden rounded-2xl px-3 py-2.5", you ? "ring-2 ring-brand-green" : "bg-white/[0.05]")}>
      {children}
      <DuelAvatar customization={look} size="xs" />
      <div className="relative min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-white/80">{name}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="flex gap-1" aria-hidden>{[0, 1].map((i) => <span key={i} className={cn("size-2 rounded-full", i === 0 && you ? "bg-brand-yellow" : "bg-white/20")} />)}</span>
          <span className="flex items-center gap-0.5 text-[10px] font-bold tabular-nums text-white/60"><SkinnedDart ball={ball} size={22} angle={-35} />{you ? 6 : 7}</span>
        </div>
      </div>
      <span className="relative text-3xl font-black tabular-nums leading-none" style={{ fontFamily: "'Poppins', sans-serif" }}>{score}</span>
    </li>
  );
}

export function DartsScene({ items, mode, replay, onReplay }: SceneProps & { onReplay: () => void }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [out, setOut] = useState(false);
  const outRef = useRef(false);
  const walkBg = useRef<HTMLDivElement>(null);
  const lights = useRef<HTMLSpanElement>(null);
  const boards = useRef<(HTMLDivElement | null)[]>([]);
  const cheer = useRef<(HTMLDivElement | null)[]>([]);
  const plate = useRef<HTMLDivElement>(null);
  const oche = useRef<HTMLDivElement>(null);
  const [rig, onRig] = useRig();
  const chip = useRef<HTMLDivElement>(null);
  const countIn = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLSpanElement | null)[]>([]);

  const celebration = celebrationOf(items.celebration);
  const peak = peakTime(celebration);
  const rest = useMemo(() => celebrationRigFrame(celebration.frame(peak)), [celebration, peak]);
  const fits = celebration.length <= legEndRoom;
  const sig = useMemo(() => tifoSignature(items.tifo, YOU.colors), [items.tifo]);

  const render = (t: number, m: PlayMode) => {
    const S = m === "short" ? SHORT : FULL;
    const off = m === "off";
    const isOut = off || t >= S.legEnd;
    if (isOut !== outRef.current) {
      outRef.current = isOut;
      setOut(isOut);
    }
    // 1 · Walk-on in your own row.
    const w = off || isOut ? 0 : Math.min(smooth(span(t, S.walk, S.walk + 0.3)), 1 - smooth(span(t, S.walkEnd - 0.3, S.walkEnd)));
    setStyle(walkBg.current, null, w);
    setStyle(lights.current, `scale(${lerp(0.7, 1, pop(span(t, S.walk + 0.1, S.walk + 0.6))).toFixed(3)})`, w);
    boards.current.forEach((el, i) => {
      const a = S.walk + 0.25 + i * (m === "short" ? 0.02 : 0.06);
      const up = Math.min(pop(span(t, a, a + 0.45)), w);
      setStyle(el, `translateY(${lerp(18, 0, up).toFixed(1)}px) rotate(${(Math.sin(t * 6 + i) * 6 * up).toFixed(1)}deg)`, up);
    });
    setStyle(countIn.current, null, isOut ? 0 : 1);
    // 2 · Game shot on the leg-end card.
    const plateK = off ? 1 : span(t, S.plate, S.plate + 0.3);
    setStyle(plate.current, `rotate(-5deg) scale(${lerp(2, 1, pop(plateK)).toFixed(3)})`, Math.min(1, plateK * 3));
    const full = m === "full" && fits;
    const end = full ? S.move + celebration.length : S.move + 1.0;
    cheer.current.forEach((el, i) => {
      const a = S.plate + 0.1 + Math.abs(i - 4) * 0.04;
      const up = off ? 1 : Math.min(pop(span(t, a, a + 0.4)), 1 - smooth(span(t, end, end + 0.25)));
      setStyle(el, `translateY(${(lerp(16, 0, up) + (off ? 0 : Math.sin(t * 7 + i) * 2 * up)).toFixed(1)}px)`, up);
    });
    const show = off ? 0 : Math.min(smooth(span(t, S.move - 0.15, S.move + 0.1)), 1 - smooth(span(t, end, end + 0.25)));
    setStyle(oche.current, `translateY(${lerp(18, 0, show).toFixed(1)}px)`, show);
    setStyle(chip.current, null, off ? 1 : show);
    poseMove(rig.current, celebration, full ? t - S.move : peak, show > 0);
    lightBeat(beats.current, isOut ? 1 : 0);
  };

  const timing = useMemo(() => ({ full: FULL.move + (fits ? celebration.length : 1.0) + 0.5, short: SHORT.move + 1.4 }), [celebration, fits]);
  useSceneClock(box, timing, mode, replay, render, FULL.move + peak);

  const log = out
    ? [
        { name: PLAYERS[4], who: YOU.name, ball: items.ball, stat: 57, tag: "OUT", after: 0 },
        { name: PLAYERS[6], who: RIVAL.name, ball: RIVAL.ball, stat: 95, tag: null, after: 91 },
        { name: PLAYERS[1], who: YOU.name, ball: items.ball, stat: 44, tag: null, after: 57 },
      ]
    : [];

  return (
    <SceneCard game="Darts 501" tagline="A darts night: walk-on, your flights, game shot" translation={DARTS_TRANSLATION} onReplay={onReplay} testId="darts">
      <div ref={setBox} className="absolute inset-0 flex flex-col gap-2.5 px-3 pt-3">
        <header className="flex items-center gap-3">
          <Brand words={["Football darts", "501"]} className="flex-1 text-[13px]" />
          <span className="text-[11px] font-black text-white/70">LEG 1/3</span>
        </header>
        <CategoryCard locale="en" category={FIXTURE_CATEGORY} className="py-2" />
        <ol className="space-y-2">
          <Row you name={YOU.name} look={YOU.look} ball={items.ball} score={out ? 0 : 501}>
            <div ref={walkBg} className="pointer-events-none absolute inset-0" style={{ opacity: 0 }} aria-hidden>
              <TifoPatch sig={sig} cols={sig.sprite ? 44 : 22} rows={sig.sprite ? 13 : 6} gap={false} className="absolute inset-0 size-full" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/20" />
              <span ref={lights} className="absolute left-[44%] top-1/2 -translate-x-1/2 -translate-y-1/2 text-2xl font-black uppercase text-brand-yellow" style={{ fontFamily: "'Poppins', sans-serif", textShadow: "0 0 14px rgba(255,229,0,0.7)" }}>{YOU.name}</span>
              <div className="absolute bottom-0 right-3 flex gap-1">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} ref={(el) => { boards.current[i] = el; }} className="flex flex-col items-center" style={{ opacity: 0 }}>
                    <TifoPatch sig={sig} cols={sig.sprite ? 12 : 4} rows={sig.sprite ? 9 : 3} gap={false} className="h-[14px] w-[18px] rounded-[2px] border border-black/60" />
                    <span className="h-1.5 w-px bg-white/70" />
                  </div>
                ))}
              </div>
            </div>
          </Row>
          <Row you={false} name={RIVAL.name} look={RIVAL.look} ball={RIVAL.ball} score={out ? 91 : 501} />
        </ol>
        {out ? (
          <div key="leg-end" className="relative h-[150px] overflow-hidden rounded-3xl bg-brand-green px-4 py-3 text-black" data-d501-leg-end>
            <p className="text-xl font-black" style={{ fontFamily: "'Poppins', sans-serif" }}>You win the leg!</p>
            <p className="text-[12px] font-bold text-black/70">Next leg coming…</p>
            <div ref={plate} className="absolute left-4 top-[62px] rounded-lg border-2 border-black bg-brand-yellow px-2.5 py-1 text-[15px] font-black uppercase text-black shadow-lg" style={{ opacity: 0, fontFamily: "'Poppins', sans-serif" }}>Game shot!</div>
            <div ref={chip} className="pointer-events-none absolute bottom-3 left-4" style={{ opacity: 0 }}><MoveChip id={items.celebration} /></div>
            <div className="pointer-events-none absolute bottom-0 left-[150px] right-24 flex justify-end gap-1">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} ref={(el) => { cheer.current[i] = el; }} className="flex flex-col items-center" style={{ opacity: 0 }}>
                  <TifoPatch sig={sig} cols={sig.sprite ? 12 : 4} rows={sig.sprite ? 9 : 3} gap={false} className="h-[16px] w-[20px] rounded-[2px] border border-black/60" />
                  <span className="h-2 w-px bg-black/60" />
                </div>
              ))}
            </div>
            <div ref={oche} className="pointer-events-none absolute -bottom-1 right-5 w-[66px]" style={{ opacity: 0 }}>
              <LockerRig customization={YOU.look} ball={items.ball} onRig={onRig} rest={rest} shadow={false} />
              <div className="mx-auto -mt-[7px] h-1 w-[140%] -translate-x-[15%] rounded-full bg-black/70" />
            </div>
          </div>
        ) : (
          <div key="count-in" ref={countIn} className="flex h-[150px] flex-col justify-center rounded-3xl bg-white/[0.05] px-4">
            <p className="text-[11px] font-black uppercase tracking-wide text-white/60">Leg 1 · game on in</p>
            <p className="text-4xl font-black" style={{ fontFamily: "'Poppins', sans-serif" }}>3</p>
          </div>
        )}
        <ol className="space-y-1.5">
          {log.map((d) => (
            <li key={d.name} className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-3 py-2 text-sm">
              <SkinnedDart ball={d.ball} size={28} angle={-35} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{d.name}</p>
                <p className="truncate text-[11px] font-semibold text-white/45">{d.who}</p>
              </div>
              <span className="text-xs font-black tabular-nums">−{d.stat}</span>
              {d.tag && <span className="rounded-full bg-brand-green px-2 py-0.5 text-[10px] font-black uppercase text-white">{d.tag}</span>}
              <span className="w-10 text-right text-base font-black tabular-nums">{d.after}</span>
            </li>
          ))}
        </ol>
        <BeatStrip beats={[`Count-in · ${BEATS.dartsIntro} s`, `Leg end · ${BEATS.dartsLegEnd} s`]} refs={(i) => (el) => { beats.current[i] = el; }} />
      </div>
    </SceneCard>
  );
}
