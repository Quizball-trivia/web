import { cn } from "@/lib/utils";

/*
 * Static Football Chess boards: the 9 × 11 pitch with two 7-a-side line-ups, and the half pitch each formation card
 * draws. Rows count from a team's own goal line (1) to the halfway row (6); columns 1–9 from the left.
 */

export type ChessPosition = "keeper" | "defender" | "playmaker" | "winger" | "striker";
type Spot = [row: number, col: number, pos: ChessPosition];

export const POSITION_COLOR: Record<ChessPosition, string> = {
  keeper: "#FF9600",
  defender: "#1CB0F6",
  playmaker: "#CE82FF",
  winger: "#58CC02",
  striker: "#FF4B4B",
};

export type FormationId = "balanced" | "fortress" | "counter" | "control" | "strikePair" | "allOut";

export const FORMATIONS: Record<FormationId, { shape: string; spots: Spot[] }> = {
  balanced: { shape: "2-3-1", spots: [[1, 5, "keeper"], [2, 3, "defender"], [2, 7, "defender"], [4, 2, "winger"], [4, 5, "playmaker"], [4, 8, "winger"], [5, 5, "striker"]] },
  fortress: { shape: "3-2-1", spots: [[1, 5, "keeper"], [2, 3, "defender"], [2, 5, "defender"], [2, 7, "defender"], [4, 4, "playmaker"], [4, 6, "playmaker"], [5, 5, "striker"]] },
  counter: { shape: "3-2-1", spots: [[1, 5, "keeper"], [2, 3, "defender"], [2, 5, "defender"], [2, 7, "defender"], [4, 4, "playmaker"], [4, 6, "winger"], [5, 5, "striker"]] },
  control: { shape: "2-3-1", spots: [[1, 5, "keeper"], [2, 3, "defender"], [2, 7, "defender"], [4, 4, "playmaker"], [4, 6, "playmaker"], [4, 8, "winger"], [5, 5, "striker"]] },
  strikePair: { shape: "2-2-2", spots: [[1, 5, "keeper"], [2, 3, "defender"], [2, 7, "defender"], [4, 4, "playmaker"], [4, 7, "winger"], [5, 4, "striker"], [5, 6, "striker"]] },
  allOut: { shape: "1-3-2", spots: [[1, 5, "keeper"], [2, 5, "defender"], [4, 2, "winger"], [4, 5, "playmaker"], [4, 8, "winger"], [5, 4, "striker"], [5, 6, "striker"]] },
};

const SHIRT: Record<ChessPosition, number[]> = { keeper: [1], defender: [4, 5, 3], playmaker: [10, 8], winger: [11, 7], striker: [9, 20] };
const shirts = (spots: Spot[]) => {
  const used: Partial<Record<ChessPosition, number>> = {};
  return spots.map(([, , pos]) => { const k = used[pos] ?? 0; used[pos] = k + 1; return SHIRT[pos][k] ?? 0; });
};

const CELL = 32;
const TOP = 14;
const W = 9 * CELL;
const H = 11 * CELL;
const LINE = "rgba(255,255,255,0.6)";
const YOU = "#1645FF";
const RIVAL = "#FF4B4B";

const x = (col: number) => (col - 0.5) * CELL;
/** `row` from the bottom team's goal line; the top team's rows are mirrored. */
const y = (row: number) => TOP + (11 - row + 0.5) * CELL;

function Goal({ bottom }: { bottom: boolean }) {
  const gy = bottom ? TOP + H : 2;
  return (
    <g>
      <rect x={3 * CELL} y={gy} width={3 * CELL} height={12} rx={2} fill="rgba(255,255,255,0.12)" stroke={LINE} strokeWidth={2} />
      {[4, 5].map((c) => <line key={c} x1={c * CELL} y1={gy} x2={c * CELL} y2={gy + 12} stroke={LINE} strokeWidth={1} />)}
    </g>
  );
}

function Token({ cx, cy, fill, text, n }: { cx: number; cy: number; fill: string; text: string; n: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={11.5} fill={fill} stroke="#071013" strokeWidth={2} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={text} fontFamily="Poppins, sans-serif">{n}</text>
    </g>
  );
}

/** The full board: your Balanced line-up (yellow, bottom) against a Counter (blue, top); your winger shows his run. */
export function ChessPitch({ className, label }: { className?: string; label: string }) {
  const mine = FORMATIONS.balanced.spots;
  const theirs = FORMATIONS.counter.spots;
  const mineNo = shirts(mine);
  const theirNo = shirts(theirs);
  const winger: [number, number] = [4, 8];
  const run = [5, 6, 7, 8];
  return (
    <svg viewBox={`0 0 ${W} ${H + TOP * 2}`} role="img" aria-label={label} className={cn("block h-auto w-full", className)}>
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={0} y={TOP + i * CELL} width={W} height={CELL} fill={i % 2 ? "#2D950B" : "#33A40D"} />
      ))}
      <g fill="none" stroke={LINE} strokeWidth={2}>
        <rect x={1} y={TOP + 1} width={W - 2} height={H - 2} rx={3} />
        <line x1={0} y1={TOP + H / 2} x2={W} y2={TOP + H / 2} />
        <circle cx={W / 2} cy={TOP + H / 2} r={36} />
        <rect x={2 * CELL} y={TOP} width={5 * CELL} height={2 * CELL} />
        <rect x={2 * CELL} y={TOP + 9 * CELL} width={5 * CELL} height={2 * CELL} />
      </g>
      <g stroke="rgba(0,0,0,0.08)" strokeWidth={1}>
        {Array.from({ length: 8 }, (_, i) => <line key={i} x1={(i + 1) * CELL} y1={TOP} x2={(i + 1) * CELL} y2={TOP + H} />)}
      </g>
      <Goal bottom={false} />
      <Goal bottom />
      {run.map((row) => (
        <g key={row}>
          <rect x={x(winger[1]) - CELL / 2 + 2} y={y(row) - CELL / 2 + 2} width={CELL - 4} height={CELL - 4} rx={5} fill="rgba(255,255,255,0.12)" />
          <circle cx={x(winger[1])} cy={y(row)} r={4} fill="#FFFFFF" />
        </g>
      ))}
      {theirs.map(([row, col], i) => <Token key={`r${i}`} cx={x(10 - col)} cy={y(12 - row)} fill={RIVAL} text="#FFFFFF" n={theirNo[i]} />)}
      {mine.map(([row, col], i) => <Token key={`y${i}`} cx={x(col)} cy={y(row)} fill={YOU} text="#FFFFFF" n={mineNo[i]} />)}
      <circle cx={x(winger[1])} cy={y(winger[0])} r={16} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeDasharray="4 3" />
    </svg>
  );
}

/** A formation on your own half: the five rows up to the halfway line, dots coloured by position. */
export function FormationPitch({ id, className }: { id: FormationId; className?: string }) {
  const cell = 10;
  return (
    <svg viewBox="0 0 90 58" className={cn("block h-auto w-full", className)} aria-hidden>
      <rect x={0} y={0} width={90} height={50} rx={3} fill="#2D950B" />
      <g fill="none" stroke={LINE} strokeWidth={1}>
        <line x1={0} y1={0.5} x2={90} y2={0.5} strokeDasharray="3 2" />
        <rect x={20} y={30} width={50} height={20} />
        <rect x={30} y={50} width={30} height={6} rx={1} />
      </g>
      {FORMATIONS[id].spots.map(([row, col, pos], i) => (
        <circle key={i} cx={(col - 0.5) * cell} cy={(5 - row + 0.5) * cell} r={3.8} fill={POSITION_COLOR[pos]} stroke="#071013" strokeWidth={1} />
      ))}
    </svg>
  );
}
