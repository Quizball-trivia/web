"use client";

/* eslint-disable @next/next/no-img-element -- Football Logic clue images are CMS-provided runtime URLs. */

import { footballText } from '@/components/game/FootballText';
import { optimizedRemoteImageProps } from "@/lib/images/remoteImage";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

import { DailyAnswerInput } from "./components/DailyAnswerInput";
import type { FootballLogicSession } from "@/lib/domain/dailyChallenge";
import { getDailyChallengeCopy } from "@/lib/i18n/dailyChallenge";
import { fuzzyMatchesAnswer } from "@/lib/answerMatching";
import { playSfx } from "@/lib/sounds/gameSounds";
import { QuitGameDialog } from "./QuitGameDialog";
import { DailyChallengeCompleteModal } from "./components/DailyChallengeCompleteModal";
import { DailyGameStage } from "./components/DailyGameStage";
import { DailyChallengeHeader } from "./components/DailyChallengeHeader";
import { EmbeddedCounterPill } from "./components/EmbeddedCounterPill";
import { labelColon } from "@/lib/i18n/typography";
import { useLocale } from "@/contexts/LocaleContext";
import { useDailyAttempt } from "./verified/useDailyAttempt";

type FootballLogicQuestion = FootballLogicSession["questions"][number];

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: '0',
  lineHeight: 1,
} as const;

interface FootballLogicGameProps {
  session: FootballLogicSession;
  onBack: () => void;
  onComplete: (score: number, nextPath?: string) => void;
  /** Render inline (promo flow): global counter pill, no header/timer/back, no completion modal. */
  embedded?: { current: number; total: number };
  /** Sample / training round: the completion modal finishes immediately. */
  practice?: boolean;
}

export function FootballLogicGame({
  session,
  onBack,
  onComplete,
  embedded,
  practice = false,
}: FootballLogicGameProps) {
  // Season 3: a server-verified attempt (the answer arrives only once the guess is judged); null = legacy.
  const verified = useDailyAttempt(session);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => verified?.startIndex ?? 0);
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(() => verified?.startSeconds(session.secondsPerQuestion) ?? session.secondsPerQuestion);
  const [resolved, setResolved] = useState(false);
  const [correctCount, setCorrectCount] = useState(() => verified?.pointsBefore(verified.startIndex) ?? 0);
  const [revealed, setRevealed] = useState<{ displayAnswer: string; explanation: string | null } | null>(null);
  const [pending, setPending] = useState(false);
  const [lastWasCorrect, setLastWasCorrect] = useState(false);
  const [finished, setFinished] = useState(false);
  const [showQuitDialog, setShowQuitDialog] = useState(false);
  const copy = getDailyChallengeCopy();
  const { locale } = useLocale();

  const questionTotal = verified ? verified.attempt.itemCount : session.questions.length;
  const currentQuestion: FootballLogicQuestion | null | undefined = verified
    ? (() => {
      const item = verified.item<Omit<FootballLogicQuestion, "displayAnswer" | "acceptedAnswers" | "explanation">>(currentQuestionIndex);
      return item ? { ...item, displayAnswer: revealed?.displayAnswer ?? "", acceptedAnswers: [], explanation: revealed?.explanation ?? null } : null;
    })()
    : session.questions[currentQuestionIndex];

  const advance = useCallback(() => {
    if (currentQuestionIndex >= questionTotal - 1) {
      if (embedded) onComplete(correctCount);
      else setFinished(true);
      return;
    }

    const next = () => {
      setCurrentQuestionIndex((previous) => previous + 1);
      setAnswer("");
      setRevealed(null);
      setTimeLeft(session.secondsPerQuestion);
      setResolved(false);
      setLastWasCorrect(false);
    };
    // Verified: the next puzzle is served (and its clock started) only now.
    if (verified) void verified.open(currentQuestionIndex + 1).then(next, next);
    else next();
  }, [correctCount, currentQuestionIndex, embedded, onComplete, questionTotal, session.secondsPerQuestion, verified]);

  const submitAnswer = useCallback(() => {
    if (resolved || !currentQuestion || pending) {
      return;
    }

    if (verified) {
      setPending(true);
      void verified.act<unknown, { displayAnswer: string; explanation: string | null; correct: boolean }>(currentQuestionIndex, { type: "guess", text: answer.trim() || null })
        .then((step) => {
          if (!step.reveal) return;
          setRevealed({ displayAnswer: step.reveal.displayAnswer, explanation: step.reveal.explanation });
          playSfx(step.reveal.correct ? "dailyCorrect" : "wrongAnswer");
          if (step.reveal.correct) setCorrectCount((previous) => previous + 1);
          setLastWasCorrect(step.reveal.correct);
          setResolved(true);
        })
        .catch(() => undefined)
        .finally(() => setPending(false));
      return;
    }

    const isCorrect = fuzzyMatchesAnswer(answer, currentQuestion.acceptedAnswers);

    playSfx(isCorrect ? "dailyCorrect" : "wrongAnswer");
    if (isCorrect) {
      setCorrectCount((previous) => previous + 1);
    }

    setLastWasCorrect(isCorrect);
    setResolved(true);
  }, [answer, currentQuestion, resolved, pending, verified, currentQuestionIndex]);

  useEffect(() => {
    if (resolved || !currentQuestion || embedded) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          window.setTimeout(() => submitAnswer(), 0);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [currentQuestion, resolved, submitAnswer, embedded]);

  useEffect(() => {
    if (!resolved) {
      return;
    }

    // Embedded (promo): complete immediately, operator advances manually.
    const timeout = window.setTimeout(() => {
      advance();
    }, embedded ? 0 : 1500);

    return () => window.clearTimeout(timeout);
  }, [advance, resolved, embedded]);

  if (!currentQuestion) {
    return null;
  }

  return (
    <div className={embedded ? "flex flex-col text-white" : "fixed inset-0 z-40 flex flex-col bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat text-white"}>
      {/* Header + gameplay as one centred composition (shared daily stage). */}
      <DailyGameStage
        header={
          embedded ? (
            <EmbeddedCounterPill current={embedded.current} total={embedded.total} />
          ) : (
            <DailyChallengeHeader
              onQuit={() => setShowQuitDialog(true)}
              currentIndex={currentQuestionIndex}
              total={session.questionCount}
              timeLeft={timeLeft}
              className="px-0 pt-0"
            />
          )
        }
        contentClassName={"max-w-[900px]"}
      >
        <div className="w-full">
        {/* Question card */}
        {currentQuestion.prompt && (
          <div
            className="rounded-[24px] border border-white/10 bg-white/5 px-5 py-5 text-center text-white backdrop-blur-sm sm:px-6 sm:py-6"
            style={{
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 700,
              fontSize: 'clamp(15px, 1.9vw, 26px)',
            }}
          >
            <p className="[overflow-wrap:anywhere] leading-snug">{footballText(currentQuestion.prompt)}</p>
          </div>
        )}

        {/* Image clues — yellow bordered cards */}
        <div className="mt-3 grid gap-2.5 md:grid-cols-2">
          <div
            className="overflow-hidden rounded-[16px] p-2"
            style={{
              border: '2px solid rgba(255,229,0,0.3)',
              boxShadow: '0 0 6.334px 1.32px rgba(255,229,0,0.1)',
            }}
          >
            <img
              {...optimizedRemoteImageProps(currentQuestion.imageAUrl, 448)}
              alt={locale === "it" ? "Indizio A del rebus" : locale === "ar" ? "التلميح الأول للغز" : locale === "id" ? "Petunjuk A untuk teka-teki" : "Football logic clue A"}
              className="h-48 w-full rounded-[12px] bg-white/[0.06] object-contain p-4"
            />
          </div>
          <div
            className="overflow-hidden rounded-[16px] p-2"
            style={{
              border: '2px solid rgba(255,229,0,0.3)',
              boxShadow: '0 0 6.334px 1.32px rgba(255,229,0,0.1)',
            }}
          >
            <img
              {...optimizedRemoteImageProps(currentQuestion.imageBUrl, 448)}
              alt={locale === "it" ? "Indizio B del rebus" : locale === "ar" ? "التلميح الثاني للغز" : locale === "id" ? "Petunjuk B untuk teka-teki" : "Football logic clue B"}
              className="h-48 w-full rounded-[12px] bg-white/[0.06] object-contain p-4"
            />
          </div>
        </div>

        <DailyAnswerInput
          value={answer}
          onChange={setAnswer}
          onSubmit={submitAnswer}
          placeholder={copy.typeYourAnswer}
          submitLabel={copy.submit}
          disabled={resolved || pending}
        />

        {/* OpenMoji icons are CC BY-SA 4.0 — attribution is a licence condition. */}
        <p className="mt-3 text-center text-[10px] text-white/30">
          {locale === "it" ? "Icone" : locale === "ar" ? "الأيقونات" : locale === "id" ? "Ikon" : "Icons"}: <a href="https://openmoji.org" target="_blank" rel="noreferrer" className="underline">OpenMoji</a> (CC BY-SA 4.0)
        </p>

        {/* Result feedback */}
        {resolved && (
          <div
            className="mt-3 rounded-[16px] px-4 py-3"
            style={{
              backgroundColor: lastWasCorrect ? 'rgba(56,182,14,0.15)' : 'rgba(251,49,1,0.15)',
              border: lastWasCorrect ? '2px solid rgba(56,182,14,0.5)' : '2px solid rgba(251,49,1,0.5)',
            }}
          >
            <div className="flex items-center justify-center gap-2" style={{ ...poppins, fontSize: 'clamp(13px, 1.7vw, 20px)', color: lastWasCorrect ? '#58CC02' : '#FB3101' }}>
              {lastWasCorrect ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
              <span>
                {lastWasCorrect ? copy.correct : `${copy.answerPrefix}${labelColon(locale)} ${currentQuestion.displayAnswer}`}
              </span>
            </div>
            {currentQuestion.explanation && (
              <p className="mt-1 text-center text-sm text-white/55" style={{ fontFamily: "'Poppins', sans-serif" }}>
                {footballText(currentQuestion.explanation)}
              </p>
            )}
          </div>
        )}

        {/* Score (hidden in embedded flows — the shell owns the score) */}
        {!embedded && (
          <div className="mt-4 flex items-center justify-between text-sm" style={poppins}>
            <span className="text-white/55">{copy.score}</span>
            <span className="text-white">{correctCount}</span>
          </div>
        )}
        </div>
      </DailyGameStage>

      <QuitGameDialog
        open={showQuitDialog}
        onOpenChange={setShowQuitDialog}
        onQuit={onBack}
      />

      <DailyChallengeCompleteModal
        attempt={verified?.attempt}
        practice={practice}
        open={finished}
        title={session.title}
        correct={verified?.attempt.result?.score ?? correctCount}
        total={questionTotal}
        challengeType={session.challengeType}
        onDone={(nextPath) => onComplete(verified?.attempt.result?.score ?? correctCount, nextPath)}
      />
    </div>
  );
}
