"use client";

import { useEffect, useMemo, useRef } from "react";
import { TriviaMinesLive, type TriviaMinesPartnerMode } from "@/features/trivia-mines/TriviaMinesLive";
import { useLocale } from "@/contexts/LocaleContext";
import { partnerCopy, toPartnerLocale, type PartnerLocale } from "../../partnerCopy";
import { partnerGameDescription, partnerGameTitle } from "../../partnerGames";
import { PartnerGameIntro } from "../../game-kit/PartnerGameIntro";
import { dailyCopy } from "../dailies/dailyCopy";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import { createPartnerTriviaMinesClient } from "./partnerTriviaMinesClient";
import { PartnerMinesView, playMinesEvent } from "./PartnerMinesView";

/** Freecroco wording: points, no stake (contract §7.6). */
const LABELS: Record<PartnerLocale, TriviaMinesPartnerMode["labels"]> = {
  en: {
    start: "Start",
    points: "Points",
    startPoints: "Start: 100 points",
    play: "Play",
    cashOut: (points) => `Bank ${points} points`,
    finish: "See my points",
    playReturned: "Play returned",
    playReturnedBody: "You left before opening a tile, so this play was not used.",
    exit: "Back to games",
  },
  ka: {
    start: "საწყისი",
    points: "ქულები",
    startPoints: "საწყისი: 100 ქულა",
    play: "თამაში",
    cashOut: (points) => `აიღე ${points} ქულა`,
    finish: "ჩემი ქულები",
    playReturned: "თამაში დაბრუნდა",
    playReturnedBody: "უჯრის გახსნამდე გახვედი, ამიტომ ეს თამაში არ დაგეხარჯა.",
    exit: "თამაშებზე დაბრუნება",
  },
  ru: {
    start: "Начать",
    points: "Очки",
    startPoints: "Старт: 100 очков",
    play: "Играть",
    cashOut: (points) => `Забрать очки: ${points}`,
    finish: "Мои очки",
    playReturned: "Игра возвращена",
    playReturnedBody: "Ты вышел, не открыв ни одной клетки, поэтому игра не засчитана.",
    exit: "Назад к играм",
  },
};

/** Freecroco Trivia Mines: the site's live board on the partner endpoints, free and capped at 1,000 points. */
export function TriviaMinesPartner({ api, onFinished, onExit }: PartnerGameScreenProps) {
  const { locale } = useLocale();
  const lang = toPartnerLocale(locale);
  const labels = LABELS[lang];
  const client = useMemo(() => createPartnerTriviaMinesClient(api), [api]);
  // A play cancelled by a block has no result: leave for the home, which shows the account state.
  useEffect(() => client.onCancelled(onExit), [client, onExit]);

  // An answer may still arrive after the player has left, even when the game is open again.
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);

  const finish = () => {
    const run = client.last();
    // Only a scored run has a score event; a returned or cancelled one is never reported as points.
    if (run && (run.status === "cashed" || run.status === "lost") && run.score !== null) {
      onFinished({ playId: run.play_id, score: run.score });
    } else {
      onExit();
    }
  };

  const leave = () => {
    const run = client.last();
    // Leaving settles at once: cash-out after a safe tile, 0 after a scout only, the play returned if untouched.
    if (run?.status === "active") void client.leave(run.run_id).catch(() => undefined).finally(onExit);
    else onExit();
  };

  return (
    <TriviaMinesLive
      client={client}
      partner={{
        labels,
        renderIntro: ({ start, busy, error }) => (
          <PartnerGameIntro
            gameId="trivia-mines"
            title={partnerGameTitle("trivia-mines", lang)}
            description={partnerGameDescription("trivia-mines", lang)}
            rules={labels.startPoints}
            note={dailyCopy(lang).usesPlay}
            startLabel={labels.play}
            backLabel={partnerCopy(lang).backToGames}
            busy={busy}
            error={error}
            onStart={start}
            onBack={onExit}
            startTestId="trivia-mines-play"
          />
        ),
        renderBoard: (view) => <PartnerMinesView view={view} labels={labels} onFinished={finish} onExit={onExit} onLeave={leave} />,
        onEvent: (event) => { if (!gone.current) playMinesEvent(event); },
        onFinished: finish,
        onExit: leave,
      }}
    />
  );
}
