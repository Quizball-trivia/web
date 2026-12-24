"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { randomBotAvatar } from "@/features/auction/data/botAvatars";
import { Users } from "lucide-react";
import { command, dealWords, dealWordsSolo, newRoomSim, tick, viewFor, type RoomSim } from "@/features/codenames/codenames.sim";
import { wordDeck } from "./codenamesWords.data";
import { soloFlip, soloStop, type BoardKind, type CodenamesCommand } from "@/features/codenames/codenames.view";
import { wordDailyCopy } from "@/features/wordgames/copy";
import { CodenamesGame, CodenamesResult, CodenamesTeams } from "@/features/codenames/CodenamesRoom";
import { CodenamesEndView, CodenamesPlayView } from "@/features/codenames/CodenamesSolo";
import { codenamesDailyGame } from "@/features/codenames/codenames.daily";
import { DailyIntro } from "@/features/wordgames/daily/WordDailyShell";
import { Frame, poppins } from "@/features/wordgames/ui";

type Log = (action: string, ...args: unknown[]) => void;

const soloBoard = (locale: string, seed = 2026) => dealWordsSolo(seed, wordDeck(locale), "2026-10-22");

export const SEAT_NAMES = ["Vos", "Bruno", "Iker", "Dante", "Mateo", "Lucas", "Gael", "Hugo"];
export const seatPlayers = (n: number) => SEAT_NAMES.slice(0, n).map((name) => ({ name, avatar: randomBotAvatar(`codenames-${name}`) }));

/** `board: "words"` deals 25 words from the locale's deck; `seed` 0 = new board each time. */
export interface CodenamesRoomConfig { seats: number; scoutMe: boolean; speed: number; board?: BoardKind; seed?: number }

export function CodenamesRoomSim({ config, locale, log, onExit }: { config: CodenamesRoomConfig; locale: string; log: Log; onExit?: () => void }) {
  const n = Math.min(8, Math.max(4, Math.round(config.seats)));
  const speed = config.speed > 0 ? config.speed : 1;
  const players = useMemo(() => seatPlayers(n), [n]);
  const kind = config.board ?? "pictures";
  const deal = (k: BoardKind) => (k === "words" ? dealWords(config.seed || Math.floor(Math.random() * 1e9), wordDeck(locale)) : undefined);
  // "You're the Scout" starts in the game as Scout; otherwise the visitor arrives without a side and picks one.
  const fresh = () => {
    const room = newRoomSim(players, config.scoutMe, Date.now(), !config.scoutMe, deal(kind));
    return config.scoutMe ? command(room, { type: "kickoff" }, Date.now(), speed) : room;
  };
  const [sim, setSim] = useState<RoomSim>(() => fresh());
  const simRef = useRef(sim);
  useEffect(() => { simRef.current = sim; }, [sim]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now();
      const next = tick(simRef.current, t, speed);
      if (next !== simRef.current) setSim(next);
    }, 200);
    return () => window.clearInterval(id);
  }, [speed]);

  const view = viewFor(sim);
  const send = (cmd: CodenamesCommand) => { log("send", cmd); setSim((s) => command(s, cmd, Date.now(), speed)); };
  const exit = onExit ?? (() => log("onExit"));
  const [resultShown, setResultShown] = useState(false);
  const reset = () => { setSim(fresh()); setResultShown(false); };
  useEffect(() => {
    if (sim.view.phase !== "over") return;
    const t = window.setTimeout(() => setResultShown(true), 2600);
    return () => window.clearTimeout(t);
  }, [sim.view.phase]);
  if (view.phase === "teams") return <CodenamesTeams view={view} locale={locale} onSend={send} onExit={exit} />;
  if (view.phase === "over" && resultShown) return <CodenamesResult view={view} locale={locale} onRoom={reset} onExit={exit} />;
  return <CodenamesGame view={view} locale={locale} busy={false} onSend={send} onExit={onExit ?? reset} />;
}

/** The Codenames start screen: a solo board, or a friend room. */
export function CodenamesHubSim({ locale, log, leaderboard }: { locale: string; log: Log; leaderboard: ReactNode }) {
  const [screen, setScreen] = useState<"intro" | "play" | "end" | "room">("intro");
  const [state, setState] = useState(() => soloBoard(locale));
  const home = () => setScreen("intro");
  const start = () => { setState(soloBoard(locale, Math.floor(Math.random() * 1e9))); setScreen("play"); };
  if (screen === "room") return <CodenamesRoomSim key={locale} config={{ seats: 4, scoutMe: false, speed: 1, board: "words" }} locale={locale} log={log} onExit={home} />;
  return (
    <Frame lang={locale}>
      {screen === "intro" ? (
        <DailyIntro game={codenamesDailyGame(locale)} locale={locale} number={3} status="new" busy={false} notice={null} guestOnPastBoard={false} guestLockedOut={false}
          friends={
            <button type="button" onClick={() => setScreen("room")} style={poppins}
              className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-blue text-sm font-black uppercase tracking-wide text-white hover:bg-brand-blue/90">
              <Users className="size-4" aria-hidden />{wordDailyCopy(locale).friends.replace("2–6", "2–8")}
            </button>
          }
          onStart={start} onArchive={() => log("onArchive")} onExit={() => log("onExit")} />
      ) : screen === "play" ? (
        <CodenamesPlayView locale={locale} number={3} state={state} pending={false}
          onFlip={(id) => { log("onFlip", id); setState((s) => soloFlip(s, id)); }} onStop={() => setState(soloStop)} onResult={() => setScreen("end")} onExit={home} />
      ) : (
        <CodenamesEndView locale={locale} number={3} state={state} guestOnPastBoard={false} leaderboard={leaderboard} onArchive={home} onExit={home} />
      )}
    </Frame>
  );
}

/** Playground only: sets off the Own Goal on a daily board, with a button to see it again. */
export function CodenamesOwnGoalDemo({ locale, log }: { locale: string; log: Log }) {
  const [round, setRound] = useState(0);
  return (
    <Frame lang={locale}>
      <OwnGoalRound key={round} locale={locale} log={log} />
      <button type="button" onClick={() => setRound((r) => r + 1)} className="mt-4 h-12 w-full rounded-full bg-white/10 text-sm font-bold uppercase tracking-wide text-white hover:bg-white/15">
        Replay the Own Goal
      </button>
    </Frame>
  );
}

function OwnGoalRound({ locale, log }: { locale: string; log: Log }) {
  const [state, setState] = useState(() => soloBoard(locale));
  const ownGoal = state.cards.find((c) => c.kind === "owngoal")!.id;
  useEffect(() => {
    const t = window.setTimeout(() => setState((s) => soloFlip(s, ownGoal)), 900);
    return () => window.clearTimeout(t);
  }, [ownGoal]);
  return <CodenamesPlayView locale={locale} number={3} state={state} pending={false} onFlip={(c) => setState((s) => soloFlip(s, c))} onStop={() => log("onStop")} onResult={() => log("onResult")} onExit={() => log("onExit")} />;
}
