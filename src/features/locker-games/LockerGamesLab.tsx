"use client";

import { memo, useMemo, useState, type ReactNode } from "react";

import { RARITY_COLOR, type CosmeticItem } from "@/features/play-redesign/helplines/locker";
import { cn } from "@/lib/utils";
import { TifoPatch } from "./art";
import type { PlayMode } from "./clock";
import { YOU } from "./fixtures";
import { BALLS, ballSrc, CELEBRATIONS, celebrationSignature, ENTRANCES, tifoSignature } from "./items";
import type { Loadout } from "./SceneCard";
import { AuctionScene } from "./scenes/AuctionScene";
import { DartsScene } from "./scenes/DartsScene";
import { RaceScene } from "./scenes/RaceScene";
import { TenableScene } from "./scenes/TenableScene";
import { TttScene } from "./scenes/TttScene";

/** Memoised: replaying one scene re-renders only that scene. */
const Tenable = memo(TenableScene);
const Darts = memo(DartsScene);
const Race = memo(RaceScene);
const Auction = memo(AuctionScene);
const Ttt = memo(TttScene);

const poppins = { fontFamily: "'Poppins', sans-serif" };
const MODES: { id: PlayMode; label: string }[] = [
  { id: "full", label: "Full" },
  { id: "short", label: "Short" },
  { id: "off", label: "Off" },
];
const SCENES = ["tenable", "darts", "race", "auction", "ttt"] as const;
type SceneId = (typeof SCENES)[number];

/**
 * /dev/locker-games: one owned item, five games, five different ways to wear it. Pick a celebration, a ball and an
 * entrance from the real catalogue; every scene replays with them. Full / Short / Off is the viewer's setting for other
 * players' moments. Invented fixtures only.
 */
export function LockerGamesLab({ initial }: { initial?: Partial<Loadout> & { mode?: PlayMode } }) {
  const [items, setItems] = useState<Loadout>({ celebration: initial?.celebration ?? "samba", ball: initial?.ball ?? "goldflow26", tifo: initial?.tifo ?? "paper-rain" });
  const [mode, setMode] = useState<PlayMode>(initial?.mode ?? "full");
  const [replays, setReplays] = useState<Record<SceneId, number>>({ tenable: 0, darts: 0, race: 0, auction: 0, ttt: 0 });
  const onReplay = useMemo(
    () => Object.fromEntries(SCENES.map((id) => [id, () => setReplays((r) => ({ ...r, [id]: r[id] + 1 }))])) as Record<SceneId, () => void>,
    [],
  );
  const bumpAll = () => setReplays((r) => Object.fromEntries(SCENES.map((s) => [s, r[s] + 1])) as Record<SceneId, number>);
  const pick = (patch: Partial<Loadout>) => {
    setItems((s) => ({ ...s, ...patch }));
    bumpAll();
  };
  const sigs = useMemo(() => Object.fromEntries(ENTRANCES.map((t) => [t.id, tifoSignature(t.id, YOU.colors)])), []);

  return (
    <div className="min-h-dvh bg-surface-page-alt text-white" style={poppins}>
      <div className="z-50 border-b border-white/10 bg-surface-page-alt/95 backdrop-blur lg:sticky lg:top-0">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="mr-auto text-base font-black uppercase tracking-tight lg:text-lg">Your items, <span className="text-brand-green-light">every game its own way</span></h1>
            <span className="text-[10px] font-black uppercase tracking-wide text-white/50">Your rival&apos;s setting</span>
            <div className="flex rounded-full bg-white/[0.07] p-1" role="radiogroup" aria-label="Other players' moments">
              {MODES.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => { setMode(m.id); bumpAll(); }}
                  className={cn("h-8 rounded-full px-3.5 text-[11px] font-black uppercase tracking-wide", mode === m.id ? "bg-brand-yellow text-black" : "text-white/60")}>
                  {m.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={bumpAll} className="h-9 rounded-full bg-brand-green px-4 text-[11px] font-black uppercase tracking-wide text-white">Replay all</button>
          </div>
          <Picker label="Celebration" items={CELEBRATIONS} value={items.celebration} onPick={(celebration) => pick({ celebration })}
            art={(id) => {
              const s = celebrationSignature(id);
              const Icon = s.icon;
              return <span className="flex size-5 items-center justify-center rounded-full" style={{ background: s.accent }}><Icon className="size-3 text-black" strokeWidth={3} /></span>;
            }} />
          <Picker label="Ball" items={BALLS} value={items.ball} onPick={(ball) => pick({ ball })}
            // eslint-disable-next-line @next/next/no-img-element -- picker thumbnails
            art={(id) => <img src={ballSrc(id)} alt="" width={20} height={20} className="size-5" />} />
          <Picker label="Entrance" items={ENTRANCES} value={items.tifo} onPick={(tifo) => pick({ tifo })}
            art={(id) => <TifoPatch sig={sigs[id]} cols={sigs[id].sprite ? 30 : 10} rows={sigs[id].sprite ? 13 : 6} gap={false} className="h-5 w-8 rounded-sm" />} />
        </div>
      </div>
      <main className="mx-auto grid max-w-[1400px] grid-cols-1 gap-x-8 gap-y-10 px-4 py-6 md:grid-cols-2 xl:grid-cols-3">
        <Tenable items={items} mode={mode} replay={replays.tenable} onReplay={onReplay.tenable} />
        <Darts items={items} mode={mode} replay={replays.darts} onReplay={onReplay.darts} />
        <Race items={items} mode={mode} replay={replays.race} onReplay={onReplay.race} />
        <Auction items={items} mode={mode} replay={replays.auction} onReplay={onReplay.auction} />
        <Ttt items={items} mode={mode} replay={replays.ttt} onReplay={onReplay.ttt} />
        <aside className="flex max-w-[390px] flex-col gap-2 justify-self-center rounded-3xl border border-white/10 bg-white/[0.03] p-4 text-[12px] leading-relaxed text-white/70">
          <p className="text-sm font-black uppercase text-white">How to read this</p>
          <p>Each card is one game, drawn in that game&apos;s own look (Tenable uses the real tower component). The strip at the bottom of each scene names the beat that is playing.</p>
          <p><b className="text-white">Same item, different expression:</b> the celebration keeps its move, mark and colour; the ball keeps its pattern; the entrance keeps its colours and picture. Where a game has no place for an item, the card says so instead of forcing it.</p>
          <p><b className="text-white">Full / Short / Off</b> is your rival&apos;s setting for other players&apos; moments: the scenes show your items as they would see them (your own view always plays Full). Short is the 1 s version, Off a still with no figure on the board. Reduced motion always shows the still.</p>
          <p><b className="text-white">Timing is the game&apos;s own:</b> each beat in the strip is the real pause from the game&apos;s code (Tenable list end 5 s, Darts leg end 4 s, Horserace finale 3.5 s, Auction reveal 4.5 s, Tic Tac Toe line hold 1.8 s). A move longer than its beat is cut to its peak; full moves go to the results.</p>
          <p className="text-white/45">Invented players and lists only. Design: docs/season3/SHARED-LOCKER-PER-GAME.md.</p>
        </aside>
      </main>
    </div>
  );
}

function Picker({ label, items, value, onPick, art }: { label: string; items: CosmeticItem[]; value: string; onPick: (id: string) => void; art: (id: string) => ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[86px] shrink-0 text-[10px] font-black uppercase tracking-wide text-white/50">{label}</span>
      <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]" role="radiogroup" aria-label={label}>
        {items.map((it) => (
          <button key={it.id} type="button" role="radio" aria-checked={value === it.id} onClick={() => onPick(it.id)}
            className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-full pl-1.5 pr-2.5 text-[11px] font-bold", value === it.id ? "bg-white text-black" : "bg-white/[0.07] text-white/75 hover:bg-white/15")}>
            {art(it.id)}
            <span className="whitespace-nowrap">{it.name}</span>
            <span className="size-1.5 rounded-full" style={{ background: RARITY_COLOR[it.rarity] }} aria-hidden />
          </button>
        ))}
      </div>
    </div>
  );
}
