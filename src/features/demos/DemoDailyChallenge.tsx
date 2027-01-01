"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { DailyChallengeIntro } from "@/features/daily/components/DailyChallengeIntro";
import { useLocale } from "@/contexts/LocaleContext";
import type { DailyChallengeSession, DailyChallengeType, StatSniperLeaderboard } from "@/lib/domain/dailyChallenge";
import { toSneakPeekSession } from "./data/sneakPeek";
import { PracticeSet } from "./PracticeSet";
import { DemoResultScreen } from "./DemoResultScreen";
import { DemoBackButton } from "./DemoBackButton";
import { attemptOf, type AttemptTransport } from "@/features/daily/verified/attemptApi";
import { ReportFlag, numbered } from "@/features/report";
import type { PassChainGame as PassChain } from "@/features/daily/PassChainGame";

// Each game is a file of its own: some bring lists of footballers that the others have no use for.
const GAMES = {
  moneyDrop: () => import("@/features/daily/MoneyDropGame").then((m) => m.MoneyDropGame),
  clues: () => import("@/features/daily/ClueGame").then((m) => m.ClueGame),
  countdown: () => import("@/features/daily/CountdownGame").then((m) => m.CountdownGame),
  putInOrder: () => import("@/features/daily/PutInOrderGame").then((m) => m.PutInOrderGame),
  trueFalse: () => import("@/features/daily/TrueFalseGame").then((m) => m.TrueFalseGame),
  imposter: () => import("@/features/daily/ImposterGame").then((m) => m.ImposterGame),
  careerPath: () => import("@/features/daily/CareerPathGame").then((m) => m.CareerPathGame),
  highLow: () => import("@/features/daily/HighLowGame").then((m) => m.HighLowGame),
  footballLogic: () => import("@/features/daily/FootballLogicGame").then((m) => m.FootballLogicGame),
  cardDetective: () => import("@/features/daily/CardDetectiveDailyGame").then((m) => m.CardDetectiveDailyGame),
  missingXi: () => import("@/features/missing-xi/MissingXiSoloGame").then((m) => m.MissingXiSoloGame),
  passChain: () => import("@/features/daily/PassChainGame").then((m) => m.PassChainGame),
  statSniper: () => import("@/features/daily/StatSniperGame").then((m) => m.StatSniperGame),
};
const Wait = () => <div data-practice-loading className="m-6 h-40 animate-pulse rounded-2xl bg-line/30" />;
const MoneyDropGame = dynamic(GAMES.moneyDrop, { ssr: false, loading: Wait });
const ClueGame = dynamic(GAMES.clues, { ssr: false, loading: Wait });
const CountdownGame = dynamic(GAMES.countdown, { ssr: false, loading: Wait });
const PutInOrderGame = dynamic(GAMES.putInOrder, { ssr: false, loading: Wait });
const TrueFalseGame = dynamic(GAMES.trueFalse, { ssr: false, loading: Wait });
const ImposterGame = dynamic(GAMES.imposter, { ssr: false, loading: Wait });
const CareerPathGame = dynamic(GAMES.careerPath, { ssr: false, loading: Wait });
const HighLowGame = dynamic(GAMES.highLow, { ssr: false, loading: Wait });
const FootballLogicGame = dynamic(GAMES.footballLogic, { ssr: false, loading: Wait });
const CardDetectiveDailyGame = dynamic(GAMES.cardDetective, { ssr: false, loading: Wait });
const MissingXiSoloGame = dynamic(GAMES.missingXi, { ssr: false, loading: Wait });
const PassChainGame = dynamic(GAMES.passChain, { ssr: false, loading: Wait });
const StatSniperGame = dynamic(GAMES.statSniper, { ssr: false, loading: Wait });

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
type ResolveLink = NonNullable<ComponentProps<typeof PassChain>["resolveLink"]>;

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
  // Its file comes while "Get ready" is on screen.
  useEffect(() => { if (session.challengeType !== "fifaCards") GAMES[session.challengeType]().catch(() => undefined); }, [session.challengeType]);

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
