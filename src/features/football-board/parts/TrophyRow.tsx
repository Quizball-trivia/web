import { cn } from "@/lib/utils";
import { TROPHY_ART, TROPHY_LOCKED } from "../board.art";

/** Three trophies: won in colour, the rest as flat silhouettes. */
export function TrophyRow({ count, className, size = "size-5" }: { count: number; className?: string; size?: string }) {
  return (
    <span className={cn("flex gap-0.5", className)}>
      {[0, 1, 2].map((i) => (
        <img key={i} src={i < count ? TROPHY_ART[i] : TROPHY_LOCKED[i]} alt="" aria-hidden className={cn(size, "object-contain", i >= count && "brightness-[1.8]")} />
      ))}
    </span>
  );
}
