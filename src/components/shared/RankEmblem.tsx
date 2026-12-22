import Image from "next/image";

import { EMBLEM } from "@/features/showdown/emblems";
import { cn } from "@/lib/utils";

/** A rank's own badge; nothing for a player without a rank. `label` names it where the tier is not written beside it. Pictures are 192 px, for sizes up to 64. */
export function RankEmblem({ tier, label = "", className }: { tier: string | null | undefined; label?: string; className?: string }) {
  if (!tier || !Object.hasOwn(EMBLEM, tier)) return null;
  return (
    <Image
      unoptimized
      width={96}
      height={96}
      src={`/dev-emblems/patch/s/${EMBLEM[tier as keyof typeof EMBLEM]}.webp`}
      alt={label}
      title={label || undefined}
      className={cn("shrink-0 object-contain", className)}
      data-rank-emblem={tier}
    />
  );
}
