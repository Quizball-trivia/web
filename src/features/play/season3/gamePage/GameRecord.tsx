"use client";

import { useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, Check, ChevronDown, Flame, Minus, Users, X } from "lucide-react";

import { AvatarDisplay } from "@/components/AvatarDisplay";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { releaseDay } from "@/features/wordgames/daily/wordDaily.logic";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import type { AvatarCustomization } from "@/types/game";
import {
  PlayApiError, fetchGameHistory, gameHistoryQueryKey,
  type GameHistory, type HistoryLetter, type HistoryMode, type HistoryPlayer, type HistoryStatKey, type SoloHistory, type SoloHistoryEntry, type VersusHistory, type VersusHistoryEntry,
} from "../playApi";
import type { GameActionKind } from "./gameActions";

const SHOWN = 3;
/** The strips always keep ten slots, so a short record doesn't stretch one result across the whole width. */
const SLOTS = 10;
const MODE_ORDER: readonly HistoryMode[] = ["solo", "online", "friends"];
const ACTION_MODE: Record<GameActionKind, HistoryMode> = { zone: "online", online: "online", friends: "friends", daily: "solo", play: "solo" };

/** What reaching a game's goal is called (backend `play.history.rules.ts` success). */
const SUCCESS_KEY: Record<string, "perfect" | "checkout" | "solved" | "won" | "correct"> = {
  tenable: "perfect",
  "shared-player": "perfect",
  "mini-football-grid": "perfect",
  "football-darts-501": "checkout",
  "conexiones-futboleras": "solved",
  "football-horserace": "won",
  "mini-guess-the-goal": "correct",
};

export const recordModes = (actions: ReadonlyArray<{ kind: GameActionKind }>): HistoryMode[] => [...new Set(actions.map((action) => ACTION_MODE[action.kind]))];

/**
 * "Your record" on a game's page: the member's plays of this game per way to play (solo, online, with friends), a
 * summary, the last ten results and the latest plays. Every game page has it (a game without a record yet shows it
 * empty); nothing when the server has the Play data switched off.
 */
export function GameRecord({ slug, modes: offered, preview }: { slug: string; modes: readonly HistoryMode[]; preview?: GameHistory }) {
  const { t } = useLocale();
  const localOnly = !preview && (slug === "football-chess" || slug === "football-treble");
  const owner = useAuthStore((state) => state.user?.id ?? null);
  const query = useQuery({
    queryKey: gameHistoryQueryKey(owner ?? "", slug),
    queryFn: ({ signal }) => fetchGameHistory(owner!, slug, signal),
    enabled: owner !== null && !preview && !localOnly,
    // Back from a game (or another tab), the page shows it. Not kept once the page is left, so an opponent who has
    // since deleted their account is never named from an old answer.
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    retry: (count, error) => !(error instanceof PlayApiError && error.status < 500) && count < 2,
  });
  const history = preview ?? query.data;
  // Every way to play the page offers (owner 12-16: the same record on every game, filled as each way gets its
  // backend), and any the member has played.
  const modes = useMemo(
    () => MODE_ORDER.filter((mode) => offered.includes(mode) || history?.modes.includes(mode)),
    [offered, history],
  );
  // A game the server keeps no record of yet looks the same, with nothing played.
  const untracked = localOnly || query.error instanceof PlayApiError && query.error.status === 404 && query.error.code !== "feature_disabled";
  // A pick belongs to the account and game it was made on: another member signing in opens on their own latest.
  const scope = `${owner ?? ""}:${slug}`;
  const [pick, setPick] = useState<{ scope: string; mode: HistoryMode } | null>(null);
  const picked = pick?.scope === scope ? pick.mode : null;
  const setPicked = (mode: HistoryMode) => setPick({ scope, mode });
  const panelId = useId();

  // Signed out or the Play data switched off on the server: no section.
  if (query.error instanceof PlayApiError && query.error.status < 500 && !untracked) return null;
  if (modes.length === 0) return null;
  const mode = picked && modes.includes(picked) ? picked : latestMode(history) ?? modes[0]!;

  return (
    <section aria-labelledby="game-record-title" data-game-record={slug}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pl-1">
        <h2 id="game-record-title" className="font-poppins text-[20px] font-bold tracking-[-0.01em] text-white md:text-[22px]">{t("playSeason3.gamePage.record.title")}</h2>
        {modes.length > 1 && (
          <div role="tablist" aria-label={t("playSeason3.gamePage.record.modes")} className="flex gap-1 rounded-[12px] bg-black/30 p-1 max-sm:w-full">
            {modes.map((value, i) => (
              <button key={value} type="button" role="tab" id={`${panelId}-${value}`} aria-selected={value === mode} aria-controls={panelId}
                tabIndex={value === mode ? 0 : -1} data-record-mode={value}
                onClick={() => setPicked(value)}
                onKeyDown={(event) => {
                  const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
                  if (!step) return;
                  event.preventDefault();
                  const next = modes[(i + step + modes.length) % modes.length]!;
                  setPicked(next);
                  (event.currentTarget.parentElement?.querySelector(`[data-record-mode="${next}"]`) as HTMLElement | null)?.focus();
                }}
                className={cn("min-h-9 rounded-[9px] px-3.5 font-poppins text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 max-sm:flex-1",
                  value === mode ? "bg-brand-blue text-white" : "text-white/60 hover:bg-white/[0.06] hover:text-white")}>
                {t(`playSeason3.gamePage.record.mode.${value}` as MessageKey)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div id={panelId} role={modes.length > 1 ? "tabpanel" : undefined} aria-labelledby={modes.length > 1 ? `${panelId}-${mode}` : undefined}>
        {untracked ? (
          <Notice text={t("playSeason3.gamePage.record.empty")} />
        ) : query.isError ? (
          <Notice text={t("playSeason3.gamePage.record.loadFailed")} />
        ) : !history ? (
          <RecordSkeleton />
        ) : mode === "solo" ? (
          history.solo ? <SoloRecord key={mode} slug={slug} history={history} solo={history.solo} /> : <Notice text={t("playSeason3.gamePage.record.empty")} />
        ) : history[mode] ? (
          <VersusRecord key={mode} versus={history[mode]!} rival={mode === "friends" ? history.friends?.rival ?? null : null} />
        ) : (
          <Notice text={t("playSeason3.gamePage.record.empty")} />
        )}
        {history?.capped.includes(mode) && (
          <p className="mt-2 pl-1 font-poppins text-[12px] text-white/45" data-record-capped>{t("playSeason3.gamePage.record.capped", { count: 500 })}</p>
        )}
      </div>
    </section>
  );
}

/** The mode of the member's latest play, so the page opens where they last played. */
function latestMode(history: GameHistory | undefined): HistoryMode | null {
  if (!history) return null;
  const latest = (["solo", "online", "friends"] as const)
    .map((mode) => ({ mode, at: history[mode]?.recent[0]?.at ?? "" }))
    .filter((entry) => entry.at)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  return latest?.mode ?? null;
}

// ── Solo ─────────────────────────────────────────────────────────────────────────────────────────────────────────

function SoloRecord({ slug, history, solo }: { slug: string; history: GameHistory; solo: SoloHistory }) {
  const { t, locale } = useLocale();
  const success = SUCCESS_KEY[slug];
  const stat = history.stat;
  // A pass/fail goal (checkout, solved, won, correct) gets a result column; a perfect score does not (9/10 is no miss).
  const binary = success !== undefined && success !== "perfect" && solo.successes !== null;
  const tiles: Tile[] = [{ key: "games", label: t("playSeason3.gamePage.record.games"), value: String(solo.plays) }];
  // Darts: points off 501 average out meaningless; checkouts and the fewest darts are the record.
  if (solo.average !== null && success !== "checkout") tiles.push({ key: "average", label: t("playSeason3.gamePage.record.average"), value: fmt(solo.average, locale), out: solo.max });
  if (solo.best !== null) tiles.push({ key: "best", label: t("playSeason3.gamePage.record.best"), value: String(solo.best), out: solo.max, accent: solo.max !== null && solo.best >= solo.max });
  if (solo.successes !== null && success) tiles.push({ key: "success", label: t(`playSeason3.gamePage.record.success.${success}` as MessageKey), value: String(solo.successes) });
  if (stat && solo.bestStat !== null) tiles.push({ key: "stat", label: t(`playSeason3.gamePage.record.stat.${stat.key}` as MessageKey), value: statText(stat.key, solo.bestStat) });
  // Four at most: a game with a goal shows it instead of its best score (usually the maximum).
  const shown = tiles.length > 4 ? tiles.filter((tile) => tile.key !== "best") : tiles;
  const top = Math.max(1, solo.max ?? solo.best ?? 0, ...solo.last.map((value) => value ?? 0));
  return (
    <div className="space-y-4">
      <Summary tiles={shown}>
        <StripHeading label={t(solo.average !== null ? "playSeason3.gamePage.record.lastScores" : "playSeason3.gamePage.record.lastResults")}>
          {solo.trend !== null && <Trend value={solo.trend} locale={locale} />}
        </StripHeading>
        {solo.average !== null ? (
          <ol className="mt-2.5 grid h-20 grid-cols-10 items-end gap-1.5" data-record-strip="scores">
            {solo.last.map((value, i) => (
              <li key={i} className="flex h-full min-w-0 flex-col justify-end gap-1" title={value === null ? undefined : String(value)}>
                <span aria-hidden className="text-center font-poppins text-[10px] font-semibold leading-none tabular-nums text-white/60">{value ?? "–"}</span>
                <span aria-hidden className={cn("block rounded-[5px]", value !== null && solo.max !== null && value >= solo.max ? "bg-brand-yellow" : i >= solo.last.length - 5 ? "bg-brand-blue" : "bg-brand-blue/55")}
                  style={{ height: `max(4px, calc((100% - 14px) * ${(value ?? 0) / top}))` }} />
                <span className="sr-only">{value ?? "–"}</span>
              </li>
            ))}
            <EmptySlots used={solo.last.length} />
          </ol>
        ) : (
          <ol className="mt-2.5 grid grid-cols-10 gap-1.5" data-record-strip="goals">
            {solo.recent.slice(0, SLOTS).reverse().map((entry, i) => (
              <li key={i} className="min-w-0">
                {entry.success === null ? <span aria-hidden className="grid h-8 place-items-center rounded-[7px] bg-white/[0.06] font-poppins text-white/45">–</span> : <Mark ok={entry.success} />}
                <span className="sr-only">{entry.success === null ? "–" : t(entry.success && success ? `playSeason3.gamePage.record.reached.${success}` as MessageKey : "playSeason3.gamePage.record.notReached")}</span>
              </li>
            ))}
          </ol>
        )}
      </Summary>
      <RecentList count={solo.recent.length} first={t("playSeason3.gamePage.record.col.game")} result={binary}>
        {(all) => solo.recent.slice(0, all ? undefined : SHOWN).map((entry, i) => <SoloRow key={`${entry.at}-${i}`} entry={entry} stat={stat?.key ?? null} success={success} binary={binary} />)}
      </RecentList>
    </div>
  );
}

function EmptySlots({ used }: { used: number }) {
  return Array.from({ length: Math.max(0, SLOTS - used) }, (_, i) => (
    <li key={`empty-${i}`} aria-hidden className="flex h-full flex-col justify-end"><span className="block h-1 rounded-full bg-white/[0.06]" /></li>
  ));
}

function SoloRow({ entry, stat, success, binary }: { entry: SoloHistoryEntry; stat: HistoryStatKey | null; success: string | undefined; binary: boolean }) {
  const { t, locale } = useLocale();
  const best = entry.max !== null && entry.value !== null && entry.value >= entry.max;
  // A pass/fail goal (checkout, solved, won) gets a result on every run; a perfect score is only named when reached (9/10 is no miss).
  const details = [
    !binary && entry.success && success ? t(`playSeason3.gamePage.record.reached.${success}` as MessageKey) : null,
    stat && entry.stat !== null && (entry.success !== false || stat !== "darts") ? `${t(`playSeason3.gamePage.record.statShort.${stat}` as MessageKey)} ${statText(stat, entry.stat)}` : null,
  ].filter(Boolean);
  const tone: Tone = binary ? (entry.success === true ? "win" : entry.success === false ? "loss" : "none") : best ? "win" : "none";
  return (
    <Row tone={tone} data-record-row="solo">
      <div className="min-w-0 flex-1">
        <p className="truncate font-fun text-sm font-black uppercase text-white sm:text-base">{entry.day ? puzzleDayLabel(entry.day, locale) : dayLabel(entry.at, locale)}</p>
        {details.length > 0 && <p className="mt-0.5 truncate font-poppins text-[11px] font-semibold uppercase tracking-wide text-white/45">{details.join(" · ")}</p>}
      </div>
      <ScoreCell>
        {entry.value !== null ? (
          <span className={best ? "text-brand-yellow" : undefined}>
            {entry.value}{entry.max !== null && <span className="text-[11px] text-white/45 sm:text-[13px]">/{entry.max}</span>}
          </span>
        ) : "–"}
      </ScoreCell>
      {binary && <ResultCell>{entry.success === true ? <ResultBadge tone="win"><Check className="size-4" strokeWidth={3.5} aria-hidden /><span className="sr-only">{t(`playSeason3.gamePage.record.reached.${success}` as MessageKey)}</span></ResultBadge>
        : entry.success === false ? <ResultBadge tone="loss"><X className="size-4" strokeWidth={3.5} aria-hidden /><span className="sr-only">{t("playSeason3.gamePage.record.notReached")}</span></ResultBadge>
        : <ResultBadge tone="none">–</ResultBadge>}</ResultCell>}
    </Row>
  );
}

// ── Online / with friends ────────────────────────────────────────────────────────────────────────────────────────

type Rival = NonNullable<NonNullable<GameHistory["friends"]>["rival"]>;

function VersusRecord({ versus, rival }: { versus: VersusHistory; rival: Rival | null }) {
  const { t } = useLocale();
  const tiles: Tile[] = [
    { key: "games", label: t("playSeason3.gamePage.record.matches"), value: String(versus.plays) },
    { key: "rate", label: t("playSeason3.gamePage.record.winRate"), value: versus.winRate === null ? "–" : `${versus.winRate}%` },
    { key: "streak", label: t("playSeason3.gamePage.record.bestStreak"), value: String(versus.bestStreak) },
  ];
  return (
    <div className="space-y-4">
      <Summary tiles={tiles}>
        <StripHeading label={t("playSeason3.gamePage.record.lastResults")}>
          <span className="font-poppins text-[12px] font-medium text-white/60">
            {t("playSeason3.gamePage.record.wdl", { wins: count(versus.last, "W"), draws: count(versus.last, "D"), losses: count(versus.last, "L") })}
          </span>
        </StripHeading>
        <ol className="mt-2.5 grid grid-cols-10 gap-1.5" data-record-strip="results">
          {versus.last.map((letter, i) => (
            <li key={i} className="min-w-0"><LetterChip letter={letter} /></li>
          ))}
        </ol>
        {versus.currentStreak >= 2 && (
          <p className="mt-3 inline-flex items-center gap-1.5 font-poppins text-[12px] font-semibold text-brand-yellow">
            <Flame className="size-3.5" />{t("playSeason3.gamePage.record.onStreak", { count: versus.currentStreak })}
          </p>
        )}
      </Summary>
      {rival && <RivalLine rival={rival} />}
      <RecentList count={versus.recent.length} first={t("playSeason3.gamePage.record.col.opponent")} result>
        {(all) => versus.recent.slice(0, all ? undefined : SHOWN).map((entry) => <VersusRow key={entry.id} entry={entry} />)}
      </RecentList>
    </div>
  );
}

function VersusRow({ entry }: { entry: VersusHistoryEntry }) {
  const { t, locale } = useLocale();
  const oneOnOne = entry.seats === 2 && entry.opponents.length === 1;
  const opponent = oneOnOne ? entry.opponents[0]! : null;
  const letter: HistoryLetter | null = entry.outcome === "win" ? "W" : entry.outcome === "draw" ? "D" : entry.outcome === "loss" ? "L" : null;
  const name = opponent ? playerName(opponent, t) : t("playSeason3.gamePage.record.room", { count: entry.seats });
  // Several games keep no points for a decided match (0–0): the result says it then.
  const score = opponent && entry.points !== null && opponent.points !== null && (entry.points !== 0 || opponent.points !== 0)
    ? `${signed(entry.points)}–${signed(opponent.points)}`
    : entry.place !== null && entry.seats > 2 ? t("playSeason3.gamePage.record.place", { place: entry.place, seats: entry.seats }) : null;
  return (
    <Row tone={letter === "W" ? "win" : letter === "L" ? "loss" : letter === "D" ? "draw" : "none"} data-record-row="versus">
      {opponent ? <PlayerFace player={opponent} /> : <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.06] text-white/60"><Users className="size-4" /></span>}
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-fun text-sm font-black uppercase text-white sm:text-base">{name}</span>
        </p>
        <p className="mt-0.5 truncate font-poppins text-[11px] font-semibold uppercase tracking-wide text-white/45">
          {dayLabel(entry.at, locale)}{entry.walkedOut ? ` · ${t("playSeason3.gamePage.record.left")}` : ""}
        </p>
      </div>
      <ScoreCell>{score ?? "–"}</ScoreCell>
      <ResultCell><LetterBadge letter={letter} /></ResultCell>
    </Row>
  );
}

function RivalLine({ rival }: { rival: Rival }) {
  const { t } = useLocale();
  const name = playerName(rival.player, t);
  const score = `${Math.max(rival.wins, rival.losses)}–${Math.min(rival.wins, rival.losses)}`;
  const key = rival.wins > rival.losses ? "rivalLead" : rival.wins < rival.losses ? "rivalTrail" : "rivalLevel";
  return (
    <div className="flex items-center gap-3 rounded-[14px] bg-white/[0.04] px-4 py-3 ring-1 ring-inset ring-white/10" data-record-rival>
      <PlayerFace player={rival.player} />
      <p className="min-w-0 flex-1 font-poppins text-[14px] text-white/80">
        {t(`playSeason3.gamePage.record.${key}` as MessageKey, { name, score: key === "rivalLevel" ? `${rival.wins}–${rival.losses}` : score })}
        {rival.draws > 0 && <span className="text-white/50"> · {t("playSeason3.gamePage.record.draws", { count: rival.draws })}</span>}
      </p>
    </div>
  );
}

// ── Shared pieces ────────────────────────────────────────────────────────────────────────────────────────────────

interface Tile { key: string; label: string; value: string; out?: number | null; accent?: boolean }

function Summary({ tiles, children }: { tiles: Tile[]; children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] bg-[linear-gradient(115deg,rgba(22,69,255,0.16),rgba(255,255,255,0.03)_70%)] p-4 ring-1 ring-inset ring-white/10 md:p-5" data-record-summary>
      <dl className={cn("grid gap-y-3", tiles.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3")}>
        {tiles.map((tile, i) => (
          <div key={tile.key} className={cn("min-w-0", i > 0 && "border-s border-white/10 ps-3 sm:ps-5", tiles.length === 4 && i === 2 && "max-sm:border-s-0 max-sm:ps-0")} data-record-tile={tile.key}>
            <dt className="truncate font-poppins text-[12px] font-medium text-white/60">{tile.label}</dt>
            <dd className={cn("font-poppins text-[26px] font-bold leading-tight tracking-[-0.03em] md:text-[30px]", tile.accent ? "text-brand-yellow" : "text-white")}>
              <bdi dir="ltr" className="tabular-nums">{tile.value}{tile.out != null && <span className="ml-0.5 text-[15px] font-semibold text-white/45 md:text-[17px]">/{tile.out}</span>}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 border-t border-white/10 pt-3.5">{children}</div>
    </div>
  );
}

function StripHeading({ label, children }: { label: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <p className="font-poppins text-[12px] font-semibold text-white/80">{label}</p>
      {children}
    </div>
  );
}

function Trend({ value, locale }: { value: number; locale: string }) {
  const { t } = useLocale();
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn("inline-flex items-center gap-1 font-poppins text-[12px] font-semibold", value > 0 ? "text-brand-green-light" : value < 0 ? "text-brand-red-soft" : "text-white/60")} data-record-trend>
      <Icon className="size-3.5" strokeWidth={2.5} />
      {value === 0 ? t("playSeason3.gamePage.record.steady") : t("playSeason3.gamePage.record.trend", { value: `${value > 0 ? "+" : "−"}${fmt(Math.abs(value), locale)}` })}
    </span>
  );
}

function LetterChip({ letter, fixed }: { letter: HistoryLetter | null; fixed?: boolean }) {
  const { t } = useLocale();
  const label = letter ? t(`playSeason3.gamePage.record.letter.${letter}` as MessageKey) : "–";
  return (
    <span title={label} className={cn("grid h-8 place-items-center rounded-[7px] font-poppins text-[12px] font-bold",
      fixed && "w-8 shrink-0",
      letter === "W" ? "bg-brand-green-light/15 text-brand-green-light" : letter === "L" ? "bg-brand-red-soft/15 text-brand-red-soft" : "bg-white/[0.08] text-white/70")}>
      <span aria-hidden>{letter ? t(`playSeason3.gamePage.record.short.${letter}` as MessageKey) : "–"}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Mark({ ok, small }: { ok: boolean; small?: boolean }) {
  const Icon = ok ? Check : X;
  return (
    <span className={cn("grid place-items-center rounded-[7px]", small ? "size-8 shrink-0" : "h-8", ok ? "bg-brand-green-light/15 text-brand-green-light" : "bg-white/[0.06] text-white/45")}>
      <Icon className="size-4" strokeWidth={3} aria-hidden />
    </span>
  );
}

const signed = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

function PlayerFace({ player }: { player: HistoryPlayer }) {
  const customization = player.avatarCustomization && typeof player.avatarCustomization === "object" ? (player.avatarCustomization as AvatarCustomization) : null;
  return customization
    ? <AvatarDisplay customization={customization} size="sm" className="shrink-0" />
    : <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.08] font-poppins text-[14px] font-bold text-white/70 sm:size-12">{(player.name ?? "?").slice(0, 1).toUpperCase()}</span>;
}

type Tone = "win" | "loss" | "draw" | "none";
const TONE_BG: Record<Tone, string> = { win: "bg-brand-green", loss: "bg-brand-red", draw: "bg-white/30", none: "bg-white/10" };

/** One row of the recent list: the leaderboard's row, with the profile's result strip on its left edge. */
function Row({ tone, children, ...rest }: { tone: Tone; children: React.ReactNode } & Record<`data-${string}`, string>) {
  return (
    <li className="relative flex min-h-[64px] items-center gap-3 py-2.5 pl-4 pr-3 transition-colors hover:bg-white/[0.03] sm:gap-4 sm:pl-5 sm:pr-4" {...rest}>
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", TONE_BG[tone])} />
      {children}
    </li>
  );
}

const SCORE_W = "w-[72px] sm:w-24";
const RESULT_W = "w-10 sm:w-12";

function ScoreCell({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  return (
    <span className={cn(SCORE_W, "shrink-0 text-center font-poppins text-[15px] font-black tabular-nums text-white sm:text-lg")}>
      <span className="sr-only">{t("playSeason3.gamePage.record.col.score")}: </span>{children}
    </span>
  );
}

function ResultCell({ children }: { children: React.ReactNode }) {
  return <span className={cn(RESULT_W, "flex shrink-0 justify-center")}>{children}</span>;
}

function ResultBadge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={cn("grid size-8 place-items-center rounded-[7px] font-poppins text-[13px] font-black text-white", TONE_BG[tone])}>{children}</span>;
}

function LetterBadge({ letter }: { letter: HistoryLetter | null }) {
  const { t } = useLocale();
  const label = letter ? t(`playSeason3.gamePage.record.letter.${letter}` as MessageKey) : "–";
  return (
    <ResultBadge tone={letter === "W" ? "win" : letter === "L" ? "loss" : letter === "D" ? "draw" : "none"}>
      <span aria-hidden title={label}>{letter ? t(`playSeason3.gamePage.record.short.${letter}` as MessageKey) : "–"}</span>
      <span className="sr-only">{label}</span>
    </ResultBadge>
  );
}

/**
 * The latest plays as a leaderboard-style table: column labels, the green frame, then the rows (3, View all up to 20).
 * The labels are for the eye (each cell names itself to a screen reader); the result badges need none.
 */
function RecentList({ count, first, result, children }: { count: number; first: string; result: boolean; children: (all: boolean) => React.ReactNode }) {
  const { t } = useLocale();
  const [all, setAll] = useState(false);
  return (
    <div data-record-recent>
      <h3 className="mb-3 pl-1 font-poppins text-[15px] font-semibold uppercase text-white md:text-base">{t("playSeason3.gamePage.record.recent")}</h3>
      <div aria-hidden className="flex items-center gap-3 pb-2 pl-4 pr-3 font-fun text-[10px] font-black uppercase tracking-[0.18em] text-white/45 sm:gap-4 sm:pl-5 sm:pr-4 sm:text-xs">
        <span className="min-w-0 flex-1 truncate">{first}</span>
        <span className={cn(SCORE_W, "shrink-0 whitespace-nowrap text-center")}>{t("playSeason3.gamePage.record.col.score")}</span>
        {result && <span aria-hidden className={cn(RESULT_W, "shrink-0")} />}
      </div>
      <ol className="divide-y divide-brand-green/25 overflow-hidden rounded-[10px] border-2 border-brand-green">{children(all)}</ol>
      {count > SHOWN && (
        <div className="mt-2 text-center">
          <button type="button" onClick={() => setAll((value) => !value)} aria-expanded={all} data-record-more
            className="inline-flex h-10 items-center gap-1 rounded-full px-3 font-poppins text-[12px] font-bold uppercase tracking-wide text-white/55 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
            {all ? t("playSeason3.gamePage.record.less") : t("playSeason3.gamePage.record.more", { count })}
            <ChevronDown className={cn("size-4 transition-transform", all && "rotate-180")} />
          </button>
        </div>
      )}
    </div>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <div className="rounded-[14px] px-4 py-6 text-center ring-1 ring-inset ring-white/10" data-record-empty>
      <p className="font-poppins text-[14px] text-white/60">{text}</p>
    </div>
  );
}

function RecordSkeleton() {
  return (
    <div aria-hidden className="space-y-4">
      <div className="h-[178px] animate-pulse rounded-[16px] bg-white/[0.04]" />
      <div className="h-[180px] animate-pulse rounded-[14px] bg-white/[0.03]" />
    </div>
  );
}

// ── Formatting ───────────────────────────────────────────────────────────────────────────────────────────────────

const fmt = (n: number, locale: string) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n);
const count = (letters: ReadonlyArray<HistoryLetter | null>, letter: HistoryLetter) => letters.filter((value) => value === letter).length;

export function statText(key: HistoryStatKey, value: number): string {
  if (key !== "secs") return String(value);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

const playerName = (player: HistoryPlayer, t: ReturnType<typeof useLocale>["t"]) =>
  player.name ?? t(player.deleted ? "playSeason3.gamePage.record.deleted" : "playSeason3.gamePage.record.player");

/** "Today", "Yesterday", else the date in the reader's language (the year only when it is not this year's). */
export function dayLabel(iso: string, locale: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000);
  if (days === 0 || days === 1) {
    const text = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-days, "day");
    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  }
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", ...(at.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) }).format(at);
}

/**
 * A daily's run by its puzzle day, against today's puzzle: the clock time would call a late run on yesterday's puzzle
 * "Today" in a time zone ahead of the release day (two "Today" rows).
 */
export function puzzleDayLabel(day: string, locale: string, today: string = releaseDay()): string {
  const [y, m, d] = day.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const days = Math.round((Date.UTC(ty!, tm! - 1, td!) - Date.UTC(y!, m! - 1, d!)) / 86_400_000);
  if (days === 0 || days === 1) {
    const text = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-days, "day");
    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  }
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC", ...(y !== ty ? { year: "numeric" } : {}) }).format(new Date(Date.UTC(y!, m! - 1, d!)));
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
