"use client";

import { GameStartArt } from "@/features/play-redesign/v2/GameStartArt";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { GUEST_LOBBIES_ENABLED, ROOM_GAMES_ENABLED } from "@/lib/config";
import { choicePlayable } from "@/lib/lobby/lobbyModes";
import { cn } from "@/lib/utils";
import { STORAGE_KEYS, storage } from "@/utils/storage";
import { useAuthStore } from "@/stores/auth.store";
import { wordDailyCopy } from "../copy";
import { Brand, Frame, GreenButton, poppins } from "../ui";
import { dayLink } from "./dayAddress";
import { puzzleNumber } from "./wordDaily.logic";
import { DailySignIn, YELLOW_PILL } from "./WordDailySignIn";
import { PlayRankedLink } from "@/features/online-kit/PlayRankedLink";
import type { WordDailyGame } from "./wordDaily.games";
export { DailySignIn } from "./WordDailySignIn";
export { WordDailyLeaderboard } from "./WordDailyLeaderboard";
export type { WordDailyGame } from "./wordDaily.games";
import { LinkGoneNote, TodayMissingNote } from "./TodayMissingNote";
import type { WordDailyNotice } from "./useWordDaily";
import { useStartWhenSeen } from "./useAutoStart";
import { ReportFlag, numbered, type ReportGame } from "@/features/report";

export function Centered({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center">{children}</div>;
}

export function ExitLink({ label, onExit }: { label: string; onExit: () => void }) {
  return <button type="button" onClick={onExit} className="mt-4 min-h-9 text-sm font-bold text-white/70 underline-offset-4 hover:text-white hover:underline">{label}</button>;
}

/**
 * The daily's way into a friend room of the same game: a plain link, so it works on the public game pages too (they
 * have no socket); the room page creates the room, guests included.
 */
export function PlayRoomWithFriends({ game, locale, className }: { game: WordDailyGame; locale: string; className?: string }) {
  const authStatus = useAuthStore((state) => state.status);
  const c = wordDailyCopy(locale);
  // Without guest rooms a signed-out player would only be bounced off the room page.
  if (!game.roomGame || !ROOM_GAMES_ENABLED.includes(game.roomGame) || (!GUEST_LOBBIES_ENABLED && authStatus !== "authenticated")) return null;
  return (
    // App routes read the stored language, not the SEO page's URL: keep the room in the language the player is reading.
    <Link href={`/friend/room/new?room=${game.roomGame}`} prefetch={false} onClick={() => storage.set(STORAGE_KEYS.LOCALE, locale)} data-word-friends={game.roomGame}
      className={cn("flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-raised text-sm font-black text-white hover:bg-line", className)} style={poppins}>
      <Users className="size-4" aria-hidden />{friendsLabel(c.friends, choicePlayable({ gameMode: "room_game", roomGame: game.roomGame }))}
    </Link>
  );
}

/** "Play with friends (2–6)" with the game's own seats: "(1v1)" for a two-seat game. */
const friendsLabel = (label: string, seats: number) => label.replace("2–6", seats === 2 ? "1v1" : `2–${seats}`);

export function DailyIntro({ game, locale, number, status, busy, notice, guestOnPastBoard, guestLockedOut, onStart, onArchive, onExit, friends, picker, secondary, banner }: {
  /** `number` null and no `onArchive`: a game without days (a practice board). */
  game: WordDailyGame; locale: string; number: number | null; status: "new" | "started" | "done"; busy: boolean; notice: WordDailyNotice | null;
  guestOnPastBoard: boolean; guestLockedOut: boolean; onStart: () => void; onArchive?: () => void; onExit?: () => void;
  /** Replaces the friend-room link (the playground draws a stand-in). */
  friends?: ReactNode;
  /** A choice between two versions of the game, under its name. */
  picker?: ReactNode;
  /** A second way to play under the main button (e.g. an untimed, unranked practice). */
  secondary?: ReactNode;
  /** A game's own note above the rules (e.g. no board today). */
  banner?: ReactNode;
}) {
  const c = wordDailyCopy(locale);
  return (
    <div className="flex flex-1 flex-col">
      {onExit && (
        <header className="mb-4 flex h-10 items-center">
          <button type="button" onClick={onExit} aria-label={c.exit} className="flex size-10 items-center justify-center rounded-full bg-line/50 hover:bg-line/80"><ArrowLeft className="size-5" /></button>
        </header>
      )}
      <GameStartArt slug={game.art} />
      <Brand words={game.brand} className="mt-5 text-3xl leading-none" />
      {picker && <div className="mt-4">{picker}</div>}
      <p className="mt-2 text-sm font-bold text-white/70" style={poppins}>{number !== null && `#${number} · `}{game.tag}</p>
      {banner && <div className="mt-4">{banner}</div>}
      <ul className="mt-4 space-y-2 text-sm leading-snug text-white">
        {(typeof game.lines === "function" ? game.lines(number ?? 0) : game.lines).map((line) => <li key={line} className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-green-light" />{line}</li>)}
      </ul>
      {guestOnPastBoard && (
        <div className="mt-4 rounded-2xl border border-raised bg-raised px-4 py-3">
          <p className="text-sm text-white">{guestLockedOut ? c.guestToday : c.guestPast}</p>
          <DailySignIn game={game} placement="intro" className={cn(YELLOW_PILL, "mt-2 h-9 px-4")}>{c.playToday}</DailySignIn>
        </div>
      )}
      {notice && <p role="alert" className="mt-4 rounded-2xl bg-brand-red-soft/15 px-4 py-3 text-sm font-semibold text-brand-red-light">{c.notices[notice]}</p>}
      <div className="flex-1" />
      <GreenButton className="mt-6" disabled={busy} onClick={onStart}>{status === "done" ? c.seeResult : status === "started" ? c.resume : c.play}</GreenButton>
      {secondary && <div className="mt-3">{secondary}</div>}
      {/* Season 3: the game's ranked 1v1 queue (draws nothing unless the flag and the backend's release state say so). */}
      {!friends && game.roomGame && <PlayRankedLink roomGame={game.roomGame} locale={locale} className="mt-3" />}
      {friends ?? <PlayRoomWithFriends game={game} locale={locale} className="mt-3" />}
      {onArchive && <button type="button" onClick={onArchive} className="mx-auto mt-3 min-h-9 text-sm font-bold text-white/70 underline-offset-4 hover:text-white hover:underline">{c.archive}</button>}
    </div>
  );
}

export function DailyArchive({ game, locale, days, today, current, onBack, onOpen }: { game: WordDailyGame; locale: string; days: string[]; today: string; current: string; onBack: () => void; onOpen: (day: string) => void }) {
  const c = wordDailyCopy(locale);
  return (
    <div className="flex flex-1 flex-col">
      <header className="mb-5 flex h-10 items-center gap-3">
        <button type="button" onClick={onBack} aria-label={c.back} className="flex size-10 items-center justify-center rounded-full bg-line/50 hover:bg-line/80"><ArrowLeft className="size-5" /></button>
        <h1 className="text-lg font-black" style={poppins}>{c.archiveTitle}</h1>
      </header>
      <ul className="space-y-2">
        {days.map((d) => (
          <li key={d}>
            <button type="button" onClick={() => onOpen(d)} className={cn("flex h-12 w-full items-center justify-between rounded-2xl px-4 text-sm font-bold", d === current ? "bg-white text-black" : "bg-line/50 hover:bg-line/50")}>
              <span style={poppins}>#{puzzleNumber(game.calendar, d)}</span>
              <span className="text-xs text-white/70">{d === today ? c.today : d}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The end of a run: the game's own result card, then share, friends, archive and the day's ranking. */
/** The dailies answered in the player's own words, where a right answer can be refused. */
const TYPED_DAILIES: ReadonlySet<ReportGame> = new Set<ReportGame>(["darts501", "tenable", "shared-player", "name-chain"]);

export function DailyEnd({ game, locale, day, country, shareText, guestOnPastBoard, ranked, rank, lost = false, report, parts = 0, children, leaderboard, onArchive, onExit, friends }: {
  game: WordDailyGame; locale: string; day: string; shareText: string; guestOnPastBoard: boolean; ranked: boolean; rank?: number;
  /** Whose day was played, where countries have days of their own: the link names it too. */
  country?: string;
  /** The run was lost: its place on the board is left to the table, not cheered. */
  lost?: boolean;
  /** The game's name in reports, and how many parts its day has when each is asked by itself. */
  report: ReportGame; parts?: number;
  children: ReactNode; leaderboard: ReactNode; onArchive: () => void; onExit?: () => void; friends?: ReactNode;
}) {
  const c = wordDailyCopy(locale);
  const [copied, setCopied] = useState(false);
  // The link names the day that was played: whoever opens it gets that puzzle, not whichever day is newest for them.
  const url = typeof window === "undefined" ? "" : `${window.location.origin}${window.location.pathname}?${dayLink(day, country)}`;
  const text = `${shareText}\n${url}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2_000); } catch { /* the clipboard is not available: nothing to say */ }
  };
  const share = async () => {
    try {
      if (typeof navigator.share === "function") await navigator.share({ text });
      else await copy();
    } catch { /* the player closed the share sheet */ }
  };
  return (
    <div className="flex flex-1 flex-col">
      {onExit && (
        <header className="mb-2 flex h-10 items-center">
          <button type="button" onClick={onExit} aria-label={c.exit} className="flex size-10 items-center justify-center rounded-full bg-line/50 hover:bg-line/80"><ArrowLeft className="size-5" /></button>
        </header>
      )}
      {children}
      {ranked && !lost && rank !== undefined && <p className="mx-auto mt-3 w-fit rounded-full bg-brand-yellow px-4 py-1 text-sm font-black text-black" style={poppins}>{c.rank(rank)}</p>}
      {!ranked && <p className="mt-3 text-center text-xs text-white/70">{guestOnPastBoard ? c.guestPast : c.practice}</p>}
      {guestOnPastBoard && <div className="mt-3 text-center"><DailySignIn game={game} placement="end">{c.playToday}</DailySignIn></div>}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => void share()} className="h-12 rounded-full bg-brand-yellow text-sm font-black text-play-ink hover:bg-brand-yellow-deep" style={poppins}>{c.share}</button>
        <button type="button" onClick={() => void copy()} className="h-12 rounded-full bg-line/50 text-sm font-bold text-white hover:bg-line/80" style={poppins} aria-live="polite">{copied ? c.copied : c.copy}</button>
      </div>
      {/* The board opens by itself, so the ranked queue is offered here, where the first screen used to offer it. */}
      {!friends && game.roomGame && <PlayRankedLink roomGame={game.roomGame} locale={locale} className="mt-3" />}
      {friends ?? <PlayRoomWithFriends game={game} locale={locale} className="mt-3" />}
      <button type="button" onClick={onArchive} className="mx-auto mt-3 min-h-9 text-sm font-bold text-white/70 underline-offset-4 hover:text-white hover:underline">{c.archive}</button>
      <ReportFlag target={{ game: report, place: "daily", context: day }} locale={locale} items={numbered(parts)} typed={TYPED_DAILIES.has(report)} className="mx-auto" />
      {leaderboard}
    </div>
  );
}

/** The states every word-game daily shares around its play and end screens. */
export function WordDailyScreen({ game, locale, daily, status, onStart, onExit, play, end, wide = false, picker, secondary, archive, banner: ownBanner, stage }: {
  game: WordDailyGame; locale: string;
  daily: {
    versions: Record<string, number> | null | undefined; authReady: boolean; day: string | null; days: string[]; today: string; view: "intro" | "play" | "end" | "archive";
    setView: (view: "intro" | "play" | "end" | "archive") => void; pending: string | null; notice: WordDailyNotice | null; guestLockedOut: boolean; guestOnPastBoard: boolean;
    openDay: (day: string) => void; reload: () => void;
    autoStart: { due: boolean; ready: boolean; chosen: boolean; listDay: string | null; spend: () => void };
    /** A guest at a link to the day that is still open (useWordDaily). */
    linkLocked?: boolean;
    /** The day a friend's link names is not there: the player's own waits for a tap (useWordDaily). */
    linkGone?: boolean;
    /** Today has no stored board: every screen but the play one says so (a game with its own `banner` says it itself). */
    todayMissing?: boolean;
  };
  status: "new" | "started" | "done";
  onStart: () => void; onExit?: () => void;
  /** The play screen, or null when there is no run to play. */
  play: ReactNode | null;
  /** The end screen, or null until the run is finished. */
  end: ReactNode | null;
  /** The play screen spreads out on desktop (a side panel beside the board). */
  wide?: boolean;
  /** A choice between two versions of the game on the intro (DailyIntro's `picker`). */
  picker?: ReactNode;
  /** A second way to play on the intro (DailyIntro's `secondary`). */
  secondary?: ReactNode;
  /** The game's own all-days screen in place of the shared archive list (shown even when no day is open). */
  archive?: ReactNode;
  /** A note on the intro (DailyIntro's `banner`). */
  banner?: ReactNode;
  /** Puts the play screen on the show set (SoloStage). */
  stage?: (screen: ReactNode) => ReactNode;
}) {
  const c = wordDailyCopy(locale);
  const { day } = daily;
  const missingNote = daily.linkGone ? <LinkGoneNote locale={locale} /> : !ownBanner && daily.todayMissing ? <TodayMissingNote locale={locale} day={day} /> : null;
  const banner = daily.linkGone ? missingNote : ownBanner ?? missingNote;
  const loaded = daily.versions != null && daily.authReady;
  // A note (today's board is missing, so an older one is up) is read first, unless the player picked that day.
  const startsItself = loaded && !daily.linkLocked && daily.autoStart.due && (!banner || daily.autoStart.chosen);
  useStartWhenSeen(startsItself && daily.autoStart.ready, daily.autoStart.listDay, () => { daily.autoStart.spend(); onStart(); });
  const opening = startsItself || (daily.view === "intro" && daily.pending !== null && !daily.notice);
  let body: ReactNode;
  if (daily.versions === null) {
    body = (
      <Centered>
        <p className="text-center text-sm text-white/70">{c.loadError}</p>
        <button type="button" onClick={daily.reload} className="mt-4 h-12 rounded-xl bg-brand-yellow px-6 text-sm font-black text-black" style={poppins}>{c.retry}</button>
        {onExit && <ExitLink label={c.exit} onExit={onExit} />}
      </Centered>
    );
  } else if (daily.versions === undefined || !daily.authReady) {
    body = <Centered><p className="animate-pulse text-sm text-white/70">{c.loading}</p>{onExit && <ExitLink label={c.exit} onExit={onExit} />}</Centered>;
  } else if (archive && daily.view === "archive") {
    body = archive;
  } else if (!day || (daily.linkLocked && daily.view !== "play" && daily.view !== "archive")) {
    body = (
      <Centered>
        <Brand words={game.brand} className="text-3xl" />
        {banner ? <div className="mt-4 w-full max-w-sm">{banner}</div> : <p className="mt-3 text-center text-sm text-white/70">{daily.guestLockedOut ? c.guestToday : c.soon}</p>}
        {daily.guestLockedOut && <div className="mt-4"><DailySignIn game={game} placement="intro">{c.playToday}</DailySignIn></div>}
        {(archive || day) && <button type="button" onClick={() => daily.setView("archive")} className="mx-auto mt-3 min-h-9 text-sm font-bold text-white/70 underline-offset-4 hover:text-white hover:underline">{c.archive}</button>}
        {onExit && <ExitLink label={c.exit} onExit={onExit} />}
      </Centered>
    );
  } else if (daily.view === "archive") {
    body = <DailyArchive game={game} locale={locale} days={daily.days} today={daily.today} current={day} onBack={() => daily.setView(status === "done" ? "end" : "intro")} onOpen={daily.openDay} />;
  } else if (daily.view === "end" && end) {
    body = missingNote ? <div className="flex flex-1 flex-col">{missingNote}<div className="mt-3 flex flex-1 flex-col">{end}</div></div> : end;
  } else if (daily.view === "play" && play) {
    body = play;
  } else if (opening) {
    body = <Centered><p className="animate-pulse text-sm text-white/70">{c.loading}</p>{onExit && <ExitLink label={c.exit} onExit={onExit} />}</Centered>;
  } else {
    // Only when the board could not start by itself, or after leaving it.
    body = (
      <DailyIntro game={game} locale={locale} number={puzzleNumber(game.calendar, day)} status={status} busy={daily.pending !== null} notice={daily.notice}
        guestOnPastBoard={daily.guestOnPastBoard} guestLockedOut={daily.guestLockedOut} onStart={onStart} onArchive={() => daily.setView("archive")} onExit={onExit} picker={picker} secondary={secondary} banner={banner} />
    );
  }
  const playing = body === play && play !== null;
  const screen = <Frame lang={locale} wide={wide && playing}>{body}</Frame>;
  return playing && stage ? stage(screen) : screen;
}
