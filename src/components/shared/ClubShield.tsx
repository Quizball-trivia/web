import { useMemo } from "react";

import { clubShield, type ShieldLook } from "@/lib/clubShield";
import { cn } from "@/lib/utils";

interface ClubShieldProps extends ShieldLook {
  /** Read by screen readers; leave it out where the club's name stands beside the shield. */
  name?: string;
  /** Sets the size, e.g. "size-8". Readable from 24 px. */
  className?: string;
}

/** Our own shield in a club's two colours with its letters. `clubLetters` (lib/clubs) gives the letters of any club. */
export function ClubShield({ first, second, pattern, letters, name = "", className }: ClubShieldProps) {
  const src = useMemo(() => clubShield({ first, second, pattern, letters }), [first, second, pattern, letters]);
  // eslint-disable-next-line @next/next/no-img-element -- drawn here, nothing is downloaded
  return <img src={src} alt={name} draggable={false} className={cn("shrink-0 object-contain", className)} />;
}
