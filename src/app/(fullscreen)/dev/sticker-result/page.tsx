"use client";

import Link from "next/link";
import { useState } from "react";

import { PaniniMoment, paniniDemoOn, setPaniniDemo } from "@/features/stickers/PaniniMoment";
import { SEASON_3_ENABLED } from "@/lib/config";

/**
 * /dev/sticker-result (local only): switch the Panini preview on, then finish any Season 3 game and the card moment
 * plays over that game's result screen (a random card, shown only, nothing granted). Real drops always show.
 */
export default function PaniniPreviewControls() {
  const [on, setOn] = useState(paniniDemoOn);
  const [play, setPlay] = useState(0);
  if (!SEASON_3_ENABLED) return null;
  const toggle = () => { setPaniniDemo(!on); setOn(!on); };
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface-page p-4 font-poppins text-white">
      <div className="w-full max-w-[460px] space-y-4 rounded-[20px] bg-[#13203A] p-5">
        <h1 className="text-[20px] font-extrabold uppercase">Shmanini after-game preview</h1>
        <p className="text-[13px] text-white/70">With the preview on, every finished game shows a Shmanini card over its result screen, so you can check each game. Real drops and earned packs show either way.</p>
        <button type="button" onClick={toggle} data-demo-toggle={on ? "on" : "off"}
          className={on ? "h-11 w-full rounded-[12px] bg-brand-yellow font-bold uppercase text-black" : "h-11 w-full rounded-[12px] bg-white/10 font-bold uppercase text-white"}>
          Preview after every game: {on ? "ON" : "OFF"}
        </button>
        <button type="button" onClick={() => setPlay((n) => n + 1)} data-demo-play className="h-11 w-full rounded-[12px] bg-white/10 font-bold uppercase text-white hover:bg-white/15">
          Play the moment here
        </button>
        <Link href="/play" className="block text-center text-[13px] font-semibold text-white/70 underline">Go to Play</Link>
      </div>
      {play > 0 && <PaniniMoment key={play} forcePreview onClose={() => setPlay(0)} />}
    </div>
  );
}
