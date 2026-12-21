"use client";

import { Flag } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";

import { DuelAvatar } from "@/features/duel/DuelAvatar";
import { GOAL_NET, NationFlag, PITCH_STRIPES } from "@/features/football-race/RaceRoom";
import type { RaceNation } from "@/features/football-race/race.rules";
import { Brand } from "@/features/wordgames/ui";
import { runPose } from "@/features/zone-match/zoneMatch.fullBody";
import { cn } from "@/lib/utils";
import { SilksDef } from "../art";
import { lerp, pop, setStyle, smooth, span, useSceneClock, type PlayMode } from "../clock";
import { RIVAL, THIRD, YOU } from "../fixtures";
import { ballSrc, celebrationOf, tifoColors, tifoSignature } from "../items";
import { celebrationRigFrame, LockerRig } from "../LockerRig";
import { BeatStrip, lightBeat, SceneCard, type SceneProps, type Translation } from "../SceneCard";
import { BEATS, MoveChip, peakTime, poseMove, useRig } from "./shared";

export const RACE_TRANSLATION: Translation = {
  entrance: "Silks: in the race intro (4 s) your tifo becomes your racing colours. Your stall's cloth unfurls in its pattern (Hoops are hooped silks, Paper Rain spots, a picture tifo its crest) and your lane's rails keep the colours all race. Your name stays on a dark plate.",
  ball: "Only at the finish: the racer stays your nation's flag (it is how picks match lanes). When your flag crosses the line in the finale (3.5 s), it knocks your ball into the net.",
  celebration: "Lap of honour: on the results, the winner's hero figure (the one that cheers there today) runs a lap along the touchline and does your move in front of the goal; your flag wears a rosette in your silks.",
  rival: "Your silks all race and your ball in the net, at their setting; the results hero is a result card (Off: a still).",
};

const TARGET = 5;
const nation = (id: string, code: string, name: string): RaceNation => ({ id, code, name: { en: name, es: name }, tier: 0 }) as RaceNation;
const LANES = [
  { nation: nation("aur", "AUR", "Aurora"), look: YOU.look, mine: true, from: 0, to: TARGET },
  { nation: nation("bri", "BRI", "Brisa"), look: RIVAL.look, mine: false, from: 0, to: 4 },
  { nation: nation("nub", "NUB", "Nube"), look: THIRD.look, mine: false, from: 0, to: 3 },
];

const FULL = { silks: 0.3, finale: BEATS.raceIntro, run: BEATS.raceIntro + 0.15, kick: BEATS.raceIntro + 0.75, rosette: BEATS.raceIntro + 1.6, results: BEATS.raceIntro + BEATS.raceFinale, lap: BEATS.raceIntro + BEATS.raceFinale + 0.15, move: BEATS.raceIntro + BEATS.raceFinale + 1.25 };
const SHORT = { silks: 0.05, finale: 0.9, run: 0.95, kick: 1.25, rosette: 1.6, results: 2.0, lap: 2.0, move: 2.05 };

export function RaceScene({ items, mode, replay, onReplay }: SceneProps & { onReplay: () => void }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const pid = useId().replace(/:/g, "");
  const sig = useMemo(() => tifoSignature(items.tifo, YOU.colors), [items.tifo]);
  const [c1] = tifoColors(sig);
  const celebration = celebrationOf(items.celebration);
  const peak = peakTime(celebration);
  const rest = useMemo(() => celebrationRigFrame(celebration.frame(peak)), [celebration, peak]);
  const tokens = useRef<(HTMLDivElement | null)[]>([]);
  const cloth = useRef<HTMLDivElement>(null);
  const rails = useRef<(HTMLDivElement | null)[]>([]);
  const ribbon = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const net = useRef<HTMLSpanElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const spin = useRef<HTMLImageElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const runner = useRef<HTMLDivElement>(null);
  const [rig, onRig] = useRig();
  const chip = useRef<HTMLDivElement>(null);
  const rosette = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLSpanElement | null)[]>([]);

  const render = (t: number, m: PlayMode) => {
    const S = m === "short" ? SHORT : FULL;
    const off = m === "off";
    // 1 · Silks in the intro.
    const gateK = off ? 1 : smooth(span(t, S.silks, S.silks + (m === "short" ? 0.25 : 0.8)));
    setStyle(cloth.current, `scaleX(${gateK.toFixed(3)})`, 1);
    rails.current.forEach((el, i) => setStyle(el, `scaleX(${(off ? 1 : smooth(span(t, S.silks + 0.3 + i * 0.1, S.silks + 1.1 + i * 0.1))).toFixed(3)})`));
    const rib = off ? 0 : Math.min(smooth(span(t, S.silks, S.silks + 0.25)), 1 - smooth(span(t, S.finale - 0.4, S.finale - 0.1)));
    setStyle(ribbon.current, `translateY(${lerp(-8, 0, rib).toFixed(1)}px)`, rib);
    // 2 · The finale: the flags run (earlier picks are fast-forwarded here), yours knocks your ball into the net.
    const run = off ? 1 : smooth(span(t, S.run, S.run + 0.5));
    LANES.forEach((lane, i) => setStyle(tokens.current[i], `translateX(${(((lane.from + (lane.to - lane.from) * run) / TARGET) * 100).toFixed(2)}%)`));
    const cap = off ? 0 : Math.min(smooth(span(t, S.finale, S.finale + 0.2)), 1 - smooth(span(t, S.results - 0.2, S.results)));
    setStyle(caption.current, null, cap);
    const kick = off ? 1 : span(t, S.kick, S.kick + 0.55);
    setStyle(ball.current, `translate(${lerp(-4, 16, smooth(kick)).toFixed(1)}px, ${(-14 * Math.sin(Math.PI * kick)).toFixed(1)}px)`, kick > 0 ? 1 : 0);
    setStyle(spin.current, `rotate(${(kick * 540).toFixed(0)}deg) scale(1.39)`);
    const bulge = off ? 0 : Math.sin(Math.PI * span(t, S.kick + 0.45, S.kick + 0.85));
    setStyle(net.current, `scaleX(${(1 + 0.35 * bulge).toFixed(3)})`);
    setStyle(rosette.current, `scale(${(off ? 1 : pop(span(t, S.rosette, S.rosette + 0.45))).toFixed(3)})`);
    // 3 · Results: the hero's lap of honour, then the move by the goal.
    const res = off ? 1 : smooth(span(t, S.results, S.results + 0.3));
    setStyle(results.current, `translateY(${lerp(30, 0, res).toFixed(1)}px)`, res);
    const lapU = m !== "full" || off ? 1 : smooth(span(t, S.lap, S.move));
    setStyle(runner.current, `translateX(${lerp(-220, 0, lapU).toFixed(1)}px)`);
    if (m === "full" && t < S.move) rig.current?.apply({ body: runPose(t * 2.6, 1), lift: 0, shift: 0, tilt: 0, spin: 0, ball: null });
    else poseMove(rig.current, celebration, m === "full" ? t - S.move : peak, res > 0);
    setStyle(chip.current, null, off ? 1 : span(t, S.move, S.move + 0.2));
    lightBeat(beats.current, off ? 2 : t < S.finale ? 0 : t < S.results ? 1 : 2);
  };

  const timing = useMemo(() => ({ full: FULL.move + celebration.length + 0.4, short: SHORT.move + 1.2 }), [celebration]);
  useSceneClock(box, timing, mode, replay, render, FULL.move + peak);

  const cols = TARGET + 1;
  return (
    <SceneCard game="Horserace" tagline="A race card: silks, a ball in the net, the lap of honour" translation={RACE_TRANSLATION} onReplay={onReplay} testId="race">
      <div ref={setBox} className="absolute inset-0 flex flex-col gap-3 px-3 pt-3">
        <header className="flex items-center gap-3">
          <Brand words={["Football", "Horserace"]} className="flex-1 text-[13px] [&>span]:!text-brand-yellow" />
          <span className="rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-black text-white">ROUND 6</span>
        </header>
        <svg width="0" height="0" className="absolute" aria-hidden>
          <defs><SilksDef id={`${pid}s`} sig={sig} /></defs>
        </svg>
        <section className="relative rounded-3xl bg-fut-pitch p-2 shadow-[inset_0_0_40px_rgba(0,0,0,0.35)]">
          <div className="overflow-hidden rounded-2xl border-2 border-white/70" style={PITCH_STRIPES}>
            <div aria-hidden className="flex border-b-2 border-white/70 text-[10px] font-black uppercase text-white/75">
              <span className="w-[5.25rem] shrink-0 border-r-2 border-white/70" />
              <span className="grid flex-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                {Array.from({ length: cols }, (_, i) => (
                  <span key={i} className="flex h-5 items-center justify-center">{i === 0 ? "" : i === TARGET ? <Flag className="size-3" /> : i}</span>
                ))}
              </span>
            </div>
            <ol>
              {LANES.map((lane, i) => (
                <li key={lane.nation.id} className={cn("relative flex items-stretch border-b border-white/30 last:border-b-0", lane.mine && "bg-brand-green/30")}>
                  <div className="relative flex w-[5.25rem] shrink-0 items-center gap-1.5 overflow-hidden border-r-2 border-white/70 px-1.5 py-1">
                    {lane.mine && (
                      <div ref={cloth} className="absolute inset-0 origin-left" style={{ transform: "scaleX(0)" }} aria-hidden>
                        <svg className="size-full" aria-hidden><rect width="100%" height="100%" fill={`url(#${pid}s)`} /></svg>
                      </div>
                    )}
                    <span className="relative shrink-0"><DuelAvatar size="xs" customization={lane.look} /></span>
                    <span className={cn("relative min-w-0", lane.mine && "rounded-md bg-black/70 px-1 py-0.5")}>
                      <span className="block text-xs font-black uppercase leading-tight">{lane.nation.code}</span>
                      {lane.mine && <span className="block text-[10px] font-bold leading-tight text-brand-yellow">You</span>}
                    </span>
                  </div>
                  <div className="relative h-12 flex-1">
                    <div aria-hidden className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                      {Array.from({ length: cols }, (_, k) => (
                        <span key={k} ref={k === TARGET && lane.mine ? net : undefined} className={cn("origin-left border-r border-white/20 last:border-r-0", k === TARGET && "border-l-2 border-l-white/70")} style={k === TARGET ? GOAL_NET : undefined} />
                      ))}
                    </div>
                    {lane.mine && [0, 1].map((r) => (
                      <div key={r} ref={(el) => { rails.current[r] = el; }} className={cn("absolute inset-x-0 h-[4px] origin-left", r === 0 ? "top-0" : "bottom-0")} style={{ transform: "scaleX(0)" }} aria-hidden>
                        <svg className="block size-full"><rect width="100%" height="100%" fill={`url(#${pid}s)`} /></svg>
                      </div>
                    ))}
                    <div className="absolute inset-y-0 inset-x-[1.125rem]">
                      <div ref={(el) => { tokens.current[i] = el; }} className="absolute inset-0 z-10">
                        <span className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2">
                          <NationFlag nation={lane.nation} round className={cn("block size-8 ring-2", lane.mine ? "ring-brand-yellow" : "ring-white")} />
                          {lane.mine && (
                            <>
                              <div ref={ball} className="absolute left-1/2 top-1/2 -ml-[9px] -mt-[9px] size-[18px]" style={{ opacity: 0 }} aria-hidden>
                                {/* eslint-disable-next-line @next/next/no-img-element -- a ball sprite, moved every frame */}
                                <img ref={spin} src={ballSrc(items.ball)} alt="" width={18} height={18} className="size-full" draggable={false} />
                              </div>
                              <div ref={rosette} className="absolute -bottom-2.5 -left-3" style={{ transform: "scale(0)" }} aria-hidden>
                                <svg viewBox="0 0 20 26" width={15} height={20}>
                                  <path d="M6 12 L3 25 L7 22 L9 26 L10 13 Z M14 12 L17 25 L13 22 L11 26 L10 13 Z" fill={`url(#${pid}s)`} stroke="#000" strokeWidth={0.6} />
                                  <circle cx="10" cy="9" r="8" fill={`url(#${pid}s)`} stroke="#FFE500" strokeWidth={1.6} />
                                  <circle cx="10" cy="9" r="3.2" fill="#FFE500" />
                                </svg>
                              </div>
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <div className="relative h-[64px]">
          <div ref={ribbon} className="absolute inset-x-2 top-0 rounded-2xl bg-black/80 px-3 py-2 text-center" style={{ opacity: 0 }}>
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/60">Under starter&apos;s orders</p>
            <p className="mt-0.5 text-[15px] font-black uppercase" style={{ color: c1 === "#FFFFFF" ? "#FFE500" : c1 }}>{sig.name} silks</p>
          </div>
          <div ref={caption} className="absolute inset-x-2 top-0 rounded-2xl bg-white px-3 py-2 text-black" style={{ opacity: 0 }}>
            <p className="text-[10px] font-black uppercase tracking-wide text-black/50">Final pick · Invented Cup</p>
            <p className="text-sm font-black">Most clean sheets · AUR moves</p>
          </div>
        </div>
        {/* The results hero (the result screen's own cheering figure), here on its touchline. */}
        <div ref={results} className="pointer-events-none absolute inset-x-0 bottom-0 h-[250px]" style={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(31,74,31,0.85)_30%,rgba(31,74,31,0.98))]" />
          <p className="absolute inset-x-0 top-6 text-center text-2xl font-black text-brand-yellow" style={{ fontFamily: "'Poppins', sans-serif" }}>You won in 6 picks!</p>
          <div className="absolute inset-x-3 bottom-[40px] h-[2px] bg-white/60" />
          <div className="absolute bottom-[40px] right-3 h-[80px] w-[44px] rounded-t-sm border-[3px] border-b-0 border-white/85" style={GOAL_NET} />
          <div ref={chip} className="absolute bottom-[170px] left-4" style={{ opacity: 0 }}><MoveChip id={items.celebration} /></div>
          <div ref={runner} className="absolute bottom-[34px] right-[60px] w-[74px]">
            <LockerRig customization={YOU.look} ball={items.ball} onRig={onRig} rest={rest} />
          </div>
        </div>
        <BeatStrip beats={[`Intro · ${BEATS.raceIntro} s`, `Finale · ${BEATS.raceFinale} s`, "Results"]} refs={(i) => (el) => { beats.current[i] = el; }} />
      </div>
    </SceneCard>
  );
}
