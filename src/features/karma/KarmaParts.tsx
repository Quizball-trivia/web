"use client";

import { useEffect, useRef, useState } from "react";
import { Shield, ShieldAlert, ShieldCheck, ShieldOff, ShieldX } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { KarmaBand } from "@/lib/realtime/socket.types";
import { cn } from "@/lib/utils";
import type { MatchKarma } from "./useMatchKarma";

const LOOK: Record<KarmaBand, { icon: typeof Shield; text: string }> = {
  good: { icon: ShieldCheck, text: "text-brand-green-light" },
  yellow: { icon: Shield, text: "text-brand-yellow" },
  red: { icon: ShieldAlert, text: "text-brand-orange" },
  suspended: { icon: ShieldX, text: "text-brand-red-light" },
};

/** Green again from here (the server's rule). */
export const KARMA_GREEN = 80;

const NOTICE_MS = 4_000;
const MINUTE = 60_000;

/** "5 min", "24 h". Our own words: browsers have no units for Georgian. */
export function waitText(ms: number, t: ReturnType<typeof useLocale>["t"]): string {
  const minutes = Math.max(1, Math.ceil(ms / MINUTE));
  return minutes >= 90 ? t("karma.hours", { n: Math.ceil(minutes / 60) }) : t("karma.minutes", { n: minutes });
}

/** Someone's karma by colour: never their number. `size` in px, or any CSS length. */
export function KarmaBadge({ band, size = 16, label = false, className }: { band: KarmaBand; size?: number | string; label?: boolean; className?: string }) {
  const { t } = useLocale();
  const { icon: Icon, text } = LOOK[band];
  const name = `${t("karma.title")}: ${t(`karma.${band}` as const)}`;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 font-semibold", text, className)} title={name} data-karma-band={band}>
      <Icon role={label ? undefined : "img"} aria-hidden={label || undefined} aria-label={label ? undefined : name} style={{ width: size, height: size }} strokeWidth={2.5} />
      {label && <span>{name}</span>}
    </span>
  );
}

/** In the leave pop-up: what pressing Leave does to the player's karma. `loss`: what else it costs in this game. */
export function KarmaLeaveNotice({ karma, loss, canComeBack }: { karma: MatchKarma; loss: string; canComeBack: boolean }) {
  const { t } = useLocale();
  const { me, leave, off, vote, canStartVote } = karma.state;
  const [asked, setAsked] = useState(false);
  return (
    <div className="mx-auto mt-4 w-full rounded-2xl bg-black/25 px-3 py-3 text-center text-sm font-medium text-white sm:text-base" data-karma-leave={off ? "off" : "on"}>
      {off || !leave ? (
        <p className="flex items-center justify-center gap-2"><ShieldOff className="size-5 shrink-0" aria-hidden />{t("karma.leaveOff")}</p>
      ) : (
        <>
          <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xl font-bold tabular-nums sm:text-2xl">
            <span>{t("karma.title")}</span>
            <span dir="ltr" className="inline-flex items-center gap-2">
              <span className={LOOK[me.band].text}>{me.score}</span>
              <span aria-hidden className="text-white/60">→</span>
              <span className={LOOK[leave.band].text}>{leave.score}</span>
              <KarmaBadge band={leave.band} size={24} />
            </span>
          </p>
          <p className="mt-2">{loss}</p>
          {leave.waitMinutes > 0 && <p className="mt-1 font-bold text-brand-yellow">{t("karma.leaveWait", { time: waitText(leave.waitMinutes * MINUTE, t) })}</p>}
          {canComeBack && <p className="mt-1 text-white/70">{t("karma.leaveLater")}</p>}
        </>
      )}
      {vote?.state === "open" ? (
        <p className="mt-3 font-bold text-white/80" role="status">{t("karma.voteWaiting", { yes: vote.yes, seats: vote.seats })}</p>
      ) : canStartVote && (
        <button type="button" disabled={asked} onClick={() => { setAsked(true); karma.startVote(); }}
          className="mt-3 min-h-11 rounded-full border border-white/35 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50">
          {t("karma.voteAsk")}
        </button>
      )}
    </div>
  );
}

function SecondsLeft({ until }: { until: number }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 500);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [until]);
  return left === null ? null : <span className="tabular-nums text-white/60" aria-hidden>{left}</span>;
}

/** Over the match: someone asks to play it without karma, how the vote stands, and how it ended. */
export function KarmaVoteNotice({ karma, className }: { karma: MatchKarma | null; className?: string }) {
  const { t } = useLocale();
  const vote = karma?.state.vote ?? null;
  const [answered, setAnswered] = useState<number | null>(null);
  const [ended, setEnded] = useState<"passed" | "rejected" | null>(null);
  // Only a vote seen open here is news when it ends.
  const open = useRef(false);
  const state = vote?.state ?? null;
  useEffect(() => {
    if (state === "open") {
      open.current = true;
      const id = window.setTimeout(() => setEnded(null), 0);
      return () => window.clearTimeout(id);
    }
    if (!state || !open.current) return;
    open.current = false;
    const show = window.setTimeout(() => { setEnded(state); }, 0);
    return () => window.clearTimeout(show);
  }, [state]);
  useEffect(() => {
    if (!ended) return;
    const id = window.setTimeout(() => setEnded(null), NOTICE_MS);
    return () => window.clearTimeout(id);
  }, [ended]);

  let body = null;
  if (karma && vote?.state === "open") {
    const asks = vote.mine === null && answered !== vote.id;
    const say = (yes: boolean) => { setAnswered(vote.id); karma.vote(yes); };
    const button = "min-h-10 min-w-20 rounded-full px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
    body = asks ? (
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2" data-karma-vote="ask">
        <span className="min-w-0 text-center sm:text-start">
          <b className="block">{t("karma.voteTitle")}</b>
          <span className="text-xs text-white/70">{t("karma.voteBody")} <SecondsLeft until={karma.voteEndsAt} /></span>
        </span>
        <span className="flex gap-2">
          <button type="button" className={cn(button, "bg-brand-green text-surface-page")} onClick={() => say(true)}>{t("karma.voteYes")}</button>
          <button type="button" className={cn(button, "border border-white/35 text-white hover:bg-white/10")} onClick={() => say(false)}>{t("karma.voteNo")}</button>
        </span>
      </div>
    ) : (
      <span className="flex items-center gap-2" data-karma-vote="waiting">{t("karma.voteWaiting", { yes: vote.yes, seats: vote.seats })}<SecondsLeft until={karma.voteEndsAt} /></span>
    );
  } else if (ended) {
    body = (
      <span className="flex items-center gap-2" data-karma-vote={ended}>
        {ended === "passed" ? <ShieldOff className="size-5 shrink-0 text-brand-green-light" aria-hidden /> : <ShieldCheck className="size-5 shrink-0 text-brand-yellow" aria-hidden />}
        {t(ended === "passed" ? "karma.votePassed" : "karma.voteRejected")}
      </span>
    );
  }
  return (
    <div role="status" className={cn("pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+4.75rem)] z-[96] flex justify-center px-3", className)}>
      {body && <div className="max-w-full rounded-2xl border-2 border-white/20 bg-surface-page-alt/95 px-4 py-2.5 font-poppins text-sm font-semibold text-white shadow-lg">{body}</div>}
    </div>
  );
}
