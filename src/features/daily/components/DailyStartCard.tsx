"use client";

import { Play } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { DailyChallengeSession } from "@/lib/domain/dailyChallenge";
import { attemptOf } from "../verified/attemptApi";
import { dailyStartCopy } from "./dailyStart.copy";

/** How many rounds a session plays (Countdown plays two lists, whatever the session carries). */
function roundsOf(session: DailyChallengeSession): number {
  const attempt = attemptOf(session);
  if (attempt) return attempt.itemCount;
  const own = session as unknown as Partial<Record<"questions" | "rounds" | "squads" | "puzzles" | "cards" | "statements", unknown[]>>;
  const count = (own.questions ?? own.rounds ?? own.squads ?? own.puzzles ?? own.cards ?? own.statements ?? []).length;
  return session.challengeType === "countdown" ? Math.min(2, count) : count;
}

/** Whether this session opens with the start card: not for a game with its own, nor for a run already under way (its clock is ticking). */
export function hasStartCard(session: DailyChallengeSession): boolean {
  const attempt = attemptOf(session);
  if (attempt && attempt.index >= 0) return false;
  return roundsOf(session) > 0 && dailyStartCopy(session, 1, "en") !== null;
}

/** Length and key rules before a solo daily. The game mounts (and its first clock starts) only on Start. */
export function DailyStartCard({ session, onStart, onBack }: { session: DailyChallengeSession; onStart: () => void; onBack: () => void }) {
  const { t, locale } = useLocale();
  const copy = dailyStartCopy(session, roundsOf(session), locale);
  if (!copy) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat px-4 py-6 font-poppins">
      <div data-testid="daily-start-card" className="w-full max-w-md rounded-[24px] border border-white/10 bg-surface-card/60 p-6 text-center text-white backdrop-blur-sm">
        <h1 className="text-2xl font-black">{session.title}</h1>
        <p data-daily-length className="mt-1 text-sm font-semibold text-brand-cyan">{copy.length}</p>
        <p data-daily-rule className="mt-4 text-sm font-medium leading-relaxed text-white/85">{copy.rule}</p>
        <button
          type="button"
          autoFocus
          onClick={onStart}
          className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-[20px] bg-brand-green text-base font-semibold text-white outline-none transition-colors hover:bg-brand-green-deep focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Play className="size-4 fill-current" aria-hidden /> {t("statSniper.start")}
        </button>
        {copy.timed && <p className="mt-2 text-xs font-medium text-white/55">{t("statSniper.timerNote")}</p>}
        <button type="button" onClick={onBack} className="mt-3 min-h-10 px-4 text-sm font-semibold text-white/60 hover:text-white">
          {t("dailyGames.unavailableBack")}
        </button>
      </div>
    </div>
  );
}
