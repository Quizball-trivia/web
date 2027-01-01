"use client";

import { useEffect, useRef } from "react";

import { linesOf, under, type WheelStep } from "./wheelRules";
import { wheelTick } from "./wheelTick";
import s from "./careerWheel.module.css";

const C = 300, R = 288;
/** Neighbours never share a colour with 6 or 8 options. */
const PLAIN: ReadonlyArray<readonly [string, string]> = [["#1645ff", "#92c1ff"], ["#dc3e41", "#ffb3ae"], ["#1f8a3b", "#4bc81e"], ["#6a28b1", "#c79bff"]];
const at = (degrees: number, radius: number) => { const a = ((degrees - 90) * Math.PI) / 180; return `${(C + radius * Math.cos(a)).toFixed(2)} ${(C + radius * Math.sin(a)).toFixed(2)}`; };
const slice = (from: number, to: number, outer: number) => `M${C} ${C}L${at(from, outer)}A${outer} ${outer} 0 0 1 ${at(to, outer)}Z`;

/** The wheel of one step. A new `turn` spins it from `turn.from` to `turn.to`; `onStop` when it stands. */
export function Wheel({ step, turn, landed, ms, onStop }: { step: WheelStep; turn: { from: number; to: number } | null; landed: number | null; ms: number; onStop: () => void }) {
  const disc = useRef<SVGGElement>(null);
  const pointer = useRef<HTMLSpanElement>(null);
  const stop = useRef(onStop);
  const time = useRef(ms);
  useEffect(() => { stop.current = onStop; time.current = ms; });
  const count = step.options.length;
  const size = 360 / count;

  useEffect(() => {
    const show = (angle: number) => disc.current?.setAttribute("transform", `rotate(${angle} ${C} ${C})`);
    if (!turn) { show(0); return; }
    let frame = 0;
    const ms = time.current;
    let start: number | null = null;
    let last = under(turn.from, count);
    const run = (now: number) => {
      start ??= now;
      const k = Math.min(1, (now - start) / ms);
      // Fast off the mark, then a long roll-out: the last clicks come one by one.
      const eased = 1 - (1 - k) ** 3.4;
      const angle = turn.from + (turn.to - turn.from) * eased;
      show(angle);
      const now_ = under(angle, count);
      if (now_ !== last) {
        last = now_;
        const speed = (1 - k) ** 2;
        wheelTick(speed);
        pointer.current?.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${-10 - 16 * speed}deg)` }, { transform: "rotate(0deg)" }], { duration: 90 + 90 * (1 - speed), easing: "ease-out" });
      }
      if (k < 1) frame = requestAnimationFrame(run);
      else stop.current();
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [turn, count]);

  return (
    <div className={s.wheel} data-landed={landed ?? undefined}>
      <span ref={pointer} className={s.pointer} aria-hidden />
      <svg viewBox="0 0 600 600" aria-hidden>
        <circle cx={C} cy={C} r={298} fill="#fdeec2" />
        <circle cx={C} cy={C} r={R} fill="#03101f" />
        <g ref={disc}>
          {step.options.map((option, i) => {
            const [a, b] = option.colors ?? PLAIN[i % PLAIN.length]!;
            const lines = linesOf(option.label);
            const font = lines.some((line) => line.length > 11) ? 23 : 27;
            return (
              <g key={option.label} opacity={landed === null || landed === i ? 1 : 0.32}>
                <path d={slice((i - 0.5) * size, (i + 0.5) * size, R)} fill={b} />
                <path d={slice((i - 0.5) * size, (i + 0.5) * size, R - 15)} fill={a} stroke="#03101f" strokeWidth={3} />
                <text transform={`rotate(${i * size} ${C} ${C})`} textAnchor="middle" fill="#fff" fontSize={font} fontWeight={800} className={s.label}>
                  {lines.map((line, at_) => <tspan key={line} x={C} y={66 + at_ * font * 1.12}>{line}</tspan>)}
                </text>
              </g>
            );
          })}
          {step.options.map((option, i) => <circle key={option.label} cx={at((i + 0.5) * size, 293).split(" ")[0]} cy={at((i + 0.5) * size, 293).split(" ")[1]} r={6} fill="#03101f" />)}
        </g>
        <circle cx={C} cy={C} r={74} fill="#03101f" />
        <circle cx={C} cy={C} r={62} fill="#fdeec2" />
      </svg>
    </div>
  );
}
