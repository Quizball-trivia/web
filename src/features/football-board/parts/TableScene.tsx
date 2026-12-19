"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Loader2, Pointer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { playBoardSfx } from "../board.sounds";
import { BOARD, cellOf } from "../board.rules";
import { poppins, seatTone } from "../board.style";
import type { DiceView } from "../fx/DiceStage";
import { MiniBoard } from "./MiniBoard";
import { Chair, FLICK_S, SeatedArms, SeatedBody, createSitter, poseSitter, startFlick, type Sitter } from "./SeatedPlayer";
import { BOARD_SIDE, CY, DIE_UNIT, PERSPECTIVE, SCENE_H, SEATS, TABLE_D, TILT, onTable } from "./tableScene.geometry";

// three.js only runs in the browser.
const DiceStage = dynamic(() => import("../fx/DiceStage"), { ssr: false });

export interface TableSeat {
  key: string;
  /** Someone sits here. */
  joined: boolean;
  /** Shown as a silhouette: who sat down is not said until the table is found. */
  hidden: boolean;
  customization: AvatarCustomization | null;
  name: string | null;
}

/** The die's square stage over the board; its camera is the one the tilted board is drawn with, so the die lies on it. */
const STAGE = 72;
const RAD = (TILT * Math.PI) / 180;
const CAMERA_D = PERSPECTIVE / DIE_UNIT;
const VIEW: DiceView = {
  position: [0, CAMERA_D * Math.cos(RAD), CAMERA_D * Math.sin(RAD)],
  fov: (2 * Math.atan(STAGE / 2 / PERSPECTIVE) * 180) / Math.PI,
  lookZ: 0,
};

/** One turn: the die slides to its roller, a finger flicks it, it tumbles, then the token walks. */
const OFFER_MS = 450;
const TUMBLE_MS = 1_650;
const STEP_MS = 210;
const REST_MS = [500, 1_300] as const;
/** How long the player's own turn waits for their throw before their figure flicks the die; shorter once they know how. */
const MY_TURN_MS = [4_200, 2_400] as const;

const plane = { left: "50%", transformOrigin: "50% 50%" } as const;
const tilted = (lift = 0) => `translate(-50%, -50%) translateY(${lift}cqw) perspective(${PERSPECTIVE}cqw) rotateX(${TILT}deg)`;

/**
 * The online table's search: everyone sits on chairs round a table with our board on it, and they warm up: they take
 * turns to flick the die and walk their token. Whoever joins takes a chair as a silhouette (no names until the table is
 * found, so nobody can tell people from computer players).
 */
export function TableScene({ seats, searching, found, throwHint }: { seats: TableSeat[]; searching: boolean; found: boolean; throwHint: string }) {
  const still = useReducedMotion() ?? false;
  const [sitters] = useState<Sitter[]>(() => SEATS.map((_, i) => createSitter(i)));
  const joinedKey = seats.map((s) => (s.joined ? 1 : 0)).join("");

  useEffect(() => {
    sitters.forEach((s, i) => { s.joined = joinedKey[i] === "1"; s.cheer = found; });
  }, [sitters, joinedKey, found]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (ms: number) => {
      const dt = Math.min(0.033, (ms - last) / 1000);
      last = ms;
      for (const s of sitters) poseSitter(s, ms / 1000, dt, still);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [sitters, still]);

  const [die, setDie] = useState({ key: 0, value: 5, seat: 0 });
  const [pos, setPos] = useState<number[]>(() => SEATS.map(() => 0));
  /** Nobody's turn yet; the player's turn (waiting for their throw); or a turn being played. */
  const [stage, setStage] = useState<"idle" | "mine" | "playing">("idle");
  const [offered, setOffered] = useState<number | null>(null);
  const [knowsHow, setKnowsHow] = useState(false);
  const timers = useRef<number[]>([]);
  const holding = useRef(false);
  const lastSeat = useRef(-1);

  // Let go anywhere: a press beside the die is not captured, and its release can land outside the scene.
  useEffect(() => {
    const release = () => { holding.current = false; };
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    return () => { window.removeEventListener("pointerup", release, true); window.removeEventListener("pointercancel", release, true); };
  }, []);

  useEffect(() => () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = []; }, []);

  /** The die leaves this seat's hand after `ms`; then it tumbles and the token walks. */
  const roll = useCallback((seat: number, ms: number, byHand: boolean) => {
    const value = 1 + Math.floor(Math.random() * 6);
    const at = (t: number, fn: () => void) => timers.current.push(window.setTimeout(fn, t));
    lastSeat.current = seat;
    setStage("playing");
    at(ms, () => setDie((d) => ({ key: d.key + 1, value, seat })));
    for (let k = 1; k <= value; k += 1) {
      at(ms + TUMBLE_MS + k * STEP_MS, () => {
        setPos((p) => p.map((x, i) => (i === seat ? (x + 1) % BOARD.length : x)));
        if (byHand) playBoardSfx("step");
      });
    }
    at(ms + TUMBLE_MS, () => setOffered(null));
    at(ms + TUMBLE_MS + (value + 1) * STEP_MS, () => setStage("idle"));
  }, []);
  const flick = useCallback((seat: number) => {
    startFlick(sitters[seat], performance.now() / 1000);
    roll(seat, FLICK_S * 1000, false);
  }, [sitters, roll]);

  // While the table fills, whoever sits there takes the next turn, in order round the table.
  useEffect(() => {
    if (still || !searching || stage !== "idle") return;
    const ids: number[] = [];
    const later = (ms: number) => {
      ids.push(window.setTimeout(() => {
        if (holding.current) { later(500); return; }
        const here = SEATS.map((_, i) => i).filter((i) => joinedKey[i] === "1");
        const seat = here.find((i) => i > lastSeat.current) ?? here[0];
        setOffered(seat);
        if (seat === 0) { setStage("mine"); return; }
        // The die may be grabbed while it slides to its roller: their flick waits for the hand to let go.
        const offer = () => { if (holding.current) ids.push(window.setTimeout(offer, 500)); else flick(seat); };
        ids.push(window.setTimeout(offer, OFFER_MS));
      }, ms));
    };
    later(REST_MS[0] + Math.random() * (REST_MS[1] - REST_MS[0]));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [still, searching, stage, joinedKey, flick]);

  useEffect(() => {
    if (!searching || stage !== "mine") return;
    let id = 0;
    const later = (ms: number) => { id = window.setTimeout(() => { if (holding.current) later(500); else flick(0); }, ms); };
    later(MY_TURN_MS[knowsHow ? 1 : 0]);
    return () => window.clearTimeout(id);
  }, [searching, stage, knowsHow, flick]);

  const canThrow = searching && !still && stage !== "playing";
  const myDie = SEATS[0].dieOnScreen;
  return (
    <div dir="ltr" className="relative w-full select-none [container-type:inline-size]" style={{ aspectRatio: `100 / ${SCENE_H}` }} aria-hidden>
      {/* Chairs and bodies, behind the table. */}
      {seats.map((seat, i) => (
        <div key={i} className={cn("absolute", SEATS[i].side ? "z-[12]" : "z-10", SEATS[i].mirrored && "-scale-x-100")} style={SEATS[i].box}>
          <Chair seat={i} taken={seat.joined} />
          <AnimatePresence>
            {seat.joined && (
              <motion.div key="body" className="absolute inset-0" initial={still ? { opacity: 0 } : { opacity: 0, y: "-14%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
                <SeatedBody customization={seat.customization} hidden={seat.hidden} seed={i} sitter={sitters[i]} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}

      {/* The table: its foot, the rim's thickness, the rim, the felt, then our board. */}
      <div className="absolute rounded-[50%] bg-black/50 blur-md" style={{ left: "18%", width: "64%", top: `${CY + 32}cqw`, height: "9cqw" }} />
      <div className="absolute z-20 bg-brand-gold-deep brightness-50" style={{ left: "43%", width: "14%", top: `${CY + 25}cqw`, height: "13cqw", clipPath: "polygon(18% 0, 82% 0, 70% 72%, 100% 100%, 0 100%, 30% 72%)" }} />
      <div className="absolute z-20 rounded-full bg-brand-gold-deep brightness-[0.6]" style={{ ...plane, top: `${CY}cqw`, width: `${TABLE_D}cqw`, height: `${TABLE_D}cqw`, transform: tilted(2.4) }} />
      <div className="absolute z-20 rounded-full bg-brand-gold-deep p-[2.2cqw]" style={{ ...plane, top: `${CY}cqw`, width: `${TABLE_D}cqw`, height: `${TABLE_D}cqw`, transform: tilted() }}>
        <div className="size-full rounded-full bg-brand-green-deep shadow-[inset_0_1cqw_3cqw_rgba(0,0,0,0.45)] saturate-[0.6] brightness-75" />
      </div>
      <div className="absolute z-20" style={{ ...plane, top: `${CY}cqw`, width: `${BOARD_SIDE}cqw`, height: `${BOARD_SIDE}cqw`, transform: tilted() }}>
        <MiniBoard />
      </div>

      {/* Found: the warm-up is over and every token goes back to Start. */}
      {seats.map((seat, i) => seat.joined && <Token key={`token-${i}`} seat={i} square={found ? 0 : pos[i]} walking={!found && stage === "playing" && die.seat === i} />)}

      {/* Arms rest on the table, so they are drawn over it. */}
      {seats.map((seat, i) => (
        <div key={`arms-${i}`} className={cn("pointer-events-none absolute z-30", SEATS[i].mirrored && "-scale-x-100")} style={SEATS[i].box}>
          <AnimatePresence>
            {seat.joined && (
              <motion.div key="arms" className="absolute inset-0" initial={still ? { opacity: 0 } : { opacity: 0, y: "-14%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
                <SeatedArms customization={seat.customization} hidden={seat.hidden} seed={i} sitter={sitters[i]} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}

      <div className={cn("absolute z-40", !canThrow && "pointer-events-none")} style={{ left: `${50 - STAGE / 2}cqw`, top: `${CY - STAGE / 2}cqw`, width: `${STAGE}cqw`, height: `${STAGE}cqw` }}
        onPointerDownCapture={() => { holding.current = true; }}>
        <DiceStage className="size-full" value={die.value} rollKey={die.key} canThrow={canThrow} view={VIEW} offer={offered === null ? null : SEATS[offered].offer}
          onThrow={() => { holding.current = false; playBoardSfx("roll"); setKnowsHow(true); roll(0, 0, true); }} />
      </div>
      {/* The player's turn: a finger shows the throw until they have done it once. */}
      {stage === "mine" && canThrow && !knowsHow && (
        <motion.div className="pointer-events-none absolute z-[56] text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)]" style={{ left: `${myDie.x}cqw`, top: `${myDie.y}cqw`, width: "8cqw" }}
          initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0], x: ["0cqw", "0cqw", "14cqw", "17cqw"], y: ["0cqw", "0cqw", "-3cqw", "-4cqw"], scale: [1.2, 0.95, 0.95, 1.1] }}
          transition={{ duration: 1.5, times: [0, 0.3, 0.75, 1], repeat: Infinity, delay: 0.3 }}>
          <Pointer className="size-full fill-white stroke-black" strokeWidth={1.5} />
        </motion.div>
      )}

      {/* Name plates over the heads, in each seat's colour; names only once the table is found. */}
      {seats.map((seat, i) => (
        <div key={`plate-${i}`} className="absolute z-50 flex justify-center" style={{ left: `${seat.joined ? Math.min(100 - 24, Math.max(0, SEATS[i].x - 12)) : SEATS[i].backrestX - 12}cqw`, width: "24cqw", top: `${SEATS[i].plateTop}cqw` }}>
          <span className={cn("max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-black leading-tight text-white sm:text-xs", seat.joined ? seatTone(i) : "bg-white/10")} style={poppins} dir="auto">
            {seat.joined ? (seat.hidden ? "…" : seat.name ?? "…") : <Loader2 className="my-px size-3 animate-spin text-white/60 motion-reduce:animate-none" />}
          </span>
        </div>
      ))}
      {searching && !still && <p className="absolute inset-x-0 bottom-0 z-20 text-center text-[11px] font-bold text-white/55 sm:text-xs" style={poppins}>{throwHint}</p>}
    </div>
  );
}

/** A seat's pawn on the board, upright, hopping square by square. */
function Token({ seat, square, walking }: { seat: number; square: number; walking: boolean }) {
  const { row, col } = cellOf(square);
  // Four pawns share a square two by two.
  const side = BOARD_SIDE / 6;
  const u = (col + 0.5 + (seat % 2 ? 0.2 : -0.2)) * side - BOARD_SIDE / 2;
  const v = (row + 0.5 + (seat > 1 ? 0.32 : -0.08)) * side - BOARD_SIDE / 2;
  const p = onTable(u, v);
  const w = 4.6 * p.k;
  return (
    <motion.div className="pointer-events-none absolute" style={{ zIndex: 31 + Math.round((v + BOARD_SIDE / 2) / 8), width: `${w}cqw`, height: `${w * 1.5}cqw` }} initial={false}
      animate={{ left: `${p.x - w / 2}cqw`, top: `${p.y - w * 1.4}cqw` }} transition={{ duration: STEP_MS / 1000, ease: "linear" }}>
      <motion.div key={square} className="size-full" initial={{ y: 0 }} animate={walking ? { y: ["0%", "-45%", "0%"] } : { y: 0 }} transition={{ duration: STEP_MS / 1000 }}>
        <svg viewBox="0 0 40 60" className="size-full overflow-visible">
          <ellipse cx="20" cy="55" rx="18" ry="5" className="fill-black/35" />
          <g className="stroke-white" strokeWidth="3" strokeLinejoin="round" style={{ fill: `hsl(var(${SEATS[seat].tone}))` }}>
            <path d="M6 54 Q6 46 13 43 L16 26 H24 L27 43 Q34 46 34 54 Z" />
            <circle cx="20" cy="16" r="12" />
          </g>
        </svg>
      </motion.div>
    </motion.div>
  );
}
