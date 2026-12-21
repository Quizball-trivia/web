"use client";

import { motion, useReducedMotion } from "motion/react";
import { Coins, Loader2, TrendingDown, TrendingUp } from "lucide-react";
import { SIGN_UP_PATH } from "@/lib/seo/public-game-runtime";
import { SignInLink } from "@/features/marketing/public/PublicLinks";
import { poppins } from "@/features/wordgames/ui";
import { useTierLabel } from "@/hooks/useTierLabel";
import type { RankResultPayload } from "@/lib/realtime/socket.types";
import { cn } from "@/lib/utils";
import { EMBLEM } from "@/features/showdown/emblems";
import styles from "./RankReveal.module.css";
import { onlineCopy } from "./copy";

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

/** Where the RP sits inside its tier: 0..1, and the next tier's name (null at the top). */
function tierProgress(rp: number, bands: NonNullable<RankResultPayload["bands"]>) {
  const index = bands.reduce((at, band, i) => (rp >= band.minRp ? i : at), 0);
  const next = bands[index + 1] ?? null;
  const from = bands[index]?.minRp ?? 0;
  return { next, progress: next ? Math.min(1, Math.max(0, (rp - from) / (next.minRp - from))) : 1 };
}

/**
 * What a ranked match did to the player's rank in that game: placement progress, or the tier with the RP change and
 * the way to the next tier; the coins; and for a guest the prompt to sign up and keep it. `null` result: still asking.
 * Renders nothing for a match that was never ranked.
 */
export function RankResultPanel({ result, locale, returnTo, className, animateRank = false }: { animateRank?: boolean; result: RankResultPayload | null; locale: string; returnTo: string; className?: string }) {
  const c = onlineCopy(locale).result;
  const tierLabel = useTierLabel();
  const reduced = useReducedMotion() ?? false;
  if (result?.state === "unrated") return null;
  const shell = cn("rounded-3xl border border-white/10 bg-white/5 px-5 py-4 text-center", className);
  if (!result || result.state === "pending") {
    return (
      <div className={shell} data-rank-result="pending" aria-live="polite">
        <p className="flex items-center justify-center gap-2 text-sm font-bold text-white/70"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />{c.pending}</p>
      </div>
    );
  }
  if (result.state === "no_contest") {
    return (
      <div className={shell} data-rank-result="no_contest" aria-live="polite">
        <p className="text-sm font-bold text-white/80">{result.cause === "no_show" || result.cause === "left_before_start" ? c.noShow : c.noContest}</p>
      </div>
    );
  }
  const emblem = result.tier && Object.hasOwn(EMBLEM, result.tier) ? EMBLEM[result.tier as keyof typeof EMBLEM] : null;
  const placement = result.placement ?? null;
  const delta = result.deltaRp ?? null;
  const bands = result.bands ?? [];
  const progress = result.placed && result.rp !== undefined && bands.length > 0 ? tierProgress(result.rp, bands) : null;
  const tierMoved = result.tier && result.previousTier && result.tier !== result.previousTier && delta !== null;
  const reveal = animateRank && result.placed && !!(placement || tierMoved);
  const previous = result.previousTier;
  const oldBadge = previous && Object.hasOwn(EMBLEM, previous) ? EMBLEM[previous as keyof typeof EMBLEM] : null;
  const segments = placement && (
    <div className="mx-auto mt-3 flex max-w-[12rem] gap-1.5" aria-hidden>
      {Array.from({ length: placement.needed }, (_, i) => (
        <span key={i} className="h-2 flex-1 rounded-full bg-white/15">
          {i < placement.played && <span className={cn("block size-full rounded-full bg-brand-yellow", animateRank && i === placement.played - 1 && styles.segment)} />}
        </span>
      ))}
    </div>
  );
  return (
    <motion.div className={cn(shell, "relative overflow-hidden bg-gradient-to-b from-white/5 to-transparent", result.result === "win" ? "border-brand-green/40" : result.result === "loss" ? "border-brand-red-rust/40" : "border-brand-yellow/30")} data-rank-result="settled" aria-live="polite"
      initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      {!result.placed && placement && (
        <>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-brand-yellow" style={poppins}>{c.placement(placement.played, placement.needed)}</p>
          {segments}
          <p className="mt-3 text-sm text-white/75">{c.placementLeft(placement.needed - placement.played)}</p>
        </>
      )}
      {result.placed && result.tier && result.rp !== undefined && (
        <>
          <p className={cn("text-xs font-black uppercase tracking-[0.18em] text-white/60", reveal && styles.arrival)} style={poppins}>
            {placement ? c.placed : tierMoved ? (delta! > 0 ? c.promoted : c.relegated) : onlineCopy(locale).ranked}
          </p>
          <div className={cn(reveal && styles.reveal, reveal && !placement && (delta ?? 0) < 0 && styles.downward)}>
            {reveal && (
              <div aria-hidden className={styles.previous}>
                {placement ? (
                  <div className="w-full text-xs text-brand-yellow">
                    {c.placement(placement.played, placement.needed)}
                    {segments}
                  </div>
                ) : previous && (
                  <>
                    {oldBadge && <span className="size-12 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(/dev-emblems/patch/${oldBadge}.webp)` }} />}
                    {tierLabel(previous)}
                  </>
                )}
              </div>
            )}
            <div className={cn("mt-1 flex items-center justify-center gap-2", reveal && styles.arrival)}>
              {emblem && <span aria-hidden className="size-12 shrink-0 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(/dev-emblems/patch/${emblem}.webp)` }} />}
              <p className="min-w-0 break-words text-xl font-black uppercase sm:text-2xl" style={poppins} data-rank-tier={result.tier}>{tierLabel(result.tier)}</p>
            </div>
          </div>
          <p className={cn("mt-1 flex items-center justify-center gap-2 text-lg font-black tabular-nums", reveal && styles.points)} style={poppins}>
            <span>{result.rp} {c.rp}</span>
            {delta !== null && (
              <span data-rank-delta={delta} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm", delta > 0 ? "bg-brand-green text-surface-page" : delta < 0 ? "bg-brand-red-rust text-white" : "bg-white/15 text-white/80")}>
                {delta > 0 ? <TrendingUp className="size-3.5" aria-hidden /> : delta < 0 ? <TrendingDown className="size-3.5" aria-hidden /> : null}
                {signed(delta)} {c.rp}
              </span>
            )}
          </p>
          {progress && (
            <div className={cn("mt-3", reveal && styles.points)}>
              <div className="h-2 overflow-hidden rounded-full bg-white/15" aria-hidden>
                <motion.div className="h-full rounded-full bg-brand-yellow" initial={reduced ? false : { width: 0 }} animate={{ width: `${progress.progress * 100}%` }} transition={{ delay: reveal && !reduced ? 1.15 : 0, duration: 0.6, ease: "easeOut" }} />
              </div>
              {progress.next && <p className="mt-1.5 text-xs font-bold text-white/55">{tierLabel(progress.next.tier)} · {progress.next.minRp} {c.rp}</p>}
            </div>
          )}
        </>
      )}
      {(result.coins ?? 0) > 0 && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-yellow px-3 py-1 text-sm font-black text-black" style={poppins} data-rank-coins={result.coins}>
          <Coins className="size-4" aria-hidden />+{result.coins} {c.coins}
        </p>
      )}
      {result.coinsNote === "daily_limit" && <p className="mt-3 text-xs font-bold text-white/65" data-rank-coins-note="daily_limit">{c.coinLimit}</p>}
      {result.coinsNote === "held" && <p className="mt-3 text-xs font-bold text-white/65" data-rank-coins-note="held">{c.coinsPending(result.pendingCoins ?? 0)}</p>}
      {result.provisional && (
        <div className="mt-4 rounded-2xl border border-brand-yellow/60 bg-brand-yellow/10 px-4 py-3" data-rank-guest>
          <p className="text-sm font-black text-white" style={poppins}>{(result.guestCoins ?? 0) > 0 ? c.guestTitleCoins(result.guestCoins!) : c.guestTitle}</p>
          <p className="mt-1 text-sm text-white/80">{c.guestBody}</p>
          <SignInLink href={SIGN_UP_PATH} placement="ranked_result" modeId={result.game} returnTo={returnTo}
            className="mt-3 inline-flex h-10 items-center rounded-full bg-brand-yellow px-5 text-xs font-black uppercase text-black hover:bg-brand-yellow-deep">
            {c.signUp}
          </SignInLink>
        </div>
      )}
    </motion.div>
  );
}

/** The line under the score for a match one side walked out of. */
export function forfeitLine(result: RankResultPayload | null, locale: string): string | null {
  if (result?.state !== "settled" || !result.result) return null;
  const c = onlineCopy(locale).result;
  if (result.result === "loss" && result.forfeit) return c.youLeft;
  return null;
}

/**
 * The same result as one compact line, for a full-time screen that has no room for the panel (Quiz Match): placement
 * progress, or tier, RP and the change; coins; for a guest the sign-up link. Nothing for an unrated match.
 */
export function RankResultChip({ result, locale, returnTo, className }: { result: RankResultPayload | null; locale: string; returnTo: string; className?: string }) {
  const copy = onlineCopy(locale);
  const c = copy.result;
  const tierLabel = useTierLabel();
  if (!result || result.state === "unrated") return null;
  const shell = cn("inline-flex min-h-9 max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full bg-surface-deep px-4 py-1.5 text-xs font-black ring-1 ring-white/15", className);
  if (result.state === "pending") return <div className={shell} style={poppins} data-rank-chip="pending"><Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />{c.pending}</div>;
  if (result.state === "no_contest") return <div className={shell} style={poppins} data-rank-chip="no_contest">{c.noContest}</div>;
  const delta = result.deltaRp ?? null;
  return (
    <div className={shell} style={poppins} data-rank-chip="settled" aria-live="polite">
      {!result.placed && result.placement && <span className="text-brand-yellow">{c.placement(result.placement.played, result.placement.needed)}</span>}
      {result.placed && result.tier && result.rp !== undefined && <span>{tierLabel(result.tier)} · {result.rp} {c.rp}</span>}
      {delta !== null && <span className={delta > 0 ? "text-brand-green-light" : delta < 0 ? "text-brand-red-light" : "text-white/70"}>{signed(delta)} {c.rp}</span>}
      {(result.coins ?? 0) > 0 && <span className="text-brand-yellow">+{result.coins} {c.coins}</span>}
      {result.coinsNote === "daily_limit" && <span className="font-bold text-white/65">{c.coinLimit}</span>}
      {result.coinsNote === "held" && <span className="font-bold text-white/65">{c.coinsPending(result.pendingCoins ?? 0)}</span>}
      {result.provisional && (
        <SignInLink href={SIGN_UP_PATH} placement="ranked_result_chip" modeId={result.game} returnTo={returnTo} className="text-brand-yellow underline underline-offset-2">
          {(result.guestCoins ?? 0) > 0 ? c.guestTitleCoins(result.guestCoins!) : c.guestTitle}
        </SignInLink>
      )}
    </div>
  );
}
