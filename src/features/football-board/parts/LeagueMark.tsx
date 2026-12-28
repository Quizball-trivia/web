"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { leagueLogo, SQUARE_ART } from "../board.art";
import { poppins } from "../board.style";

/** Three letters are smaller, or they break over two lines in a phone's square. */
const shortSize = (short: string) => (short.length > 2 ? "text-[9px] lg:text-sm" : "text-[11px] lg:text-sm");

/** A league as players know it: its logo on a white badge (the logos are made for light backgrounds), else its short name. */
export function LeagueMark({ league, short, className }: { league: string; short: string; className?: string }) {
  const src = leagueLogo(league);
  if (league === "LEG") return <span className={cn("flex items-center justify-center rounded-lg bg-white/10 p-1", className)}><img src={SQUARE_ART.legend} alt={short} className="size-full object-contain" /></span>;
  if (!src) return <span className={cn("flex items-center justify-center rounded-lg bg-white font-black text-black", shortSize(short), className)} style={poppins}>{short}</span>;
  return <LogoBadge src={src} short={short} className={className} />;
}

/** The short name shows until the logo has loaded, and stays if it never does (no empty white badge). */
function LogoBadge({ src, short, className }: { src: string; short: string; className?: string }) {
  const [shown, setShown] = useState<"loading" | "ok" | "failed">("loading");
  return (
    <span className={cn("relative flex items-center justify-center rounded-lg bg-white p-1", className)}>
      {shown !== "ok" && <span className={cn("absolute inset-0 flex items-center justify-center font-black text-black", shortSize(short))} style={poppins} aria-hidden={shown === "loading"}>{short}</span>}
      {shown !== "failed" && (
        <img src={src} alt={short} className={cn("size-full object-contain", shown === "loading" && "opacity-0")}
          ref={(img) => { if (img?.complete && img.naturalWidth > 0) setShown((s) => (s === "loading" ? "ok" : s)); }}
          onLoad={() => setShown("ok")} onError={() => setShown("failed")} />
      )}
    </span>
  );
}
