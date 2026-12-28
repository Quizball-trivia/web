"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { CalendarDays, Flame, Loader2, Share2, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { StreakPay } from "@/features/rewards/rewards.api";
import { PlayNext } from "@/features/play/season3/PlayNext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { wordDailyCopy } from "@/features/wordgames/copy";
import type { WordBoard } from "@/features/wordgames/daily/wordDaily.api";
import { poppins } from "@/features/wordgames/ui";
import { cn } from "@/lib/utils";
import { SkyShotRanking } from "./SkyShotRanking";
import { skyShotCopy, type SkyShotCopy } from "./skyShot.copy";
import type { SkyShotCheck, SkyShotKickResult, SkyShotPrompt, SkyShotState, SkyShotStreak } from "./skyShot.game";
import { TierIcon, tierColour } from "./skyShot.icons";
import { betterThan, formatAltitude, heightOfScore, metresAt, verdictOf } from "./skyShot.logic";

const CTA = "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-yellow text-base font-bold uppercase text-black transition-colors hover:brightness-105 active:brightness-95 disabled:opacity-50";
export const ROUND = "flex size-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md hover:bg-black/60";
/** The result's cards: brand blue fading into deep navy, the scene faintly behind. */
const PANEL = "border border-brand-blue-soft/20 bg-[linear-gradient(165deg,hsl(var(--brand-blue)/0.38)_0%,hsl(228_70%_12%/0.94)_60%)] shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-md";
const altitudeOfScore = (score: number) => formatAltitude(metresAt(heightOfScore(score)));

/** A screen wide enough for the side-by-side result (Tailwind's lg). */
export function useWideScreen() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const read = () => setWide(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return wide;
}

/** The close button: in the HUD's own row on a phone, the screen's top-right corner on a wide screen. */
export function ExitButton({ onClick, label }: { onClick: () => void; label: string }) {
  return <button type="button" onClick={onClick} aria-label={label} className={cn(ROUND, "pointer-events-auto lg:fixed lg:right-6 lg:top-6 lg:z-50 lg:size-12")}><X className="size-5" /></button>;
}

/** The seven kicks, one row each: the height it reached, the question and what you answered; a row opens to the answers others gave. */
function KickList({ results, checks, copy, promptText }: { results: readonly SkyShotKickResult[]; checks: readonly SkyShotCheck[]; copy: SkyShotCopy; promptText: (p: SkyShotPrompt | null) => string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div data-sky-shot-log>
      <h2 className="px-1 text-lg font-black text-white" style={poppins}>{copy.summary}</h2>
      <ul className="mt-2 space-y-0.5">
        {results.map((r, i) => {
          const expanded = open === i;
          // Nothing is worth more than an answer of the rarest tier.
          const waits = r.tier === 4 ? undefined : checks.find((check) => check.kick === i && check.status === "waiting");
          return (
            <li key={i}>
              <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : i)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-white/[0.06]">
                <TierIcon tier={r.tier} size={40} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-xs text-white/55", !expanded && "truncate")}>{r.prompt ? promptText(r.prompt) : `#${i + 1}`}</span>
                  <span className={cn("block text-base font-black", !expanded && "truncate", r.found ? "text-white" : "text-white/40")} style={poppins}>{r.found ?? copy.notFound}</span>
                  {waits && <span className="flex items-center gap-1.5 text-xs font-bold text-brand-yellow" data-sky-shot-later><Loader2 className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />{(r.found ? copy.checkingBetter : copy.checkingLater)(waits.text)}</span>}
                </span>
                <span className="shrink-0 text-lg font-black tabular-nums" style={{ ...poppins, color: r.points ? tierColour(r.tier) : "rgba(255,255,255,0.35)" }}>+{r.points}</span>
              </button>
              {expanded && (r.obvious || (r.rarest && r.rarest.length > 0)) && (
                <div className="space-y-1 pb-3 pl-[60px] pr-2 text-xs">
                  {r.obvious && <p className="text-white/60"><span className="font-bold text-white/40">{copy.obvious}:</span> {r.obvious}</p>}
                  {r.rarest && r.rarest.length > 0 && <p className="text-white/75"><span className="font-bold" style={{ color: tierColour(4) }}>{copy.rarest}:</span> {r.rarest.join(" · ")}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export interface SkyShotEndProps {
  locale: string;
  state: Pick<SkyShotState, "results" | "checks" | "score" | "maxScore" | "rank" | "ranked">;
  number: number | null;
  board: WordBoard | null;
  /** Set when reading the ranking failed: the ranking offers to try again. */
  onBoardRetry?: () => void;
  boardTitle: string;
  countdown: string | null;
  member: boolean;
  streak: SkyShotStreak | null;
  /** What the streak pays (members with the rewards on): today's coins once played, and what comes next. */
  pay?: StreakPay | null;
  /** Under an unranked result: why it is not on the board. */
  practiceNote: string;
  todayMissing?: ReactNode;
  signIn: (placement: string, className: string, label: string) => ReactNode;
  copied: boolean;
  promptText: (prompt: SkyShotPrompt | null) => string;
  onShare: () => void;
  onArchive: () => void;
  onExit: () => void;
  exitLabel: string;
}

/**
 * The day's result. A phone keeps the stadium on top and the result in a sheet; a wide screen keeps the ball in the sky
 * in the middle, the score and the flight log on the left and the day's ranking on the right.
 */
export function SkyShotEnd(props: SkyShotEndProps) {
  const { locale, state, number, board, onBoardRetry, boardTitle, countdown, member, streak, pay = null, practiceNote, todayMissing, signIn, copied, promptText, onShare, onArchive, onExit, exitLabel } = props;
  const g = skyShotCopy(locale);
  const d = wordDailyCopy(locale);
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  // The board is read after the run, so its rank is the newer one once it is there.
  const rank = state.ranked ? (board?.me?.rank ?? state.rank) : state.rank;
  const percent = board ? betterThan(rank, board.players) : null;
  const rankLabel = state.ranked && rank !== undefined ? d.rank(rank) : null;
  const streakDays = streak && streak.current > 0 ? streak.current : 0;
  const title = <>{g.endTitle}{number !== null && ` · #${number}`}</>;
  const ranking = <SkyShotRanking board={board} title={boardTitle} empty={d.board.empty} players={d.board.players} member={member} failed={onBoardRetry && { label: d.retry, onRetry: onBoardRetry }} />;
  const kicks = <KickList results={state.results} checks={state.checks ?? []} copy={g} promptText={promptText} />;
  const badges = <div className="flex flex-wrap gap-1" aria-hidden>{state.results.map((r, i) => <TierIcon key={i} tier={r.tier} size={30} />)}</div>;

  /** Score, verdict, the day's numbers and Share: one card. */
  const result = (wide: boolean) => (
    <div className={cn(!wide && "text-center")} data-sky-shot-end={wide ? undefined : ""} data-sky-shot-end-wide={wide ? "" : undefined}>
      <div className={cn("flex", wide ? "items-start justify-between gap-4" : "flex-col items-center text-center")}>
        <div className={cn(!wide && "flex flex-col items-center")}>
          {!wide && <p className="mb-3 text-[11px] font-black uppercase tracking-[0.3em] text-white/60">{title}</p>}
          {badges}
          <p className={cn("mt-3 font-black italic leading-none tabular-nums text-brand-yellow", wide ? "text-[clamp(4rem,6vw,5.5rem)]" : "text-7xl")} style={poppins} data-daily-final>
            {state.score}<span className="ml-1.5 text-[0.32em] not-italic text-white/50">/{state.maxScore}</span>
          </p>
        </div>
        {wide && <ChipStack altitude={altitudeOfScore(state.score)} rank={rankLabel} />}
      </div>
      {!wide && <div className="mt-3 flex justify-center"><ChipStack altitude={altitudeOfScore(state.score)} rank={rankLabel} row /></div>}
      <p className="mt-3 text-lg font-black leading-snug" style={poppins}>{g.verdicts[verdictOf(state.score)]}</p>
      {percent !== null && <p className="text-sm font-semibold text-white/70" data-sky-shot-percent>{g.betterThan(percent)}</p>}
      {!state.ranked && <p className="mt-2 text-xs text-white/60">{practiceNote}</p>}

      {/* A visitor has just played: the one moment an account has something to save. Above the countdown, so a phone shows it without scrolling the sheet. */}
      {!member && (
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-black/20 p-3 text-left" data-sky-shot-save>
          <Flame className="size-6 shrink-0 text-brand-yellow" aria-hidden />
          <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-white/85">{countdown ? g.guestPromptToday : g.guestPrompt}</p>
          {signIn("end", "inline-flex min-h-10 shrink-0 items-center rounded-full bg-brand-green px-4 py-1 text-center text-xs font-black uppercase tracking-wide text-white hover:bg-brand-green-deep", d.board.joinButton)}
        </div>
      )}
      {(countdown || member) && (
        <div className={cn("mt-5 grid divide-x divide-white/10 rounded-2xl bg-black/20 py-3 text-left", countdown && member ? "grid-cols-2" : "grid-cols-1")}>
          {countdown && (
            <div className="px-4" data-sky-shot-countdown>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/55">{g.nextIn}</p>
              <p className="mt-0.5 text-xl font-black tabular-nums" style={poppins}>{countdown}</p>
            </div>
          )}
          {member && (
            <div className="flex items-center gap-2.5 px-4" data-sky-shot-streak-card>
              <Flame className={cn("size-6 shrink-0", streakDays ? "text-brand-yellow" : "text-white/40")} aria-hidden />
              <div className="min-w-0">
                <p className="text-sm font-black leading-snug" style={poppins}>{streakDays > 0 ? g.streak(streakDays) : g.streakStart}</p>
                {/* Played: what today paid. Not counted (an old day, a practice run): what playing today pays. */}
                {pay && (
                  <>
                    <p className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-sm font-black tabular-nums text-brand-yellow" data-sky-shot-streak-pay={pay.today}>
                      <CoinIcon size={15} />+{pay.today.toLocaleString(locale)}
                    </p>
                    {pay.next && <p className="mt-0.5 text-[11px] font-semibold leading-snug text-white/55">{tr("streak.payNext", { days: pay.next.days, coins: pay.next.coins.toLocaleString(locale) })}</p>}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={onShare} className={cn(CTA, "flex-1")} style={poppins} aria-live="polite"><Share2 className="size-5" aria-hidden />{copied ? d.copied : d.share}</button>
        <button type="button" onClick={onArchive} aria-label={d.archive} title={d.archive} className="flex h-12 shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-sm font-bold text-white/85 hover:bg-white/[0.12]">
          <CalendarDays className="size-4" aria-hidden /><span className={cn(!wide && "sr-only")}>{d.archive}</span>
        </button>
      </div>
      <PlayNext className="mt-5" />
    </div>
  );

  return (
    <>
      <header className="pointer-events-auto flex items-center justify-between lg:justify-end">
        <ExitButton onClick={onExit} label={exitLabel} />
        {streakDays > 0 && (
          <span className="flex h-11 items-center gap-1 rounded-full border border-brand-yellow/60 bg-black/45 px-3 text-sm font-black tabular-nums text-brand-yellow backdrop-blur-md lg:hidden" data-sky-shot-streak><Flame className="size-4" aria-hidden />{streakDays}</span>
        )}
      </header>

      {/* Phone: the result rises from the bottom over the stadium; the ranking before the kicks. */}
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className={cn(PANEL, "pointer-events-auto absolute inset-x-0 bottom-0 max-h-[62%] overflow-y-auto rounded-b-none rounded-t-[32px] border-x-0 border-b-0 px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3 lg:hidden")}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
        {todayMissing && <div className="mb-4">{todayMissing}</div>}
        {result(false)}
        <div className="mt-7">{ranking}</div>
        <div className="mt-7">{kicks}</div>
      </motion.div>

      {/* Wide screen: the result and the kicks on the left, the ball in the middle, the ranking on the right. */}
      <div className="hidden lg:block">
        <p className="pointer-events-none fixed left-[max(2rem,4vw)] top-6 flex h-12 items-center text-xs font-black uppercase tracking-[0.34em] text-white/75">{title}</p>
        <motion.section initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 220, damping: 28 }}
          className="pointer-events-auto fixed bottom-6 left-[max(2rem,4vw)] top-20 flex w-[min(30rem,34vw)] flex-col gap-4 overflow-y-auto">
          {todayMissing && <div>{todayMissing}</div>}
          <div className={cn(PANEL, "shrink-0 rounded-[28px] p-6")}>{result(true)}</div>
          <div className={cn(PANEL, "min-h-64 flex-1 overflow-y-auto rounded-[28px] p-4")}>{kicks}</div>
        </motion.section>

        <motion.aside initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 220, damping: 30, delay: 0.08 }}
          className={cn(PANEL, "pointer-events-auto fixed bottom-6 right-6 top-20 w-[min(26rem,30vw)] overflow-y-auto rounded-[28px] p-5")} data-sky-shot-panel>
          {ranking}
        </motion.aside>
      </div>
    </>
  );
}

/** Altitude and today's rank, stacked beside the score on a wide screen or side by side on a phone. */
function ChipStack({ altitude, rank, row = false }: { altitude: string; rank: string | null; row?: boolean }) {
  return (
    <div className={cn("flex gap-2", row ? "flex-wrap justify-center" : "flex-col items-end pt-1")}>
      <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-base font-black tabular-nums" style={poppins} data-sky-shot-final-altitude>▲ {altitude}</span>
      {rank && <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-black" style={poppins}>{rank}</span>}
    </div>
  );
}
