"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { MotionConfig, PresenceContext } from "motion/react";

import { cn } from "@/lib/utils";
import { QUIZ_MATCH_SNAPSHOT_T, QuizMatchClip } from "./QuizMatchClip";
import { SnippetFrameContext, type SnippetFrame } from "./snippetFrame";
import { Draft, SNAPSHOT_AT as Draft_AT } from "./snippets/Draft";
import { TicTacToe, SNAPSHOT_AT as TicTacToe_AT } from "./snippets/TicTacToe";
import { Auction, SNAPSHOT_AT as Auction_AT } from "./snippets/Auction";
import { Codenames, SNAPSHOT_AT as Codenames_AT } from "./snippets/Codenames";
import { PlayedForBoth, SNAPSHOT_AT as PlayedForBoth_AT } from "./snippets/PlayedForBoth";
import { Clues, SNAPSHOT_AT as Clues_AT } from "./snippets/Clues";
import { CareerPath, SNAPSHOT_AT as CareerPath_AT } from "./snippets/CareerPath";
import { CardDetective, SNAPSHOT_AT as CardDetective_AT } from "./snippets/CardDetective";
import { MissingXI, SNAPSHOT_AT as MissingXI_AT } from "./snippets/MissingXI";
import { PassChain, SNAPSHOT_AT as PassChain_AT } from "./snippets/PassChain";
import { GuessTheGoal, SNAPSHOT_AT as GuessTheGoal_AT } from "./snippets/GuessTheGoal";
import { Connections, SNAPSHOT_AT as Connections_AT } from "./snippets/Connections";
import { Tenable, SNAPSHOT_AT as Tenable_AT } from "./snippets/Tenable";
import { NameChain, SNAPSHOT_AT as NameChain_AT } from "./snippets/NameChain";
import { Minesweeper, SNAPSHOT_AT as Minesweeper_AT } from "./snippets/Minesweeper";
import { Darts, SNAPSHOT_AT as Darts_AT } from "./snippets/Darts";
import { WhatMinute, SNAPSHOT_AT as WhatMinute_AT } from "./snippets/WhatMinute";
import { ClosestWins, SNAPSHOT_AT as ClosestWins_AT } from "./snippets/ClosestWins";
import { MoneyDrop, SNAPSHOT_AT as MoneyDrop_AT } from "./snippets/MoneyDrop";
import { Horserace, SNAPSHOT_AT as Horserace_AT } from "./snippets/Horserace";
import { OddOneOut, SNAPSHOT_AT as OddOneOut_AT } from "./snippets/OddOneOut";
import { Countdown, SNAPSHOT_AT as Countdown_AT } from "./snippets/Countdown";
import { TrueFalse, SNAPSHOT_AT as TrueFalse_AT } from "./snippets/TrueFalse";
import { FreeKicks, SNAPSHOT_AT as FreeKicks_AT } from "./snippets/FreeKicks";
import { SquadSpin, SNAPSHOT_AT as SquadSpin_AT } from "./snippets/SquadSpin";
import { Treble, SNAPSHOT_AT as Treble_AT } from "./snippets/Treble";
import { FootballChess, SNAPSHOT_AT as FootballChess_AT } from "./snippets/FootballChess";
import { Ultimo, SNAPSHOT_AT as Ultimo_AT } from "./snippets/Ultimo";
import { SkyShot, SNAPSHOT_AT as SkyShot_AT } from "./snippets/SkyShot";

/*
 * One short looping gameplay snippet per game (one file each in ./snippets), drawn on a fixed 320×200 stage and scaled to fit.
 * Invented players, clubs and questions only — quiz content never goes in code.
 */

const STAGE_W = 320;
const STAGE_H = 200;

/** Every game's snippet and the step of it its Play-page snapshot holds (seconds for Quiz Match). */
const SNIPPETS: Record<string, { Snip: () => React.ReactElement; at: number }> = {
  match: { Snip: QuizMatchClip, at: QUIZ_MATCH_SNAPSHOT_T },
  "football-draft": { Snip: Draft, at: Draft_AT },
  "mini-football-grid": { Snip: TicTacToe, at: TicTacToe_AT },
  auction: { Snip: Auction, at: Auction_AT },
  "football-codenames": { Snip: Codenames, at: Codenames_AT },
  "shared-player": { Snip: PlayedForBoth, at: PlayedForBoth_AT },
  pistas: { Snip: Clues, at: Clues_AT },
  "daily-careerPath": { Snip: CareerPath, at: CareerPath_AT },
  "daily-cardDetective": { Snip: CardDetective, at: CardDetective_AT },
  "lab-missing-xi": { Snip: MissingXI, at: MissingXI_AT },
  "daily-passChain": { Snip: PassChain, at: PassChain_AT },
  "mini-guess-the-goal": { Snip: GuessTheGoal, at: GuessTheGoal_AT },
  "conexiones-futboleras": { Snip: Connections, at: Connections_AT },
  tenable: { Snip: Tenable, at: Tenable_AT },
  "name-chain": { Snip: NameChain, at: NameChain_AT },
  buscaminas: { Snip: Minesweeper, at: Minesweeper_AT },
  "football-darts-501": { Snip: Darts, at: Darts_AT },
  minuto: { Snip: WhatMinute, at: WhatMinute_AT },
  "daily-statSniper": { Snip: ClosestWins, at: ClosestWins_AT },
  "daily-moneyDrop": { Snip: MoneyDrop, at: MoneyDrop_AT },
  "football-horserace": { Snip: Horserace, at: Horserace_AT },
  "dato-falso-futbolero": { Snip: OddOneOut, at: OddOneOut_AT },
  "daily-countdown": { Snip: Countdown, at: Countdown_AT },
  "daily-trueFalse": { Snip: TrueFalse, at: TrueFalse_AT },
  "mini-final-third": { Snip: FreeKicks, at: FreeKicks_AT },
  "mini-squad-spin": { Snip: SquadSpin, at: SquadSpin_AT },
  "football-treble": { Snip: Treble, at: Treble_AT },
  "football-chess": { Snip: FootballChess, at: FootballChess_AT },
  ultimo: { Snip: Ultimo, at: Ultimo_AT },
  "sky-shot": { Snip: SkyShot, at: SkyShot_AT },
};

export const SNIPPET_SLUGS = Object.keys(SNIPPETS);
export const hasSnippet = (slug: string) => slug in SNIPPETS;

/** Nested AnimatePresence children mount at their end state; no motion component animates (static render). */
const STILL_PRESENCE = { id: "snapshot", initial: false, isPresent: true, custom: undefined, onExitComplete: undefined, register: () => () => {} } as const;
/**
 * After the first frame: a present parent that leaves entrance animations alone. Never swap to `null` here — motion's
 * usePresence returns early for a null context, so a mounted AnimatePresence would change its hook order.
 */
const LIVE_PRESENCE = { id: "snapshot-live", initial: undefined, isPresent: true, custom: undefined, onExitComplete: undefined, register: () => () => {} } as const;

/** Resuming from a snapshot: the first paint is that frame as it stood (no entrance animations), then it plays on. */
function FromFrame({ children }: { children: ReactNode }) {
  const [first, setFirst] = useState(true);
  useEffect(() => {
    const id = requestAnimationFrame(() => setFirst(false));
    return () => cancelAnimationFrame(id);
  }, []);
  // Same tree either way (a swapped wrapper would remount the snippet); motion reads presence only on mount.
  return <PresenceContext.Provider value={first ? STILL_PRESENCE : LIVE_PRESENCE}>{children}</PresenceContext.Provider>;
}

/**
 * Measures its own width and scales the 320×200 stage to fill it. `frame`: "still" holds the snapshot frame with no
 * timers, springs or CSS animation; "resume" plays live from that frame; none plays from the start. `at` picks another frame.
 */
export function SnippetStage({ slug, className, glow, frame, at: atOverride }: { slug: string; className?: string; glow?: string; frame?: "still" | "resume"; at?: number }) {
  const [scale, setScale] = useState(0);
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / STAGE_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const entry = SNIPPETS[slug];
  const Snip = entry?.Snip ?? QuizMatchClip;
  const at = frame && entry ? (atOverride ?? entry.at) : undefined;
  const value: SnippetFrame | null = at === undefined ? null : { at, frozen: frame === "still" };
  const still = value?.frozen ?? false;
  let body = <Snip />;
  if (still) body = <MotionConfig isStatic><PresenceContext.Provider value={STILL_PRESENCE}>{body}</PresenceContext.Provider></MotionConfig>;
  else if (value) body = <FromFrame>{body}</FromFrame>;
  return (
    <div ref={ref} className={cn("relative w-full overflow-hidden", still && "[&_*]:!animate-none", className)} style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}`, background: `radial-gradient(circle at 50% 0%, ${glow ?? "#38B60E"}38, transparent 70%), #0B171D` }}>
      {scale > 0 && (
        <div data-snippet-stage={slug} className="absolute left-0 top-0 origin-top-left font-poppins" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}>
          <SnippetFrameContext.Provider value={value}>{body}</SnippetFrameContext.Provider>
        </div>
      )}
    </div>
  );
}
