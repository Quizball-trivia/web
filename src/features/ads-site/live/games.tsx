"use client";

/** The games of the Ads site's live preview: the screens players get, on sample questions, with nobody at the controls. */
import { useEffect, useMemo, useState, type ComponentType } from "react";
import { ClosestDemo } from "@/features/five-demo/RivalDemos";
import { closestGameOf } from "@/features/five-demo/rivalGames";
import { TttDemo } from "@/features/five-demo/TttDemo";
import { SkyShotLocal } from "@/features/studio/SkyShotLocal";
import { setTttContent } from "@/features/ttt-3d/ttt3d.fixtures";
import { RoomScene } from "@/features/zone-match/storyboard/StoryScenes";
import { buildScene } from "@/features/zone-match/storyboard/storyboard.fixtures";
import { kickOffScript } from "./kickOffScript";
import { CAST, CLOSEST, KICK_OFF_CATEGORIES, KICK_OFF_CONTENT, LONGSHOT, LONGSHOT_SAYS, RIVAL_NAME, TIC_TAC_TOE } from "./liveContent";
import type { LiveGameId } from "./liveProtocol";

function KickOff() {
  const [match, setMatch] = useState(0);
  const [length] = useState(() => buildScene(kickOffScript, 0, undefined, KICK_OFF_CATEGORIES, KICK_OFF_CONTENT).frames.at(-1)!.at);
  useEffect(() => {
    const id = window.setTimeout(() => setMatch((n) => n + 1), length + 2_000);
    return () => window.clearTimeout(id);
  }, [match, length]);
  return <RoomScene key={match} as="you" build={kickOffScript} pool={KICK_OFF_CATEGORIES} content={KICK_OFF_CONTENT} cast={CAST} tifo={null} />;
}

function TicTacToe() {
  useState(() => setTttContent(TIC_TAC_TOE));
  return <TttDemo auto="auto" tier="auto" reduced={false} rivalName={RIVAL_NAME} />;
}

const closest = closestGameOf(CLOSEST);
/** The podium is not worth a wait: a new game follows it. */
function ClosestWins() {
  return <ClosestDemo auto tier="auto" locale="en" game={closest} loop />;
}

/**
 * Longshot has no autopilot of its own: this one uses the screen as a player would, typing into its answer box. One kick
 * a run, because only the kick from the grass has the boards behind it; the next run asks the next question.
 */
function Longshot() {
  const [run, setRun] = useState(0);
  const at = run % LONGSHOT.length;
  const questions = useMemo(() => [...LONGSHOT.slice(at), ...LONGSHOT.slice(0, at)], [at]);
  useEffect(() => {
    const name = LONGSHOT_SAYS[at];
    // Ticks of 110 ms: the question is read, then typed letter by letter, sent, and its result left on screen.
    let [typed, wait] = [0, 34];
    const id = window.setInterval(() => {
      const input = document.querySelector<HTMLInputElement>("[data-ads-longshot] form input:not([disabled])");
      const landed = document.querySelector("[data-ads-longshot] [role='status'] button");
      if (typed <= name.length ? !input : !landed) return;
      if (wait > 0) { wait -= 1; return; }
      if (typed > name.length) { window.clearInterval(id); setRun((n) => n + 1); return; }
      if (!input) return;
      if (typed < name.length) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, name.slice(0, typed + 1));
        input.dispatchEvent(new Event("input", { bubbles: true }));
        wait = typed + 1 === name.length ? 6 : 1;
      } else {
        input.form?.requestSubmit();
        wait = 26;
      }
      typed += 1;
    }, 110);
    return () => window.clearInterval(id);
  }, [at, run]);
  return <div data-ads-longshot><SkyShotLocal key={run} locale="en" onExit={() => undefined} questions={questions} /></div>;
}

export const GAMES: Record<LiveGameId, ComponentType> = { "kick-off": KickOff, "tic-tac-toe": TicTacToe, longshot: Longshot, "closest-wins": ClosestWins };
