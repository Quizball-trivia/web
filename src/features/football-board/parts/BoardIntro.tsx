"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { onlineCopy } from "@/features/online-kit/copy";
import { cn } from "@/lib/utils";
import { boardCopy } from "../board.copy";
import { targetsFor, type GameLength } from "../board.rules";
import { poppins, primaryButton, secondaryButton } from "../board.style";
import { BoardFrame } from "./BoardFrame";
import { Brand } from "./Brand";
import { CoinsLine } from "./CoinsLine";
import { LengthPicker } from "./LengthPicker";
import { RulesSheet } from "./RulesSheet";
import { TrophyStrip } from "./TrophyStrip";

/** The first screen: name, the rules in three steps, the trophies, game length, extra rules, kick off. The full rules
 *  open on demand (they are also behind the "?" during the game). */
export function BoardIntro({ locale, onStart, seats, party, length = "normal", onLength, extras = false, onExtras, online, onBack }: {
  locale: string; onStart: () => void; seats: number; party?: boolean; length?: GameLength; onLength?: (l: GameLength) => void; extras?: boolean; onExtras?: (on: boolean) => void;
  /** The real game's entry: Play online (the queue) and Play with friends (a room), instead of a local kick-off. */
  online?: { onFriends: () => void; onPractice: () => void; busy?: boolean; guest?: boolean };
  onBack?: () => void;
}) {
  const copy = boardCopy(locale);
  const [all, setAll] = useState(false);
  const targets = targetsFor(seats, length);
  return (
    <BoardFrame>
      {onBack && (
        <header className="flex h-10 items-center">
          <button type="button" onClick={onBack} aria-label={onlineCopy(locale).back} className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
            <ArrowLeft className="size-5" aria-hidden />
          </button>
        </header>
      )}
      <div className="m-auto w-full max-w-md text-center">
        <Brand copy={copy} className="text-4xl" />
        <p className="mt-1 text-sm font-bold text-white/60">{copy.tagline}</p>
        <ol className="mt-6 grid gap-2.5 text-left">
          {copy.rulesShort.map((r, i) => (
            <li key={i} className="flex gap-3 text-sm leading-snug text-white/85">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-green text-xs font-black text-black" style={poppins}>{i + 1}</span>{r}
            </li>
          ))}
        </ol>
        <div className="mt-4"><TrophyStrip copy={copy} targets={targets} /></div>
        {onLength && <div className="mt-4"><LengthPicker copy={copy} seats={seats} length={length} onLength={onLength} /></div>}
        {party && onExtras && (
          <label className={cn("mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-brand-blue p-3 text-left transition", extras ? "bg-brand-blue" : "bg-transparent hover:bg-white/5")}>
            <input type="checkbox" checked={extras} onChange={(e) => onExtras(e.target.checked)} className="size-5 shrink-0 accent-[hsl(var(--brand-green))]" />
            <span className="min-w-0">
              <span className="block text-sm font-black uppercase" style={poppins}>{copy.extrasName}</span>
              <span className={cn("block text-xs", extras ? "text-white/85" : "text-white/60")}>{copy.extrasHelp}</span>
            </span>
          </label>
        )}
        {online ? (
          <>
            <button type="button" onClick={onStart} disabled={online.busy} className={cn(primaryButton, "mt-5 w-full py-4 text-base")}>{copy.online.play}</button>
            <p className="mt-2 text-xs font-bold text-brand-yellow" style={poppins}><CoinsLine text={copy.online.coins} /></p>
            {online.guest && <p className="mt-0.5 text-xs font-bold text-white/60" style={poppins}>{copy.online.guestCoins}</p>}
            <button type="button" onClick={online.onFriends} className={cn(secondaryButton, "mt-3 w-full border-brand-blue bg-brand-blue hover:bg-brand-blue/85")}>{copy.online.friends}</button>
            <button type="button" onClick={online.onPractice} className={cn(secondaryButton, "mt-2 w-full")}>{copy.online.practice}</button>
          </>
        ) : (
          <button type="button" onClick={onStart} className={cn(primaryButton, "mt-5 w-full py-4 text-base")}>{copy.start}</button>
        )}
        <button type="button" onClick={() => setAll(true)} className={cn(secondaryButton, "mt-2 w-full")}>{copy.howToPlay}</button>
      </div>
      <AnimatePresence>{all && <RulesSheet copy={copy} targets={targets} party={!!party} extras={extras} onClose={() => setAll(false)} />}</AnimatePresence>
    </BoardFrame>
  );
}
