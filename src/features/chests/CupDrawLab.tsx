"use client";

import { useState } from "react";

import { CrateReel } from "./CrateReel";
import type { Crate, CrateItem, CrateRarity } from "./crates.api";

const DRAWS = ["kickoff", "derby", "final"] as const;
const RARITY: readonly CrateRarity[] = ["common", "rare", "epic", "legendary"];

const prizeOf = (rarity: CrateRarity): CrateItem => ({
  key: `lab:${rarity}`, kind: "item", slot: "ball", part: "ball", itemId: "tricolour98",
  name: { en: `Lab ball (${rarity})` }, rarity, earnedOnly: false, acquire: "buy", owned: false, chance: 0,
});

const crateOf = (id: string): Crate => ({
  id, version: 1, name: { en: id }, price: 0, odds: { common: 0, rare: 0, epic: 0, legendary: 0 }, duplicateCoins: 0,
  available: true, duplicateChance: 0, items: [], special: null,
});

/** /dev/cup-draw: play the draw for each draw colour and prize rarity. */
export function CupDrawLab() {
  const params = typeof window === "undefined" ? null : new URLSearchParams(window.location.search);
  const [draw, setDraw] = useState<string>(params?.get("draw") ?? "derby");
  const [rarity, setRarity] = useState<CrateRarity>((params?.get("rarity") as CrateRarity) ?? "epic");
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true);

  return (
    <div className="flex min-h-dvh flex-col items-center gap-4 bg-surface-page p-6 font-poppins text-white">
      <h1 className="text-[20px] font-black uppercase">Cup Draw lab</h1>
      <div className="flex flex-wrap justify-center gap-2">
        {DRAWS.map((d) => <button key={d} type="button" onClick={() => setDraw(d)} className={`h-9 rounded-full px-4 text-[12px] font-bold uppercase ${draw === d ? "bg-white text-black" : "bg-white/10"}`}>{d}</button>)}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {RARITY.map((r) => <button key={r} type="button" onClick={() => setRarity(r)} className={`h-9 rounded-full px-4 text-[12px] font-bold uppercase ${rarity === r ? "bg-white text-black" : "bg-white/10"}`}>{r}</button>)}
      </div>
      <button type="button" onClick={() => { setRun((n) => n + 1); setPlaying(true); }} className="h-11 rounded-full bg-brand-yellow px-6 text-[13px] font-black uppercase text-black" data-lab-play>Play the draw</button>
      {playing && (
        <CrateReel key={`${run}-${draw}-${rarity}`} crate={crateOf(draw)} title={`${draw} draw`} prize={prizeOf(rarity)} nameOf={(i) => i.name.en ?? i.itemId}
          owner={null} skipLabel="Skip" onDone={() => setPlaying(false)} />
      )}
    </div>
  );
}
