"use client";

import { Check, Swords, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { poppins, type Tone } from "../board.style";
import type { FxMoment } from "./useBoardFx";

const TONE_RING: Record<Tone, string> = { good: "ring-brand-green", bad: "ring-brand-red", gold: "ring-brand-yellow", info: "ring-brand-blue" };
const TONE_TITLE: Record<Tone, string> = { good: "text-brand-green-light", bad: "text-brand-red-light", gold: "text-brand-yellow", info: "text-white" };

/** One moment card (signed, right, wrong, VS, trophy, rent…) without its timing; MomentLayer plays them in turn. */
export function MomentCard({ m }: { m: Pick<FxMoment, "title" | "sub" | "art" | "icon" | "tone"> }) {
  return (
    <div className={cn("flex min-w-[9.5rem] max-w-[15rem] flex-col items-center rounded-3xl bg-surface-page px-4 pb-3 pt-2 text-center ring-[3px] lg:min-w-[13rem] lg:max-w-[20rem] lg:px-6 lg:pb-5", TONE_RING[m.tone])}>
      {m.art && <img src={m.art} alt="" className="-mt-8 size-20 object-contain lg:-mt-14 lg:size-36" />}
      {m.icon && (
        <span className={cn("mt-1 flex size-12 items-center justify-center rounded-full lg:size-16", m.icon === "right" ? "bg-brand-green text-black" : m.icon === "wrong" ? "bg-brand-red text-white" : "bg-brand-blue text-white")}>
          {m.icon === "right" ? <Check className="size-7 lg:size-9" strokeWidth={3} /> : m.icon === "wrong" ? <X className="size-7 lg:size-9" strokeWidth={3} /> : <Swords className="size-6 lg:size-8" />}
        </span>
      )}
      <p className={cn("mt-1 text-lg font-black uppercase leading-tight lg:text-3xl", TONE_TITLE[m.tone])} style={poppins}>{m.title}</p>
      {m.sub && <p className="mt-0.5 text-[11px] font-bold leading-snug text-white/80 lg:text-sm">{m.sub}</p>}
    </div>
  );
}
