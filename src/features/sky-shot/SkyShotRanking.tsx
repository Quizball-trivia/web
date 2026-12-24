"use client";

import { useRouter } from "next/navigation";
import { Target } from "lucide-react";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { useLocale } from "@/contexts/LocaleContext";
import { profileHandle } from "@/lib/hooks/useProfileNavigation";
import type { WordBoard, WordBoardRow } from "@/features/wordgames/daily/wordDaily.api";
import { poppins } from "@/features/wordgames/ui";
import { heightGapText, heightText } from "./skyShot.logic";
import { cn } from "@/lib/utils";

interface Props {
  board: WordBoard | null;
  title: string;
  empty: string;
  players: (n: number) => string;
  /** Guests cannot open a profile: their rows are not links. */
  member: boolean;
  /** Reading the board failed: a button to try again instead of the placeholder rows. */
  failed?: { label: string; onRetry: () => void };
}

/**
 * The day's top ten as on the Rankings page: one framed list, a line between rows; your own row is lit, and added under
 * the ten when you are lower down. No board yet (loading, or the request failed) shows placeholder rows, never "nobody
 * has finished".
 */
export function SkyShotRanking({ board, title, empty, players, member, failed }: Props) {
  const router = useRouter();
  const { t, locale } = useLocale();
  const me = board?.me ?? null;
  const top = board?.top.slice(0, 10) ?? [];
  const meBelow = me && !top.some((row) => row.userId === me.userId) ? me : null;
  const ahead = me && board?.top.find((row) => row.rank === me.rank - 1);

  const gap = me && ahead ? heightGapText(me.score, ahead.score, locale) : null;

  const row = (r: WordBoardRow) => {
    const mine = r.userId === me?.userId;
    const look = cn("flex w-full items-center gap-4 px-4 py-3 text-left transition-colors", mine ? "bg-brand-blue" : member && "hover:bg-white/[0.08]");
    const cells = (
      <>
        <span className="w-11 shrink-0 text-center text-xl font-black tabular-nums text-white" style={poppins}>#{r.rank}</span>
        <span className="shrink-0">
          <TierFrameAvatar leaderboard tier={r.tier ?? ""} avatarCustomization={r.avatarCustomization} avatarFallback={r.avatarUrl || r.userId} countryCode={r.country} size="md" />
        </span>
        <span className="min-w-0 flex-1 truncate text-base font-black uppercase text-white" style={poppins}>{r.username}</span>
        <span className="shrink-0 text-lg font-bold tabular-nums text-white" style={poppins}>{heightText(r.score, locale)}</span>
      </>
    );
    return (
      <li key={r.userId}>
        {member ? (
          <button type="button" onClick={() => router.push(`/profile/${profileHandle(r.userId, r.username)}`)} className={look}>{cells}</button>
        ) : (
          <div className={look}>{cells}</div>
        )}
      </li>
    );
  };

  return (
    <section data-sky-shot-board aria-label={title}>
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 className="text-lg font-black text-white" style={poppins}>{title}</h2>
        {board && board.players > 0 && <span className="shrink-0 text-xs font-semibold text-white/55">{players(board.players)}</span>}
      </div>
      {ahead && gap && (
        <p className="mt-1.5 flex items-center gap-1.5 px-1 text-xs font-bold text-brand-yellow">
          <Target className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{t("leaderboard.contextNext", { gap, unit: "", name: ahead.username, rank: ahead.rank })}</span>
        </p>
      )}
      {!board && failed ? (
        <div className="mt-3 rounded-2xl bg-white/[0.05] px-4 py-6 text-center">
          <button type="button" onClick={failed.onRetry} className="inline-flex h-10 items-center rounded-full border border-white/20 px-5 text-sm font-bold text-white hover:bg-white/[0.08]">{failed.label}</button>
        </div>
      ) : !board ? (
        <ol aria-busy className="mt-3 divide-y divide-white/10 overflow-hidden rounded-[20px] border-2 border-white/20 bg-black/15">
          {[0, 1, 2, 3, 4].map((i) => <li key={i} className="flex items-center gap-4 px-4 py-3"><span className="h-12 w-full animate-pulse rounded-xl bg-white/[0.06]" /></li>)}
        </ol>
      ) : top.length || me ? (
        <ol className="mt-3 divide-y divide-white/10 overflow-hidden rounded-[20px] border-2 border-white/20 bg-black/15">
          {top.map(row)}
          {meBelow && top.length > 0 && <li aria-hidden className="py-1.5 text-center text-xs text-white/35">···</li>}
          {meBelow && row(meBelow)}
        </ol>
      ) : (
        <p className="mt-3 rounded-2xl bg-white/[0.05] px-4 py-8 text-center text-sm text-white/70">{empty}</p>
      )}
    </section>
  );
}
