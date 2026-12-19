"use client";

// Dev harness: Football Treble's search table in every state, no backend. ?n=1-4 people, ?found=1.
import { useState } from "react";
import { notFound, useSearchParams } from "next/navigation";
import { TableScene, type TableSeat } from "@/features/football-board/parts/TableScene";

const PEOPLE: Array<Pick<TableSeat, "name" | "customization">> = [
  { name: "You", customization: { skin: "skin_male_dark", jersey: "jersey_yellow", hair: "hair_cornrows" } },
  { name: "Player Two", customization: { skin: "skin_male_white", jersey: "jersey_red", hair: "hair_boy_basic" } },
  { name: "A very long player name", customization: { skin: "skin_male_dark_alt", jersey: "jersey_blue", hair: "hair_wave" } },
  { name: "Four", customization: { skin: "skin_male_white_alt", jersey: "jersey_violet", hair: "hair_boy_basic" } },
];

export default function DevTrebleSearchPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const params = useSearchParams();
  const [n, setN] = useState(Number(params.get("n") ?? 1));
  const [found, setFound] = useState(params.get("found") === "1");
  const seats: TableSeat[] = PEOPLE.map((p, i) => ({ key: String(i), joined: i < n, hidden: i > 0 && !found, customization: i === 0 || found ? p.customization : null, name: i === 0 || found ? p.name : null }));
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface-page p-4 text-white">
      <div className="w-full" style={{ maxWidth: "min(34rem, calc((100dvh - 8rem) / 0.92))" }}>
        <TableScene seats={seats} searching={!found} found={found} throwHint="Drag & throw the die" />
      </div>
      <div className="flex gap-2 text-sm font-bold">
        {[1, 2, 3, 4].map((k) => <button key={k} type="button" className="rounded-lg bg-white/15 px-3 py-2" onClick={() => setN(k)}>{k}</button>)}
        <button type="button" className="rounded-lg bg-white/15 px-3 py-2" onClick={() => setFound((f) => !f)}>{found ? "Search" : "Found"}</button>
      </div>
    </div>
  );
}
