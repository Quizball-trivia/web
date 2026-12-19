import { cn } from "@/lib/utils";
import { leagueLogo, SQUARE_ART } from "../board.art";
import { BOARD, cellOf } from "../board.rules";
import { SQUARE_TONE } from "../board.style";

/** The real board in small, without names: the same squares in the same places, for pictures of the game. */
export function MiniBoard() {
  return (
    <div className="grid size-full grid-cols-6 grid-rows-6 gap-[0.5cqw] rounded-[2cqw] bg-brand-blue p-[0.9cqw]">
      {BOARD.map((square, i) => {
        const { row, col } = cellOf(i);
        const logo = square.kind === "league" && square.league ? leagueLogo(square.league) : null;
        return (
          <div key={i} className="relative flex items-center justify-center overflow-hidden rounded-[1cqw] bg-surface-page-alt pt-[0.8cqw]" style={{ gridRow: row + 1, gridColumn: col + 1 }}>
            <span className={cn("absolute inset-x-0 top-0 h-[1.1cqw]", SQUARE_TONE[square.kind].strip)} />
            {logo
              ? <span className="flex size-[5.6cqw] items-center justify-center rounded-[1cqw] bg-white p-[0.6cqw]"><img src={logo} alt="" className="size-full object-contain" /></span>
              : <img src={SQUARE_ART[square.kind] ?? SQUARE_ART.challenge} alt="" className="size-[6.2cqw] object-contain" />}
          </div>
        );
      })}
      <div className="overflow-hidden rounded-[1.4cqw] bg-brand-green-deep bg-cover bg-center saturate-[0.75] brightness-[0.85]" style={{ gridRow: "2 / span 4", gridColumn: "2 / span 4", backgroundImage: "url(/assets/stadium-green.webp)" }} />
    </div>
  );
}
