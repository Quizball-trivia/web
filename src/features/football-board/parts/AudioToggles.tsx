"use client";

import { useState } from "react";
import { Music, SlidersHorizontal, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";

/** Music and sound on/off: two buttons in the header, folded into one menu on a phone so the header keeps its room. */
export function AudioToggles({ copy, music, sound, setMusic, setSound }: { copy: BoardCopy; music: boolean; sound: boolean; setMusic: (v: boolean) => void; setSound: (v: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const btn = "flex size-8 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/15";
  const toggles = (
    <>
      <button type="button" aria-label={copy.music} aria-pressed={music} onClick={() => setMusic(!music)} className={cn(btn, !music && "opacity-40")}><Music className="size-4" /></button>
      <button type="button" aria-label={copy.sound} aria-pressed={sound} onClick={() => setSound(!sound)} className={btn}>{sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}</button>
    </>
  );
  return (
    <>
      <span className="hidden items-center gap-1 sm:flex">{toggles}</span>
      <span className="relative sm:hidden">
        <button type="button" aria-label={copy.audio} aria-expanded={open} onClick={() => setOpen(!open)} className={btn}>
          {sound || music ? <SlidersHorizontal className="size-4" /> : <VolumeX className="size-4" />}
        </button>
        {open && <span className="absolute right-0 top-10 z-50 flex gap-1 rounded-full bg-surface-page-alt p-1 shadow-lg">{toggles}</span>}
      </span>
    </>
  );
}
