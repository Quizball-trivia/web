import type { BoardCopy } from "../board.copy";
import { SQUARE_ART } from "../board.art";
import type { BoardConfig } from "../board.rules";
import { poppins } from "../board.style";
import { squareHelp } from "../board.text";
import { LeagueMark } from "./LeagueMark";

const GUIDE = ["start", "league", "legend", "challenge", "luck", "badLuck", "market", "toJail", "jail"] as const;

/** What every kind of square does, with its icon. */
export function SquareGuide({ copy, config }: { copy: BoardCopy; config?: Pick<BoardConfig, "doubleOrNothing" | "rivalCards"> }) {
  return (
    <ul className="grid gap-2">
      {GUIDE.map((kind) => (
        <li key={kind} className="flex items-start gap-3 rounded-xl bg-surface-page-alt p-2">
          <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/10">
            {kind === "league" ? <LeagueMark league="ENG" short="PL" className="size-10" /> : <img src={SQUARE_ART[kind]} alt="" className="size-9 object-contain" />}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-black" style={poppins}>{kind === "league" ? copy.leagueSquare : copy.squares[kind]}</span>
            <span className="block text-xs leading-snug text-white/75">{squareHelp(kind, copy, config)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
