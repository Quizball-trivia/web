"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { ArrowBigLeft, ArrowBigRight, ArrowBigUp } from "lucide-react";
import type { ToyClub } from "./clubs";
import type { HeadKeys, Move, Press } from "./headKeys";
import { MOVES } from "./headKeys";
import type { Side } from "./headRules";
import s from "./headToy.module.css";

const ICON = { left: ArrowBigLeft, right: ArrowBigRight, jump: ArrowBigUp } as const;
export const KEYS: Record<"first" | "second" | "alone", Record<Move, string>> = {
  first: { left: "A", right: "D", jump: "W", kick: "S" }, second: { left: "←", right: "→", jump: "↑", kick: "↓" }, alone: { left: "←", right: "→", jump: "↑", kick: "↓" },
};

/** One player's four buttons. Every finger is followed by itself, and may slide from one button to the next. */
export function HeadPads({ side, people, club, names, keys }: { side: Side; people: 1 | 2; club: ToyClub; names: Record<Move, string>; keys: HeadKeys }) {
  const box = useRef<HTMLDivElement>(null);
  const touch = (event: PointerEvent) => {
    let found: Press | null = null, best = 26;
    for (const one of box.current?.querySelectorAll<HTMLElement>("[data-press]") ?? []) {
      const r = one.getBoundingClientRect(), far = Math.hypot(Math.max(r.left - event.clientX, 0, event.clientX - r.right), Math.max(r.top - event.clientY, 0, event.clientY - r.bottom));
      if (far < best) { best = far; found = one.dataset.press as Press; }
    }
    keys.hold(`p${event.pointerId}`, found, event.timeStamp);
  };
  useEffect(() => keys.watch(() => { for (const one of box.current?.querySelectorAll<HTMLElement>("[data-press]") ?? []) one.toggleAttribute("data-on", keys.has(one.dataset.press as Press)); }), [keys]);
  const letGo = (event: PointerEvent) => keys.hold(`p${event.pointerId}`, null, event.timeStamp);
  const labels = KEYS[people === 1 ? "alone" : side === "left" ? "first" : "second"];
  return (
    <div
      ref={box} className={s.pads} data-side={side} style={{ "--a": club.a, "--b": club.b } as React.CSSProperties}
      onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); touch(event); }}
      onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) touch(event); }}
      onPointerUp={letGo} onPointerCancel={letGo} onLostPointerCapture={letGo} onContextMenu={(event) => event.preventDefault()}
    >
      {MOVES.map((move) => {
        const Icon = move === "kick" ? null : ICON[move];
        return <div key={move} className={s.pad} data-press={`${side}:${move}`} data-move={move} aria-hidden>{Icon ? <Icon /> : <i />}<span>{names[move]}</span><kbd>{labels[move]}</kbd></div>;
      })}
    </div>
  );
}
