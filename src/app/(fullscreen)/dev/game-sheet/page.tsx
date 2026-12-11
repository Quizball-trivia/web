"use client";

import { notFound, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { SHEET_GAMES, SheetA, SheetB, SheetC, SheetD } from "@/features/play-redesign/sheets/GameSheets";

const OPTIONS = [
  { id: "a", label: "A · Clean card" },
  { id: "b", label: "B · Matchday" },
  { id: "c", label: "C · Tabs hub" },
  { id: "d", label: "D · Mode list" },
] as const;

export default function GameSheetDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Suspense><Gallery /></Suspense>;
}

function Gallery() {
  const params = useSearchParams();
  const router = useRouter();
  const v = params.get("v") ?? "a";
  const g = params.get("g") ?? "match";
  const tab = (params.get("tab") as "play" | "how" | "table" | null) ?? "play";
  const game = SHEET_GAMES[g] ?? SHEET_GAMES.match;
  const go = (next: Record<string, string>) => router.replace(`/dev/game-sheet?${new URLSearchParams({ v, g, tab, ...next })}`);
  const pill = (on: boolean) => `h-8 rounded-full px-3 font-poppins text-[11px] font-bold uppercase tracking-wide ${on ? "bg-brand-yellow text-black" : "bg-white/[0.08] text-white/60"}`;
  const sheet = v === "b" ? <SheetB game={game} /> : v === "c" ? <SheetC game={game} tab={tab} /> : v === "d" ? <SheetD game={game} /> : <SheetA game={game} />;
  return (
    <main className="min-h-screen bg-surface-page px-4 pb-16 pt-4">
      <div className="mx-auto flex max-w-3xl flex-wrap gap-1.5">
        {OPTIONS.map((o) => <button key={o.id} type="button" className={pill(v === o.id)} onClick={() => go({ v: o.id })}>{o.label}</button>)}
        <span className="mx-1 w-px bg-white/10" />
        {Object.values(SHEET_GAMES).map((x) => <button key={x.slug} type="button" className={pill(g === x.slug)} onClick={() => go({ g: x.slug })}>{x.title}</button>)}
        {v === "c" && <><span className="mx-1 w-px bg-white/10" />{(["play", "how", "table"] as const).map((t) => <button key={t} type="button" className={pill(tab === t)} onClick={() => go({ tab: t })}>{t}</button>)}</>}
      </div>
      <div className="mx-auto mt-6 w-full max-w-[440px]">
        {sheet}
      </div>
    </main>
  );
}
