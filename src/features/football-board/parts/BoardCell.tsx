import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import { SQUARE_ART } from "../board.art";
import { BOARD, cellOf, l10n, setsOf, type BoardState, type PackIndex } from "../board.rules";
import { SQUARE_TONE, seatTone } from "../board.style";
import { squareInfo } from "../board.text";
import { LeagueMark } from "./LeagueMark";

const CORNERS = new Set(["start", "jail", "market", "toJail"]);
const LABEL_TONE: Record<string, string> = { start: "text-brand-green-light", luck: "text-brand-green-light", jail: "text-brand-red-light", toJail: "text-brand-red-light", badLuck: "text-brand-red-light", market: "text-brand-orange", challenge: "text-brand-yellow", legend: "text-brand-purple" };

/** The label's size: as the square allows, smaller when its longest word (or all of it, on one line) would not fit. */
const labelSize = (text: string, oneLine: boolean) => {
  const longest = oneLine ? text.length : Math.max(...text.split(" ").map((w) => w.length));
  return `clamp(7px, ${(140 / longest).toFixed(1)}cqw, clamp(8px, 12cqmin, 12px))`;
};

/** One square of the ring: its logo or icon and its name, over a lane for the tokens. On desktop also
 *  who owns some there (seat dots, ringed for a set); footballers left and the owners in full are in the square sheet. */
export function BoardCell({ square, state, idx, copy, locale, active, occupied, onInfo }: { square: number; state: BoardState; idx: PackIndex; copy: BoardCopy; locale: string; active: boolean; occupied: boolean; onInfo: (square: number) => void }) {
  const sq = BOARD[square];
  const { row, col } = cellOf(square);
  const isLeague = sq.kind === "league" || sq.kind === "legend";
  const league = sq.league ? idx.leagues.get(sq.league) : null;
  const owners = sq.league
    ? state.seats.map((seat, i) => ({ seat: i, count: seat.owned.filter((id) => idx.players.get(id)!.league === sq.league).length, set: setsOf(state, idx, i).includes(sq.league!) })).filter((o) => o.count > 0)
    : [];
  const label = league ? (sq.kind === "legend" ? copy.squares.legend : l10n(league.name, locale)) : copy.squares[sq.kind as keyof BoardCopy["squares"]];
  const short = league && sq.kind === "league" ? league.short : copy.squaresShort[sq.kind as keyof BoardCopy["squaresShort"]];
  return (
    <button
      type="button"
      onClick={() => onInfo(square)}
      title={`${label}: ${squareInfo(square, idx, copy, locale, state.config).help}`}
      aria-label={label}
      className={cn(
        // Sized as a container: logo, icon and name scale with the square itself, whatever the layout around it.
        "relative flex flex-col overflow-hidden rounded-md bg-surface-page-alt text-center hover:bg-surface-page-alt/70 transition [container-type:size] lg:rounded-lg",
        active && "z-[5] ring-2 ring-brand-yellow",
      )}
      style={{ gridRow: row + 1, gridColumn: col + 1 }}
    >
      <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 h-[8%] min-h-1", SQUARE_TONE[sq.kind].strip)} />
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 pt-[6%]">
        {isLeague && sq.kind === "league" ? (
          <LeagueMark league={sq.league!} short={league!.short} className={occupied ? "size-[28cqmin]" : "size-[40cqmin]"} />
        ) : (
          <img src={SQUARE_ART[sq.kind]} alt="" className={cn("object-contain", occupied ? "size-[28cqmin]" : CORNERS.has(sq.kind) ? "size-[46cqmin]" : "size-[38cqmin]")} />
        )}
        {[{ text: short, at: "line-clamp-2 lg:hidden" }, { text: label, at: "hidden lg:line-clamp-2" }].map(({ text, at }) => (
          <span key={at} className={cn("max-w-full shrink-0 break-words font-bold leading-tight", at, sq.kind === "start" && "whitespace-nowrap tracking-tight", LABEL_TONE[sq.kind] ?? "text-white/80")}
            style={{ fontSize: labelSize(text, sq.kind === "start") }}>{text}</span>
        ))}
        {isLeague && owners.length > 0 && (
          <span aria-hidden className="hidden gap-0.5 [@container(min-height:118px)]:flex">
            {owners.map((o) => (
              <span key={o.seat} className={cn("flex h-2.5 min-w-2.5 items-center justify-center rounded-full px-0.5 text-[7px] font-black leading-none text-white lg:h-3.5 lg:min-w-3.5 lg:text-[9px]", seatTone(o.seat), o.set && "ring-1 ring-brand-yellow")}>{o.count > 1 ? o.count : ""}</span>
            ))}
          </span>
        )}
      </div>
      {/* The token lane opens only under a token, so an empty square keeps its logo and name centred. */}
      <span aria-hidden className={cn("shrink-0 transition-[height] duration-300", occupied ? "h-[34%]" : "h-0")} />
    </button>
  );
}
