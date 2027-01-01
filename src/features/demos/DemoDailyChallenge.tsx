"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MoneyDropGame } from "@/features/daily/MoneyDropGame";
import { ClueGame } from "@/features/daily/ClueGame";
import { CountdownGame } from "@/features/daily/CountdownGame";
import { PutInOrderGame } from "@/features/daily/PutInOrderGame";
import { TrueFalseGame } from "@/features/daily/TrueFalseGame";
import { ImposterGame } from "@/features/daily/ImposterGame";
import { CareerPathGame } from "@/features/daily/CareerPathGame";
import { HighLowGame } from "@/features/daily/HighLowGame";
import { FootballLogicGame } from "@/features/daily/FootballLogicGame";
import { CardDetectiveDailyGame } from "@/features/daily/CardDetectiveDailyGame";
import { MissingXiSoloGame } from "@/features/missing-xi/MissingXiSoloGame";
import { PassChainGame } from "@/features/daily/PassChainGame";
import { StatSniperGame } from "@/features/daily/StatSniperGame";
import { DailyChallengeIntro } from "@/features/daily/components/DailyChallengeIntro";
import { useLocale } from "@/contexts/LocaleContext";
import type { DailyChallengeSession, DailyChallengeType, StatSniperLeaderboard } from "@/lib/domain/dailyChallenge";
import { toSneakPeekSession } from "./data/sneakPeek";
import { PracticeSet } from "./PracticeSet";
import { DemoResultScreen } from "./DemoResultScreen";
import { DemoBackButton } from "./DemoBackButton";
import { attemptOf, type AttemptTransport } from "@/features/daily/verified/attemptApi";
import { ReportFlag, numbered } from "@/features/report";

interface DemoDailyChallengeProps {
  type: DailyChallengeType;
  backHref?: string;
  /** Embedded (public game page) use: leave without navigating. */
  onExit?: () => void;
  onEvent?: (event: "start" | "complete" | "replay", detail?: { score?: number }) => void;
  /** A real session (guest play) instead of the built-in sample. */
  session?: DailyChallengeSession;
  /** Guest play: record the result server-side (no rewards) before the results screen. */
  onRemoteComplete?: (score: number) => Promise<unknown>;
  /** Guest play: Pass Chain links resolved by the guest endpoint. */
  resolveLink?: ResolveLink;
  /** Public-page sneak peek: one unit of the mechanic / a handful of questions instead of the full sample. */
  peek?: boolean;
  /** Where the real game lives (sample result primary action). */
  resultCta?: { modeId: string; returnTo: string; onBeforeLeave?: () => void; label?: string };
  /** Under the result's primary action (e.g. play it with friends). */
  resultExtra?: React.ReactNode;
  /** A server-verified session played by a guest (the public Stat Sniper page) goes through the guest API. */
  attemptTransport?: AttemptTransport;
  /** Guest play: Stat Sniper board from the public endpoint. */
  leaderboardFetcher?: () => Promise<StatSniperLeaderboard>;
  /** Stat Sniper: shown in place of the leaderboard. */
  boardSlot?: React.ReactNode;
  /** Stat Sniper: false = its back arrow exits without the quit dialog. */
  confirmQuit?: boolean;
}
type ResolveLink = NonNullable<Parameters<typeof PassChainGame>[0]["resolveLink"]>;

export function DemoDailyChallenge(props: DemoDailyChallengeProps) {
  const { type, backHref = "/demos", onExit, session } = props;
  const router = useRouter();
  const { locale } = useLocale();
  const handleBack = useCallback(() => {
    if (onExit) onExit();
    else router.push(backHref);
  }, [backHref, onExit, router]);
  if (session) return <DailyRound {...props} session={session} handleBack={handleBack} />;
  return (
    <PracticeSet id={`${type}:${locale}`} load={() => import("./data/demoDailySessions").then((m) => m.loadDemoDailySession(type, locale))} onExit={handleBack}>
      {(sample) => <DailyRound {...props} session={sample} handleBack={handleBack} />}
    </PracticeSet>
  );
}

function DailyRound({ type, onExit, onEvent, session: whole, onRemoteComplete, resolveLink, leaderboardFetcher, boardSlot, confirmQuit, peek = false, resultCta, resultExtra, attemptTransport, handleBack }: DemoDailyChallengeProps & { session: DailyChallengeSession; handleBack: () => void }) {
  const { locale } = useLocale();
  const [attempt, setAttempt] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);

  const session = useMemo(() => (peek ? toSneakPeekSession(whole) : whole), [whole, peek]);

  // A finished round is submitted once per attempt, at the terminal state when the engine offers one
  // (Stat Sniper's save hook) and otherwise when the results modal is dismissed.
  const submittedRef = useRef(false);
  const submitOnce = useCallback(async (score: number) => {
    if (submittedRef.current || !onRemoteComplete) return;
    submittedRef.current = true;
    await onRemoteComplete(score).catch(() => undefined);
  }, [onRemoteComplete]);
  const handleComplete = useCallback((score: number) => {
    onEvent?.("complete", { score });
    void submitOnce(score);
    setFinalScore(score);
  }, [onEvent, submitOnce]);

  const handleReplay = useCallback(() => {
    onEvent?.("replay");
    submittedRef.current = false;
    setFinalScore(null);
    setIntroDone(false);
    setAttempt((current) => current + 1);
  }, [onEvent]);

  if (finalScore !== null) {
    // A guest's real run, kept by the server; a sample has nothing to report about. It ends with its last question.
    const played = attemptOf(session);
    return (
      <DemoResultScreen
        title={session.title}
        score={finalScore}
        isMoney={type === "moneyDrop"}
        onReplay={handleReplay}
        onExit={handleBack}
        embedded={Boolean(onExit)}
        cta={resultCta}
        extra={played ? <>{resultExtra}<ReportFlag target={{ game: "daily-challenges", place: "solo", context: played.id }} locale={locale} items={numbered(played.itemCount)} className="mt-2" /></> : resultExtra}
      />
    );
  }

  if (!introDone) {
    return (
      <>
        <DemoBackButton onClick={handleBack} />
        <DailyChallengeIntro title={session.title} onDone={() => { onEvent?.("start"); setIntroDone(true); }} />
      </>
    );
  }

  // Every demo/sample round is practice: no member prompts or queries in the completion modal.
  const gameProps = { onBack: handleBack, onComplete: handleComplete, practice: true };

  switch (session.challengeType) {
    case "moneyDrop":
      return <MoneyDropGame key={attempt} session={session} {...gameProps} />;
    case "trueFalse":
      return <TrueFalseGame key={attempt} session={session} {...gameProps} />;
    case "clues":
      return <ClueGame key={attempt} session={session} {...gameProps} />;
    case "countdown":
      return <CountdownGame key={attempt} session={session} {...gameProps} />;
    case "putInOrder":
      return <PutInOrderGame key={attempt} session={session} {...gameProps} />;
    case "imposter":
      return <ImposterGame key={attempt} session={session} {...gameProps} />;
    case "careerPath":
      return <CareerPathGame key={attempt} session={session} {...gameProps} />;
    case "highLow":
      return <HighLowGame key={attempt} session={session} {...gameProps} />;
    case "footballLogic":
      return <FootballLogicGame key={attempt} session={session} {...gameProps} />;
    case "cardDetective":
      return <CardDetectiveDailyGame key={attempt} session={session} {...gameProps} />;
    case "missingXi":
      return <MissingXiSoloGame key={attempt} session={session} {...gameProps} />;
    case "passChain":
      return <PassChainGame key={attempt} session={session} resolveLink={resolveLink ?? (async (from, text, target) => (await import("./data/demoDailySessions")).resolveDemoPassChainLink(from, text, target, locale))} {...gameProps} />;
    case "statSniper":
      return <StatSniperGame key={attempt} session={session} attemptTransport={attemptTransport} demo={!leaderboardFetcher} leaderboardFetcher={leaderboardFetcher} boardSlot={boardSlot} confirmQuit={confirmQuit} onSaveResult={onRemoteComplete ? submitOnce : undefined} {...gameProps} />;
  }
}
