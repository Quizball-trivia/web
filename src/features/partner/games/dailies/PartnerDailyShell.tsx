"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { QuitGameDialog } from "@/features/daily/QuitGameDialog";
import { playSfx } from "@/lib/sounds/gameSounds";
import { partnerCopy } from "../../partnerCopy";
import { partnerGameDescription, partnerGameTitle } from "../../partnerGames";
import { PartnerGameIntro } from "../../game-kit/PartnerGameIntro";
import { playCopy } from "../../game-kit/play/playCopy";
import { PlayFrame, VerdictSticker, type StepMark, type Verdict } from "../../game-kit/play/PlayFrame";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import { dailyCopy, type PartnerDailyGameId } from "./dailyCopy";
import type { PartnerDailyPlay } from "./dailyPlay.types";
import { usePartnerDailyPlay, type PartnerDailyController } from "./usePartnerDailyPlay";

/** How long a resolved item's reveal stays up before the next one opens. */
const REVEAL_MS = 1700;
/** Past the server's answer grace (ANSWER_GRACE_MS = 1 s) with a margin for the round trip. */
const TIMEOUT_READ_DELAY_MS = 1_300;

export interface PartnerDailyBoardContext<Item> {
  play: PartnerDailyPlay;
  item: Item;
  controller: PartnerDailyController;
  /** The board has shown the outcome: sounds it, marks the step and sticks the points on. */
  settle: (outcome: {
    right: boolean;
    /** Nothing was answered in time: the server said so. */
    late?: boolean;
    /** The server does not say why nothing counted: a timeout if the clock ran out here with nothing sent. */
    unclear?: boolean;
    text?: string;
  }) => void;
}

interface PartnerDailyShellProps<Item> extends PartnerGameScreenProps {
  gameId: PartnerDailyGameId;
  /** This game's reveal needs longer than the usual beat. */
  revealMs?: number;
  /** The board draws the time itself (Countdown's hourglass). */
  ownClock?: boolean;
  renderBoard: (ctx: PartnerDailyBoardContext<Item>) => ReactNode;
}

/** Intro → play → result hand-off for the Freecroco dailies; the game-specific board comes from `renderBoard`. */
export function PartnerDailyShell<Item>({ gameId, api, onFinished, onExit, revealMs = REVEAL_MS, ownClock = false, renderBoard }: PartnerDailyShellProps<Item>) {
  const controller = usePartnerDailyPlay(api);
  const { status, play, errorCode, busy, timeLeft, lang } = controller;
  const copy = dailyCopy(lang);
  const shellCopy = partnerCopy(lang);
  const texts = playCopy(lang);
  const [marks, setMarks] = useState<Record<string, StepMark>>({});
  const [verdict, setVerdict] = useState<(Verdict & { item: string }) | null>(null);
  const streak = useRef(0);
  /** What the clock said before the item closed, and the item the player closed: a lost answer read back later is no timeout. */
  const lastLeft = useRef<number | null>(null);
  useEffect(() => { if (play && !play.resolved) lastLeft.current = timeLeft; }, [play, timeLeft]);
  const saidLate = useRef<string | null>(null);
  const closed = useRef<{ item: string; epoch: number } | null>(null);
  // Read again after a failed call and still open: that answer never arrived.
  useEffect(() => {
    if (play && !play.resolved && closed.current && closed.current.epoch !== controller.epoch) closed.current = null;
    // Only a newly read play says so, not the failure itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play]);
  const [quitOpen, setQuitOpen] = useState(false);
  const reported = useRef(false);

  const ended = play?.state === "finished" || play?.state === "cancelled";
  // The server settles on the last answer and still sends that item, so its reveal plays before the result screen.
  const lastReveal = play?.state === "finished" && play.item !== null;
  useEffect(() => {
    if (!play || !ended || reported.current) return;
    const report = () => {
      reported.current = true;
      if (play.state === "finished") onFinished({ playId: play.playId, score: play.score });
      else onExit();
    };
    if (!lastReveal) return report();
    const id = window.setTimeout(report, revealMs);
    return () => window.clearTimeout(id);
  }, [play, ended, lastReveal, onFinished, onExit, revealMs]);

  // A resolved item shows its reveal for a beat, then the server opens the next one.
  const resolvedKey = play && play.state === "playing" && play.resolved ? `${play.playId}:${play.index}:${controller.epoch}` : null;
  useEffect(() => {
    if (!resolvedKey) return;
    const id = window.setTimeout(() => void controller.next(), revealMs);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedKey]);

  // Time ran out on screen. The server closes the item only after its grace (an answer sent at the last moment may
  // still be on its way), so wait that out and read the play again until it shows the item closed.
  useEffect(() => {
    if (!play || play.state !== "playing" || play.resolved || timeLeft > 0 || busy) return;
    const id = window.setTimeout(() => void controller.refresh(), TIMEOUT_READ_DELAY_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, timeLeft, busy]);

  // The last seconds are heard, so nobody has to watch the clock.
  const hurry = play?.state === "playing" && !play.resolved && timeLeft > 0 && timeLeft <= 5 ? timeLeft : null;
  useEffect(() => { if (hurry !== null) playSfx("gameTick"); }, [hurry]);

  if (status === "loading" || status === "starting" || (play && ended && !lastReveal)) {
    return (
      <div className="mt-16 flex justify-center" data-testid="partner-daily-loading">
        <Loader2 className="size-8 animate-spin text-brand-yellow" aria-hidden />
      </div>
    );
  }

  if (status === "error") {
    const message = errorCode === "quota_exhausted" ? copy.noPlaysLeft : errorCode === "game_not_available" ? copy.notAvailable : copy.loadError;
    return (
      <div className="mt-10 flex flex-col items-center gap-4 text-center" data-testid="partner-daily-error" data-code={errorCode ?? undefined}>
        <p className="max-w-sm font-poppins text-sm text-white/80">{message}</p>
        <div className="flex gap-2">
          {errorCode !== "quota_exhausted" && (
            <button type="button" onClick={() => void controller.load()} className="h-10 rounded-full bg-white px-5 font-poppins text-sm font-semibold text-black hover:bg-white/90">
              {copy.tryAgain}
            </button>
          )}
          <button type="button" onClick={onExit} className="h-10 rounded-full bg-white/[0.08] px-5 font-poppins text-sm font-semibold text-white hover:bg-white/[0.14]">
            {shellCopy.backToGames}
          </button>
        </div>
      </div>
    );
  }

  if (status === "intro" || !play || !play.item) {
    return (
      <PartnerGameIntro
        gameId={gameId}
        title={partnerGameTitle(gameId, lang)}
        description={partnerGameDescription(gameId, lang)}
        rules={copy.rules[gameId]}
        note={copy.usesPlay}
        startLabel={copy.start}
        backLabel={shellCopy.backToGames}
        onStart={() => void controller.start()}
        onBack={onExit}
        testId="partner-daily-intro"
        startTestId="partner-daily-start"
      />
    );
  }

  const itemKey = `${play.playId}:${play.index}`;
  const settle: PartnerDailyBoardContext<Item>["settle"] = ({ right, late: missed = false, unclear = false, text }) => {
    const late = !right && (missed || saidLate.current === itemKey || (unclear && lastLeft.current === 0 && closed.current?.item !== itemKey));
    streak.current = right ? streak.current + 1 : 0;
    // Every right answer in a row sounds a little higher.
    if (right) playSfx("playRight", { rate: 1 + Math.min(4, streak.current - 1) * 0.07 });
    else playSfx(late ? "playTimeup" : "playWrong");
    setMarks((prev) => ({ ...prev, [itemKey]: right ? "right" : "wrong" }));
    setVerdict({ item: itemKey, right, text: late ? texts.timeUp : text ?? (right ? (play.itemPoints ? `+${play.itemPoints}` : texts.right) : texts.wrong) });
  };
  const boardController: PartnerDailyController = {
    ...controller,
    // In Countdown an answer does not close the round, the button does.
    answer: async <F,>(input: unknown) => {
      if (!ownClock) closed.current = { item: itemKey, epoch: controller.epoch };
      const result = await controller.answer<F>(input);
      if (result?.late) saidLate.current = itemKey;
      return result;
    },
    next: () => { closed.current = { item: itemKey, epoch: controller.epoch }; return controller.next(); },
  };
  const shownVerdict = play.resolved && verdict?.item === itemKey ? verdict : null;

  return (
    <>
      <PlayFrame
        data-testid="partner-daily-play"
        data-index={play.index}
        data-resolved={play.resolved}
        onBack={() => setQuitOpen(true)}
        backLabel={copy.back}
        locale={lang}
        score={play.score}
        scoreTestId="partner-daily-score"
        scoreLabel={shellCopy.pointsLabel}
        steps={{ index: play.index, marks: Array.from({ length: play.itemCount }, (_, i) => marks[`${play.playId}:${i}`] ?? (i < play.index ? "done" : null)) }}
        clock={ownClock ? null : { left: timeLeft, total: play.secondsPerItem, stopped: play.resolved, key: itemKey }}
      >
        <div className="relative flex min-h-0 flex-1 flex-col">
          {renderBoard({ play, item: play.item as Item, controller: boardController, settle })}
          <VerdictSticker rays={itemKey} verdict={shownVerdict} />
        </div>
      </PlayFrame>

      <QuitGameDialog
        open={quitOpen}
        onOpenChange={setQuitOpen}
        title={copy.quitTitle}
        description={copy.quitBody}
        onQuit={() => {
          setQuitOpen(false);
          void controller.quit();
        }}
      />
    </>
  );
}
