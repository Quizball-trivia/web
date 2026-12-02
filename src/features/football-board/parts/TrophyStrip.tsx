import type { BoardCopy } from "../board.copy";
import { TROPHY_ART } from "../board.art";

/** The three trophies with their names and, under each, the points it needs. */
export function TrophyStrip({ copy, targets }: { copy: BoardCopy; targets: readonly number[] }) {
  return (
    <div>
      <div className="flex items-center justify-between rounded-2xl bg-brand-blue px-3 py-3 text-xs font-bold text-white">
        {copy.trophies.map((t, i) => (
          <span key={t} className="flex flex-col items-center gap-1">
            <img src={TROPHY_ART[i]} alt="" className="size-14 object-contain" />{t}
            <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-xs font-black tabular-nums text-black">{copy.points(targets[i])}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
