import { cn } from "@/lib/utils";
import { leagueLogo, SQUARE_ART } from "../board.art";
import { poppins } from "../board.style";

/** A league as players know it: its logo on a white badge (the logos are made for light backgrounds), else its short name. */
export function LeagueMark({ league, short, className }: { league: string; short: string; className?: string }) {
  const src = leagueLogo(league);
  if (league === "LEG") return <span className={cn("flex items-center justify-center rounded-lg bg-white/10 p-1", className)}><img src={SQUARE_ART.legend} alt={short} className="size-full object-contain" /></span>;
  if (!src) return <span className={cn("flex items-center justify-center rounded-lg bg-white text-[11px] font-black text-black lg:text-sm", className)} style={poppins}>{short}</span>;
  return (
    <span className={cn("flex items-center justify-center rounded-lg bg-white p-1", className)}>
      <img src={src} alt={short} className="size-full object-contain" />
    </span>
  );
}
