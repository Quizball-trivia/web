"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Bell, Check, ChevronRight, Flame, Target, Trophy } from "lucide-react";
import { BrandIcon } from "@/components/brand/BrandIcon";
import { useLocale } from "@/contexts/LocaleContext";
import { getWeekendLeagueCurrent } from "@/lib/api/endpoints";
import { WEEKEND_LEAGUE_PAUSED } from "@/features/weekend-league/paused";
import {
  trackDailyComebackPromptShown,
  trackDailyComebackReminder,
  trackDailyWeekendLeagueCtaClicked,
  trackDailyWeekendLeagueCtaShown,
} from "@/lib/analytics/game-events";
import {
  loadDailyComebackExperimentVariant,
  type DailyComebackExperimentVariant,
} from "@/lib/experiments/dailyComebackExperiment";
import {
  loadDailyWeekendLeagueExperimentVariant,
  type DailyWeekendLeagueExperimentVariant,
} from "@/lib/experiments/dailyWeekendLeagueExperiment";
import {
  resolveDailyWeekendLeagueCta,
  type DailyWeekendLeagueCtaAction,
  type DailyWeekendLeagueCtaState,
} from "@/lib/experiments/dailyWeekendLeagueCta";
import { queryKeys } from "@/lib/queries/queryKeys";
import {
  getDailyComebackState,
  setDailyComebackReminder,
} from "@/lib/repositories/dailyChallenges.repo";
import { useAuthStore } from "@/stores/auth.store";
import { DailyNextUpRow } from "./DailyNextUpRow";
import { ReportFlag, numbered } from "@/features/report";
import type { DailyAttemptView } from "../verified/attemptApi";

export interface DailyChallengeWeekendLeagueCta {
  state: DailyWeekendLeagueCtaState;
  action: DailyWeekendLeagueCtaAction;
  currentQp: number;
  targetQp: number;
  onClick: () => void;
}

export interface DailyChallengeComebackCta {
  streakDays: number;
  tomorrowBonusCoins: number;
  remindersEnabled: boolean;
  reminderScheduled: boolean;
  onReminder: () => Promise<void>;
}

/** The challenges answered in the player's own words, where a right answer can be refused. */
const TYPED_CHALLENGES: ReadonlySet<string> = new Set(["clues", "careerPath", "countdown", "missingXi", "passChain", "footballLogic", "cardDetective"]);

interface DailyChallengeCompleteModalProps {
  open: boolean;
  title: string;
  correct: number;
  total: number;
  onDone: (nextPath?: string) => void;
  /** Sample / training round: no Weekend League, comeback or reminder prompts, no member queries. */
  practice?: boolean;
  /** Games scored in coins or points rather than correct answers show this instead of "N / total". */
  scoreLabel?: string;
  scoreValue?: string;
  /** The challenge just finished — kept out of the next-up suggestions (its completion is still being saved). */
  challengeType?: string;
  /** A game's own next step shown under the score (Stat Sniper: play the same game with friends). */
  friendAction?: ReactNode;
  /** Opt-in, game-specific breakdown under the score (Pass Chain routes, Career Path review, personal bests). */
  details?: ReactNode;
  /** The server's record of this run: what a report about one of its questions is found by. Absent for a sample. */
  attempt?: DailyAttemptView;
}

export function DailyChallengeCompleteModal({
  open,
  title,
  correct,
  total,
  onDone,
  practice = false,
  scoreLabel,
  scoreValue,
  challengeType,
  friendAction,
  details,
  attempt,
}: DailyChallengeCompleteModalProps) {
  if (!open) return null;

  // Practice / sample rounds: the sample result card is the one and only end
  // screen, so this modal finishes immediately instead of stacking on it.
  if (practice) return <PracticeAutoDone onDone={onDone} />;

  const contentProps = { title, correct, total, onDone, practice, scoreLabel, scoreValue, challengeType, friendAction, details, attempt };
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) {
    return <DailyChallengeCompleteModalContent {...contentProps} />;
  }

  return <DailyChallengeCompleteModalExperiment {...contentProps} />;
}

function PracticeAutoDone({ onDone }: { onDone: (nextPath?: string) => void }) {
  const doneRef = useRef(false);
  useEffect(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);
  return null;
}

type OpenModalProps = Omit<DailyChallengeCompleteModalProps, "open">;

function DailyChallengeCompleteModalExperiment(props: OpenModalProps) {
  const createdAt = useAuthStore((state) => state.user?.created_at);
  const country = useAuthStore((state) => state.user?.country);
  const assignmentKey = country?.trim().toUpperCase() ?? "unknown";

  return (
    <DailyChallengeCompleteModalExperimentAssignment
      key={assignmentKey}
      {...props}
      country={country}
      createdAt={createdAt}
    />
  );
}

function DailyChallengeCompleteModalExperimentAssignment({
  country,
  createdAt,
  ...props
}: OpenModalProps & {
  country?: string | null;
  createdAt?: string | null;
}) {
  const isEligibleCountry = !WEEKEND_LEAGUE_PAUSED && country?.trim().toUpperCase() === "GE";
  const weekendLeagueQuery = useQuery({
    queryKey: queryKeys.weekendLeague.current(),
    queryFn: getWeekendLeagueCurrent,
    staleTime: 30_000,
    enabled: isEligibleCountry,
  });
  const comebackQuery = useQuery({
    queryKey: queryKeys.dailyChallenges.comeback(),
    queryFn: getDailyComebackState,
    staleTime: 30_000,
  });
  const tournament = weekendLeagueQuery.data?.tournament ?? null;
  const you = weekendLeagueQuery.data?.you ?? null;
  const [weekendLeagueVariant, setWeekendLeagueVariant] =
    useState<DailyWeekendLeagueExperimentVariant>("not_enrolled");
  const [weekendLeagueAssignmentResolved, setWeekendLeagueAssignmentResolved] = useState(false);
  const [comebackVariant, setComebackVariant] =
    useState<DailyComebackExperimentVariant>("not_enrolled");
  const [reminderScheduledByClick, setReminderScheduledByClick] = useState(false);
  const weekendLeagueAssignmentRef =
    useRef<Promise<DailyWeekendLeagueExperimentVariant> | null>(null);
  const comebackAssignmentRef =
    useRef<Promise<DailyComebackExperimentVariant> | null>(null);
  const trackedWeekendLeaguePromptRef = useRef(false);
  const trackedComebackPromptRef = useRef(false);

  useEffect(() => {
    if (!isEligibleCountry) return;

    if (
      !weekendLeagueQuery.isSuccess
      || weekendLeagueQuery.isFetching
    ) {
      return;
    }

    if (!tournament) return;

    if (!weekendLeagueAssignmentRef.current) {
      weekendLeagueAssignmentRef.current = loadDailyWeekendLeagueExperimentVariant({
        createdAt,
        country,
      });
    }

    let active = true;
    void weekendLeagueAssignmentRef.current.then((variant) => {
      if (!active) return;
      setWeekendLeagueVariant(variant);
      setWeekendLeagueAssignmentResolved(true);
    });
    return () => {
      active = false;
    };
  }, [
    country,
    createdAt,
    isEligibleCountry,
    tournament,
    weekendLeagueQuery.isFetching,
    weekendLeagueQuery.isSuccess,
  ]);
  const weekendLeagueResolved = !isEligibleCountry
    || weekendLeagueAssignmentResolved
    || (weekendLeagueQuery.isSuccess && !weekendLeagueQuery.isFetching && !tournament);

  // The existing Daily→Weekend League experiment owns this surface while its
  // flag is active. The comeback experiment only enrolls after that flag no
  // longer assigns the player, preventing two treatments in one modal.
  useEffect(() => {
    if (
      !weekendLeagueResolved
      || weekendLeagueVariant !== "not_enrolled"
      || !comebackQuery.isSuccess
      || comebackQuery.isFetching
    ) return;

    if (!comebackAssignmentRef.current) {
      comebackAssignmentRef.current = loadDailyComebackExperimentVariant(createdAt);
    }
    let active = true;
    void comebackAssignmentRef.current.then((variant) => {
      if (active) setComebackVariant(variant);
    });
    return () => {
      active = false;
    };
  }, [
    comebackQuery.isFetching,
    comebackQuery.isSuccess,
    createdAt,
    weekendLeagueResolved,
    weekendLeagueVariant,
  ]);

  const ctaDecision = resolveDailyWeekendLeagueCta({
    points: you?.qp.points,
    target: tournament?.qp_target ?? you?.qp.target,
    qualified: you?.qp.qualified,
    entered: you?.entered,
    tournamentStatus: tournament?.status,
  });
  const { action: ctaAction, currentQp, state: ctaState, targetQp } = ctaDecision;
  const weekendLeagueCta: DailyChallengeWeekendLeagueCta | undefined =
    isEligibleCountry && weekendLeagueVariant === "test" && tournament
      ? {
          state: ctaState,
          action: ctaAction,
          currentQp,
          targetQp,
          onClick: () => {
            trackDailyWeekendLeagueCtaClicked({
              state: ctaState,
              action: ctaAction,
              currentQp,
              targetQp,
              tournamentStatus: tournament?.status ?? null,
            });
            props.onDone(ctaDecision.nextPath);
          },
        }
      : undefined;

  const comebackState = comebackQuery.data;
  const reminderScheduled = reminderScheduledByClick
    || comebackState?.reminderScheduled === true;
  const comebackCta: DailyChallengeComebackCta | undefined =
    comebackVariant === "test" && comebackState
      ? {
          streakDays: comebackState.projectedStreakDays,
          tomorrowBonusCoins: comebackState.tomorrowBonusCoins,
          remindersEnabled: comebackState.remindersEnabled,
          reminderScheduled,
          onReminder: async () => {
            trackDailyComebackReminder({
              outcome: "clicked",
              streakDays: comebackState.projectedStreakDays,
            });
            try {
              await setDailyComebackReminder(true);
              setReminderScheduledByClick(true);
              trackDailyComebackReminder({
                outcome: "scheduled",
                streakDays: comebackState.projectedStreakDays,
              });
            } catch (error) {
              trackDailyComebackReminder({
                outcome: "failed",
                streakDays: comebackState.projectedStreakDays,
              });
              throw error;
            }
          },
        }
      : undefined;

  useEffect(() => {
    if (
      !isEligibleCountry
      || !tournament
      || weekendLeagueVariant !== "test"
      || trackedWeekendLeaguePromptRef.current
    ) return;
    trackedWeekendLeaguePromptRef.current = true;
    trackDailyWeekendLeagueCtaShown({
      state: ctaState,
      action: ctaAction,
      currentQp,
      targetQp,
      tournamentStatus: tournament?.status ?? null,
    });
  }, [
    ctaAction,
    ctaState,
    currentQp,
    weekendLeagueVariant,
    isEligibleCountry,
    targetQp,
    tournament,
  ]);

  useEffect(() => {
    if (
      comebackVariant !== "test"
      || !comebackState
      || trackedComebackPromptRef.current
    ) return;
    trackedComebackPromptRef.current = true;
    trackDailyComebackPromptShown({
      streakDays: comebackState.projectedStreakDays,
      tomorrowBonusCoins: comebackState.tomorrowBonusCoins,
      remindersEnabled: comebackState.remindersEnabled,
    });
  }, [comebackState, comebackVariant]);

  return (
    <DailyChallengeCompleteModalContent
      {...props}
      weekendLeagueCta={weekendLeagueCta}
      comebackCta={comebackCta}
    />
  );
}

export function DailyChallengeCompleteModalContent({
  title,
  correct,
  total,
  onDone,
  practice = false,
  scoreLabel,
  scoreValue,
  challengeType,
  friendAction,
  details,
  attempt,
  weekendLeagueCta,
  comebackCta,
}: OpenModalProps & {
  weekendLeagueCta?: DailyChallengeWeekendLeagueCta;
  comebackCta?: DailyChallengeComebackCta;
}) {
  const { t, locale } = useLocale();
  const [reminderPending, setReminderPending] = useState(false);
  const [reminderFailed, setReminderFailed] = useState(false);

  const isWeekendLeagueEntered = weekendLeagueCta?.state === "entered";
  const isWeekendLeagueQualified = weekendLeagueCta?.state === "qualified";
  const displayedQp = weekendLeagueCta
    ? Math.max(0, Math.min(weekendLeagueCta.currentQp, weekendLeagueCta.targetQp))
    : 0;
  const remainingQp = weekendLeagueCta
    ? Math.max(0, weekendLeagueCta.targetQp - displayedQp)
    : 0;
  const qpProgress = weekendLeagueCta?.targetQp
    ? Math.round((displayedQp / weekendLeagueCta.targetQp) * 100)
    : 0;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat px-4 py-6">
      {/* Same backdrop as the app shell (AppShellPageChrome): the stadium
          pattern plus its radial tint, no extra scrim. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at top center, rgba(28,176,246,0.08), transparent 32%), radial-gradient(circle at bottom left, rgba(88,204,2,0.06), transparent 28%)",
        }}
      />
      <div className="relative flex w-full max-w-2xl flex-col items-center gap-5">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="daily-challenge-complete-title"
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-[24px] bg-brand-blue p-7 text-center sm:p-8"
      >
        <div className="mx-auto mb-4 flex size-20 items-center justify-center">
          <BrandIcon name="trophy" className="size-20 drop-shadow-[0_6px_16px_rgba(0,0,0,0.35)]" />
        </div>

        <h2 id="daily-challenge-complete-title" className="font-poppins text-[22px] font-semibold uppercase text-white sm:text-[26px]">
          {t("dailyGames.challengeComplete")}
        </h2>
        <p className="mt-1 font-poppins text-sm font-medium text-white/80">{title}</p>

        <div className="mt-5 rounded-[18px] bg-black/18 px-5 py-4">
          <p className="font-poppins text-xs font-semibold uppercase tracking-wide text-white/60">
            {scoreLabel ?? t("dailyGames.correctAnswers")}
          </p>
          {scoreValue !== undefined ? (
            <p className="mt-1 font-poppins text-4xl font-black leading-none text-brand-yellow">{scoreValue}</p>
          ) : (
            <p className="mt-1 font-poppins text-4xl font-black leading-none text-brand-yellow">
              {correct}
              <span className="text-white/55"> / {total}</span>
            </p>
          )}
        </div>

        {details && <div className="mt-4 text-left">{details}</div>}

        <p className="mt-4 font-poppins text-sm font-semibold text-white">
          {t("dailyGames.completionGreat")}
        </p>

        {friendAction && <div className="mt-5">{friendAction}</div>}

        {comebackCta && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.28 }}
            className="mt-5 border-y border-white/15 py-4 text-left"
          >
            <div className="flex items-center gap-2 text-brand-yellow">
              <Flame className="size-5 fill-current" aria-hidden />
              <p className="font-poppins text-base font-semibold text-white">
                {t("dailyGames.dayStreak", { count: comebackCta.streakDays })}
              </p>
            </div>

            <div className="mt-3 flex items-center justify-between gap-1.5" aria-label={t("dailyGames.streakProgress")}>
              {Array.from({ length: 7 }, (_, index) => {
                const day = index + 1;
                const complete = day <= comebackCta.streakDays;
                return (
                  <div
                    key={day}
                    className={`flex size-8 items-center justify-center rounded-full border font-poppins text-xs font-semibold ${
                      complete
                        ? "border-brand-yellow bg-brand-yellow text-black"
                        : "border-white/25 text-white/45"
                    }`}
                  >
                    {complete ? <Check className="size-4" aria-hidden /> : day}
                  </div>
                );
              })}
            </div>

            <div className="mt-3 rounded-[16px] bg-black/18 px-4 py-3">
              <p className="font-poppins text-[10px] font-semibold uppercase tracking-[0.12em] text-white/55">
                {t("dailyGames.tomorrowsStreakReward")}
              </p>
              <p className="mt-1 font-poppins text-sm font-semibold leading-snug text-white">
                {comebackCta.tomorrowBonusCoins > 0
                  ? t("dailyGames.tomorrowCoinReward", { count: comebackCta.tomorrowBonusCoins })
                  : t("dailyGames.keepStreakTomorrow")}
              </p>
            </div>

            {comebackCta.remindersEnabled && (
              <button
                type="button"
                disabled={comebackCta.reminderScheduled || reminderPending}
                onClick={() => {
                  setReminderPending(true);
                  setReminderFailed(false);
                  void comebackCta.onReminder()
                    .catch(() => setReminderFailed(true))
                    .finally(() => setReminderPending(false));
                }}
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-[22px] bg-brand-yellow font-poppins text-xs font-semibold uppercase tracking-wide text-black transition-colors hover:bg-brand-yellow-deep disabled:cursor-default disabled:opacity-80"
              >
                {comebackCta.reminderScheduled ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  <Bell className="size-4" aria-hidden />
                )}
                {comebackCta.reminderScheduled
                  ? t("dailyGames.reminderSetTomorrow")
                  : reminderPending
                    ? t("dailyGames.savingReminder")
                    : t("dailyGames.remindMeTomorrow")}
              </button>
            )}
            {reminderFailed && (
              <p className="mt-2 text-center font-poppins text-xs text-red-200">
                {t("dailyGames.reminderSaveFailed")}
              </p>
            )}
          </motion.div>
        )}

        {weekendLeagueCta && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.28 }}
            className="mt-5 border-y border-white/15 py-4 text-left"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center text-brand-yellow">
                {isWeekendLeagueQualified || isWeekendLeagueEntered ? (
                  <Trophy className="size-6" aria-hidden />
                ) : (
                  <Target className="size-6" aria-hidden />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-poppins text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
                    {t("weekendLeague.title")}
                  </p>
                  <span className="shrink-0 font-poppins text-[10px] font-semibold uppercase tracking-wide text-brand-green-light">
                    {isWeekendLeagueEntered
                      ? t("weekendLeague.joinedCta")
                      : isWeekendLeagueQualified
                        ? t("weekendLeague.qualified")
                        : t("weekendLeague.stageQualifying")}
                  </span>
                </div>
                <p className="mt-1 font-poppins text-sm font-semibold text-white">
                  {t("weekendLeague.qpProgress", {
                    current: displayedQp,
                    target: weekendLeagueCta.targetQp,
                  })}
                </p>
              </div>
            </div>

            <div
              role="progressbar"
              aria-label={t("weekendLeague.qpProgress", {
                current: displayedQp,
                target: weekendLeagueCta.targetQp,
              })}
              aria-valuemin={0}
              aria-valuemax={weekendLeagueCta.targetQp}
              aria-valuenow={displayedQp}
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/18"
            >
              <div
                className="h-full rounded-full bg-brand-green-light transition-[width] duration-500"
                style={{ width: `${qpProgress}%` }}
              />
            </div>

            <p className="mt-2 font-poppins text-[11px] font-semibold text-white/65">
              {remainingQp > 0
                ? t("weekendLeague.qpNeeded", { count: remainingQp })
                : isWeekendLeagueEntered
                  ? t("weekendLeague.enteredTitle")
                  : t("weekendLeague.qualified")}
            </p>

            <button
              type="button"
              onClick={weekendLeagueCta.onClick}
              className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-[22px] bg-brand-yellow font-poppins text-xs font-semibold uppercase tracking-wide text-black transition-colors hover:bg-brand-yellow-deep"
            >
              {weekendLeagueCta.action === "play_ranked"
                ? t("weekendLeague.playRanked")
                : weekendLeagueCta.action === "join_league"
                  ? t("weekendLeague.joinCta")
                  : t("weekendLeague.viewLeague")}
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </motion.div>
        )}

        <button
          type="button"
          onClick={() => onDone()}
          className={`h-12 w-full rounded-[28px] font-poppins text-sm font-semibold uppercase tracking-wide transition-colors ${
            weekendLeagueCta || comebackCta
              ? "mt-2 text-white/70 hover:text-white"
              : "mt-6 bg-brand-yellow text-black hover:bg-brand-yellow-deep"
          }`}
        >
          {t("dailyGames.backToChallenges")}
        </button>
        {attempt && <ReportFlag target={{ game: "daily-challenges", place: "solo", context: attempt.id }} locale={locale} items={numbered(Math.min(attempt.index + 1, attempt.itemCount))} typed={TYPED_CHALLENGES.has(challengeType ?? "")} className="mt-2" />}
      </motion.div>

      {/* Don't end on a dead end — offer the next game, streaming-style. */}
      {!practice && <DailyNextUpRow excludeDailyType={challengeType} onSelect={(href) => onDone(href)} />}
      </div>
    </div>
  );
}
