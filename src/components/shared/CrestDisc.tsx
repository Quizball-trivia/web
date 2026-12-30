import type { CSSProperties, ReactEventHandler } from "react";

import { cn } from "@/lib/utils";

/**
 * A club crest on a white disc: many crests are dark (Dinamo Tbilisi, Juventus) and vanish on the navy UI. A shield we
 * drew has its own white edge and fills the whole place, so its letters stay readable.
 */
export function CrestDisc({
  src,
  alt = "",
  className,
  style,
  onError,
  loading,
}: {
  src: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  onError?: ReactEventHandler<HTMLImageElement>;
  loading?: "lazy" | "eager";
}) {
  const drawn = src.startsWith("data:");
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full", !drawn && "bg-white", className, drawn && "shadow-none")} style={style} data-crest-disc>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote club crest, small and fixed size */}
      <img src={src} alt={alt} onError={onError} loading={loading} draggable={false} className={cn("object-contain", drawn ? "size-full" : "size-[80%]")} />
    </span>
  );
}
