"use client";

import { useMemo, useRef, useState } from "react";

import { DuelAvatar } from "@/features/duel/DuelAvatar";
import { cn } from "@/lib/utils";
import { TifoPatch } from "../art";
import { lerp, pop, setStyle, smooth, span, useSceneClock, type PlayMode } from "../clock";
import { AUCTION_LOT, PLAYERS, RIVAL, THIRD, YOU } from "../fixtures";
import { celebrationOf, celebrationSignature, tifoSignature, type TifoSignature } from "../items";
import { celebrationRigFrame, LockerRig } from "../LockerRig";
import { BeatStrip, lightBeat, SceneCard, type SceneProps, type Translation } from "../SceneCard";
import { BEATS, MoveChip, peakTime, poseMove, useRig } from "./shared";

export const AUCTION_TRANSLATION: Translation = {
  entrance: "Your bidder's paddle: on the showdown screen the three managers raise paddles in turn, yours printed with your tifo. In bidding it pops up beside the highest bid while the bid is yours.",
  ball: "Not used: an auction room has no ball.",
  celebration: "Sold to you: on the reveal screen (4.5 s, in place of the SOLD flash) the gavel comes down in your move's rhythm, three knocks for Classic Jump, four swaying taps for Samba Steps, a spin before the slam for Leap and Spin. On the results the most profitable manager does the move on the touchline of their XI.",
  rival: "Your paddle on the showdown and on your bids. The gavel at their setting, after the price and the deal badge. Off: the stamp only.",
};

const S_FULL = { showdown: 0.15, reveal: 3.2, gavel: 3.9, results: 3.2 + BEATS.auctionReveal, move: 3.2 + BEATS.auctionReveal + 0.45 };
const S_SHORT = { showdown: 0.05, reveal: 0.9, gavel: 1.15, results: 2.2, move: 2.35 };
const KNOCKS: Record<string, number> = { classic: 3, heart: 2, aeroplane: 1, shaka: 1, samba: 4, dab: 2, zen: 1, sky: 1, siu: 1 };

const MANAGERS = [
  { name: RIVAL.name, look: RIVAL.look, tifo: RIVAL.tifo, colors: RIVAL.colors, num: 12, mine: false },
  { name: YOU.name, look: YOU.look, tifo: "", colors: YOU.colors, num: 7, mine: true },
  { name: THIRD.name, look: THIRD.look, tifo: "hoops", colors: ["#1645FF", "#FFE500"] as [string, string], num: 3, mine: false },
];
const XI = [[50, 10], [24, 30], [76, 30], [50, 46], [22, 62], [78, 62], [50, 84]];

function Paddle({ sig, num, mine }: { sig: TifoSignature; num: number; mine: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <div className={cn("relative overflow-hidden rounded-full border-[3px] shadow-lg", mine ? "size-[52px] border-brand-yellow" : "size-[40px] border-white/80")}>
        <TifoPatch sig={sig} cols={sig.sprite ? 18 : 8} rows={sig.sprite ? 13 : 8} gap={false} className="size-full" />
        <span className="absolute inset-x-0 bottom-0 bg-black/60 text-center text-[9px] font-black leading-[13px] text-white">{String(num).padStart(2, "0")}</span>
      </div>
      <span className={cn("rounded-b-md bg-[#6B4A2B]", mine ? "h-6 w-2" : "h-5 w-1.5")} />
    </div>
  );
}

export function AuctionScene({ items, mode, replay, onReplay }: SceneProps & { onReplay: () => void }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [screen, setScreen] = useState<"showdown" | "reveal" | "results">("showdown");
  const screenRef = useRef(screen);
  const sig = useMemo(() => tifoSignature(items.tifo, YOU.colors), [items.tifo]);
  const sigs = useMemo(() => MANAGERS.map((m) => (m.mine ? sig : tifoSignature(m.tifo, m.colors))), [sig]);
  const celebration = celebrationOf(items.celebration);
  const peak = peakTime(celebration);
  const rest = useMemo(() => celebrationRigFrame(celebration.frame(peak)), [celebration, peak]);
  const beatSig = celebrationSignature(items.celebration);
  const knocks = KNOCKS[items.celebration] ?? 2;
  const paddles = useRef<(HTMLDivElement | null)[]>([]);
  const gavel = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLDivElement>(null);
  const manager = useRef<HTMLDivElement>(null);
  const [rig, onRig] = useRig();
  const chip = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLSpanElement | null)[]>([]);

  const render = (t: number, m: PlayMode) => {
    const S = m === "short" ? S_SHORT : S_FULL;
    const off = m === "off";
    const next = off ? "results" : t >= S.results ? "results" : t >= S.reveal ? "reveal" : "showdown";
    if (next !== screenRef.current) {
      screenRef.current = next;
      setScreen(next);
    }
    // 1 · Paddles up, one manager after another; yours twirls.
    paddles.current.forEach((el, i) => {
      const order = i === 1 ? 2 : i === 0 ? 0 : 1;
      const a = S.showdown + order * (m === "short" ? 0.08 : 0.45);
      const up = pop(span(t, a, a + 0.55));
      const twirl = i === 1 && m === "full" ? 360 * smooth(span(t, a + 0.1, a + 0.8)) : 0;
      setStyle(el, `translateY(${lerp(50, 0, up).toFixed(1)}px) rotateY(${twirl.toFixed(0)}deg)`, Math.min(1, up * 2));
    });
    // 2 · The gavel in the move's rhythm (Short: one knock; Off: the stamp only).
    const L = m === "short" ? 0.7 : 1.9;
    const u = span(t, S.gavel, S.gavel + L);
    const n = m === "short" ? 1 : knocks;
    const lift = off ? 0 : u <= 0 ? 1 : u >= 1 ? 0 : Math.abs(Math.cos(Math.PI * u * n)) ** 0.6;
    const b = m === "full" ? beatSig.beat(u) : { x: 0, y: 0, rot: 0, scale: 1 };
    const show = off ? 0 : Math.min(smooth(span(t, S.gavel - 0.25, S.gavel)), 1 - smooth(span(t, S.gavel + L + 0.6, S.gavel + L + 0.9)));
    setStyle(gavel.current, `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px) rotate(${(b.rot * 0.6 - 42 * lift).toFixed(1)}deg) scale(${b.scale.toFixed(3)})`, show);
    const hit = off ? 0 : u > 0 && u < 1 ? 1 - Math.min(1, lift * 3) : 0;
    setStyle(ring.current, `scale(${lerp(0.6, 1.5, 1 - hit).toFixed(3)})`, hit * 0.9);
    const stampK = off ? 1 : smooth(span(t, S.gavel + L / n - 0.05, S.gavel + L / n + 0.2));
    setStyle(stamp.current, `rotate(-8deg) scale(${lerp(1.8, 1, pop(stampK)).toFixed(3)})`, Math.min(1, stampK * 2));
    // 3 · Results: the top manager's move on the touchline (a result card: Off holds the peak).
    const end = m === "full" ? S.move + celebration.length : S.move + 1.0;
    const mk = off ? 1 : Math.min(smooth(span(t, S.move - 0.2, S.move + 0.1)), m === "full" ? 1 : 1 - smooth(span(t, end, end + 0.3)));
    setStyle(manager.current, `translateY(${lerp(30, 0, mk).toFixed(1)}px)`, mk);
    setStyle(chip.current, null, mk);
    poseMove(rig.current, celebration, m === "full" ? t - S.move : peak, mk > 0);
    lightBeat(beats.current, next === "showdown" ? 0 : next === "reveal" ? 1 : 2);
  };

  const timing = useMemo(() => ({ full: S_FULL.move + celebration.length + 0.4, short: S_SHORT.move + 1.3 }), [celebration]);
  useSceneClock(box, timing, mode, replay, render, S_FULL.move + peak);

  const Icon = beatSig.icon;
  const poppins = { fontFamily: "'Poppins', sans-serif" };
  return (
    <SceneCard game="Auction" tagline="An auction room: paddles, the gavel, the touchline" translation={AUCTION_TRANSLATION} onReplay={onReplay} testId="auction">
      <div ref={setBox} className="absolute inset-0 flex flex-col px-3 pt-4" style={{ background: "radial-gradient(circle at 20% 0%, rgba(28,176,246,0.18), transparent 55%), radial-gradient(circle at 90% 100%, rgba(56,182,14,0.14), transparent 50%)" }}>
        {screen === "showdown" && (
          <div className="flex flex-1 flex-col">
            <p className="text-center text-[11px] font-black uppercase tracking-[0.25em] text-white/60">Auction · 3 managers</p>
            <p className="mt-1 text-center text-2xl font-black uppercase" style={poppins}>Ready to bid</p>
            <div className="mt-24 grid grid-cols-3 gap-2">
              {MANAGERS.map((mgr, i) => (
                <div key={mgr.name} className="relative flex flex-col items-center">
                  <div ref={(el) => { paddles.current[i] = el; }} className="absolute -top-[86px] z-10" style={{ opacity: 0, perspective: 400 }}>
                    <Paddle sig={sigs[i]} num={mgr.num} mine={mgr.mine} />
                  </div>
                  <div className={cn("flex w-full flex-col items-center rounded-2xl border-2 bg-black/30 px-1 pb-2 pt-3", mgr.mine ? "border-brand-yellow" : "border-white/20")}>
                    <DuelAvatar customization={mgr.look} size="md" />
                    <p className={cn("mt-1.5 w-full truncate text-center text-[11px] font-black", mgr.mine ? "text-brand-yellow" : "text-white/85")}>{mgr.mine ? "YOU" : mgr.name}</p>
                    <span className="mt-1 rounded-full bg-black/60 px-2 text-[10px] font-black text-white">€350M</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {screen === "reveal" && (
          <div className="flex flex-1 flex-col items-center">
            <span className="flex size-[84px] items-center justify-center rounded-full border-4 border-[#FF4B4B] bg-white/10 text-2xl font-black text-white/80">ÁP</span>
            <p className="mt-2 text-center text-[1.5rem] font-black uppercase leading-tight" style={poppins}>{AUCTION_LOT.name}</p>
            <span className="mt-2 rounded-[8px] bg-[#FF4B4B] px-2.5 py-1 text-[10px] font-black uppercase text-black">FWD</span>
            <div className="relative mt-4 flex items-stretch gap-3">
              <div className="rounded-[16px] bg-brand-yellow px-5 py-3 text-center text-black">
                <p className="text-[10px] font-black uppercase text-black/60">True value</p>
                <p className="text-2xl font-black tabular-nums" style={poppins}>€95M</p>
              </div>
              <div className="relative rounded-[16px] bg-brand-green px-5 py-3 text-center">
                <p className="text-[10px] font-black uppercase text-white/70">Sold to you</p>
                <p className="text-2xl font-black tabular-nums" style={poppins}>€{AUCTION_LOT.price}M</p>
                <div className="absolute -right-6 -top-9 scale-75"><Paddle sig={sig} num={7} mine /></div>
              </div>
            </div>
            <span className="mt-3 rounded-full bg-brand-green px-3 py-1 text-[11px] font-black uppercase text-white">Bargain</span>
            <div className="relative mt-4 h-[120px] w-full">
              <span className="absolute bottom-3 left-1/2 h-[14px] w-[70px] -translate-x-1/2 rounded-[50%] border-2 border-black/40 bg-[#7A4E2C] shadow-md" aria-hidden />
              <div ref={ring} className="pointer-events-none absolute bottom-[-12px] left-1/2 size-16 -translate-x-1/2 rounded-full border-4" style={{ borderColor: beatSig.accent, opacity: 0 }} />
              <div ref={gavel} className="pointer-events-none absolute bottom-[22px] left-[calc(50%-80px)] h-[60px] w-[96px]" style={{ opacity: 0, transformOrigin: "6px 30px" }} aria-hidden>
                <svg viewBox="0 0 96 60" className="size-full overflow-visible">
                  <rect x="0" y="26.5" width="70" height="7" rx="3.5" fill="#8A5A33" stroke="#3B2414" strokeWidth="1.2" />
                  <rect x="64" y="6" width="26" height="48" rx="6" fill="#A86B3C" stroke="#3B2414" strokeWidth="1.6" />
                  <rect x="64" y="13" width="26" height="5" fill={beatSig.accent} />
                  <rect x="64" y="42" width="26" height="5" fill={beatSig.accent} />
                </svg>
              </div>
              <div ref={stamp} className="pointer-events-none absolute right-6 top-2 flex items-center gap-1 rounded-lg border-[3px] bg-black/85 px-2 py-1 text-[15px] font-black uppercase" style={{ borderColor: beatSig.accent, opacity: 0, ...poppins }}>
                <Icon className="size-4" style={{ color: beatSig.accent }} strokeWidth={3} /> Sold
              </div>
            </div>
          </div>
        )}
        {screen === "results" && (
          <div className="flex flex-1 flex-col">
            <p className="text-center text-[11px] font-black uppercase tracking-[0.25em] text-white/60">Final standings</p>
            <p className="mt-1 text-center text-2xl font-black uppercase text-brand-yellow" style={poppins}>Most profit: you</p>
            <div className="mt-3 flex gap-3">
              <div className="relative h-[250px] w-[150px] shrink-0 overflow-hidden rounded-xl bg-cover bg-center ring-2 ring-brand-yellow" style={{ backgroundImage: "url(/assets/stadium-green-vertical.webp)" }}>
                {XI.map(([x, y], k) => (
                  <span key={k} className="absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[9px] font-black text-black ring-2 ring-black/30" style={{ left: `${x}%`, top: `${y}%` }}>
                    {PLAYERS[(k * 3 + 2) % 16].split(" ")[1].slice(0, 3).toUpperCase()}
                  </span>
                ))}
              </div>
              <div ref={manager} className="relative w-[84px] self-end" style={{ opacity: 0 }}>
                <LockerRig customization={YOU.look} ball={items.ball} onRig={onRig} rest={rest} />
              </div>
            </div>
            <ol className="mt-3 space-y-1.5 text-[13px] font-bold">
              {[["1", YOU.name, "+€61M"], ["2", THIRD.name, "+€38M"], ["3", RIVAL.name, "−€12M"]].map(([r, n, p]) => (
                <li key={r} className={cn("flex items-center gap-2 rounded-xl px-3 py-1.5", r === "1" ? "bg-brand-yellow/20 ring-1 ring-brand-yellow" : "bg-white/[0.05]")}>
                  <span className="w-4 font-black">{r}</span><span className="flex-1 truncate">{n}</span><span className="tabular-nums">{p}</span>
                </li>
              ))}
            </ol>
            <div ref={chip} className="pointer-events-none absolute left-[176px] top-[96px]" style={{ opacity: 0 }}><MoveChip id={items.celebration} /></div>
          </div>
        )}
        <BeatStrip beats={["Showdown", `Reveal · ${BEATS.auctionReveal} s`, "Results"]} refs={(i) => (el) => { beats.current[i] = el; }} />
      </div>
    </SceneCard>
  );
}
