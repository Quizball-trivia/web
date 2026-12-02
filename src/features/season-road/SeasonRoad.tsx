"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { SignInLink } from "@/features/marketing/public/PublicLinks";
import { useFlairCopy } from "@/features/flair/copy";
import { RarityDot } from "@/features/store/rarity";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { ChevronIcon, InfoIcon, KickOffIcon, LockIcon, NightBackdrop, StarIcon, TickIcon } from "./art/RoadArt";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { fill, gamesText, useRoadCopy, type RoadCopy } from "./copy";
import { NextItemLine } from "./NextItemLine";
import {
  LEVELS_PER_CHAPTER,
  MAX_GAMES_SHOWN,
  ROAD_CHAPTERS,
  ROAD_LAST_LEVEL,
  chapterLevels,
  gamesFor,
  progressToward,
  rewardsAt,
  tierState,
  xpForLevel,
  type RoadProgress,
  type RoadReward,
  type TierState,
} from "./road";
import { RoadRewardArt, rewardName } from "./RoadRewardArt";
import { useTileRow } from "./useTileRow";
import { useRoad } from "./useRoad";

const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 700, letterSpacing: "0", lineHeight: 1 } as const;

/** Where a level's main reward sits in the hero, by slot (the art's own proportions). */
function heroArtClass(reward: RoadReward): string {
  if (reward.kind === "coins") return "";
  if (reward.kind === "helpline") return "h-[46%]";
  // The L50 pair: its celebration plays inside the Iconic frame, so it sits like the frame.
  if (reward.item.id === "road-finisher-celebration" || reward.item.id === "road-finisher-look") return "h-[98%]";
  switch (reward.item.slot) {
    case "ball":
      return "size-[200px] sm:size-[250px]";
    case "tifo":
      return "w-[90%] max-w-[520px]";
    case "celebration":
      // Room above for the jumps (the figure lifts up to a third of its height).
      return "h-[74%] self-end mb-3";
    case "frame":
      return "h-[94%]";
    case "card_animation":
      return "h-[94%]";
    case "stadium":
      return "h-[86%] w-auto max-w-[92%]";
    case "badge":
      return "h-[62%]";
    case "title":
      return "";
  }
}

/** Tile art fits one square box (52 px on phones, 68 px wide): wide art by width, cards and figures by height. */
function thumbClass(reward: RoadReward): string {
  if (reward.kind !== "item") return "size-[80%]";
  switch (reward.item.slot) {
    case "tifo":
      return "w-full overflow-hidden rounded-md";
    case "stadium":
      return "w-full";
    case "celebration":
    case "frame":
    case "card_animation":
      return "h-full";
    case "title":
      return "w-full";
    default:
      return "size-[92%]";
  }
}

const isEquippable = (reward: RoadReward) => reward.kind === "item" && reward.item.slot !== "badge";

/* ── tiles ─────────────────────────────────────────────────────────────── */

function Tile({ level, state, current, selected, onSelect, label }: {
  level: number;
  state: TierState;
  current: boolean;
  selected: boolean;
  onSelect: () => void;
  label: string;
}) {
  const rewards = rewardsAt(level);
  const main = rewards[0];
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      // One tab stop for the row: the selected tile (arrow keys move it and the focus together).
      tabIndex={selected ? 0 : -1}
      aria-label={label}
      data-road-tile={level}
      data-road-state={state}
      className={cn(
        "group relative flex h-[112px] w-[88px] shrink-0 snap-center flex-col overflow-hidden rounded-[12px] bg-transparent text-left ring-1 ring-white/10 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-[132px] sm:w-[148px]",
        state === "next" && "ring-brand-yellow/70",
        selected && "ring-2 ring-white",
      )}
    >
      <span className={cn("relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 pt-3", state === "locked" && "opacity-60")}>
        {main ? (
          main.kind === "coins" ? (
            <CoinIcon size={34} />
          ) : (
            <span className="flex size-[52px] items-center justify-center sm:size-[68px]">
              <RoadRewardArt reward={main} className={thumbClass(main)} />
            </span>
          )
        ) : (
          <KickOffIcon className="size-[34px] text-white/45" />
        )}
      </span>
      <span className="flex items-center justify-between gap-1 px-2.5 pb-2 pt-1">
        <span className={cn("inline-flex items-center gap-1.5 font-poppins text-[12px] font-semibold tabular-nums", state === "next" ? "text-brand-yellow" : "text-white/60")}>
          {current && <span className="size-1.5 rounded-full bg-brand-yellow" aria-hidden />}
          {level}
          {main?.kind === "coins" && <span className="font-medium text-white/40">· {main.amount}</span>}
        </span>
        {state === "owned" ? (
          <TickIcon className="size-3.5 text-white/55" />
        ) : state === "locked" ? (
          <LockIcon className="size-3 text-white/35" />
        ) : null}
      </span>
    </button>
  );
}

/* ── pager ─────────────────────────────────────────────────────────────── */

function Pager({ chapter, last, progress, onChapter, copy }: { chapter: number; last: number; progress: RoadProgress; onChapter: (c: number) => void; copy: RoadCopy }) {
  const levels = chapterLevels(chapter);
  const label = fill(copy.levels, { from: levels[0]!, to: levels[levels.length - 1]! });
  const markers = Array.from({ length: ROAD_CHAPTERS }, (_, i) => i + 1);
  const arrow = "flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12] disabled:opacity-30 disabled:hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
  return (
    <div className="mt-6 flex flex-col items-center gap-2" data-road-pager>
      <div className="flex items-center gap-2">
        <button type="button" className={arrow} onClick={() => onChapter(chapter - 1)} disabled={chapter <= 1} aria-label={copy.prev}>
          <ChevronIcon dir="left" className="size-4" />
        </button>
        <div className="flex items-center">
          {markers.map((c) => {
            const range = chapterLevels(c);
            const done = range.every((l) => l <= progress.level);
            const name = fill(copy.levels, { from: range[0]!, to: range[4]! });
            const current = c === chapter;
            return (
              <button
                key={c}
                type="button"
                onClick={() => onChapter(c)}
                aria-label={name}
                aria-current={current ? "step" : undefined}
                className="flex size-[22px] items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {current ? (
                  <span className="flex size-[18px] rotate-45 items-center justify-center rounded-[4px] bg-white">
                    <span className="-rotate-45 font-poppins text-[10px] font-extrabold text-black">{c}</span>
                  </span>
                ) : c === ROAD_CHAPTERS ? (
                  <StarIcon filled={done} className={cn("size-4", done ? "text-brand-yellow" : "text-white/55")} />
                ) : (
                  <span className={cn("size-[8px] rotate-45 rounded-[1.5px]", done ? "bg-brand-yellow" : "border border-white/45")} />
                )}
              </button>
            );
          })}
        </div>
        <button type="button" className={arrow} onClick={() => onChapter(chapter + 1)} disabled={chapter >= last} aria-label={copy.next}>
          <ChevronIcon dir="right" className="size-4" />
        </button>
      </div>
      <p className="font-poppins text-[11px] font-semibold uppercase tracking-[0.06em] text-white/50">
        {label}
      </p>
    </div>
  );
}

/* ── hero ──────────────────────────────────────────────────────────────── */

function Hero({ level, index, onIndex, progress, xpPerGame, member }: {
  level: number;
  index: number;
  onIndex: (i: number) => void;
  progress: RoadProgress;
  xpPerGame: number;
  member: boolean;
}) {
  const { copy, locale } = useRoadCopy();
  const { t } = useLocale();
  const { copy: flair } = useFlairCopy();
  const rewards = rewardsAt(level);
  const reward = rewards[Math.min(index, rewards.length - 1)];
  const state = tierState(level, progress);
  const n = (v: number) => v.toLocaleString(locale);
  const name = reward ? rewardName(reward, copy, flair, locale) : copy.start;
  const need = xpForLevel(level);
  const xpLeft = Math.max(0, need - progress.xp);
  const gameCount = gamesFor(xpLeft, xpPerGame);
  const games = gameCount > MAX_GAMES_SHOWN ? null : gamesText(copy, locale, gameCount);
  const toward = progressToward(level, progress);

  let meta: string | null = null;
  let info: string | null = null;
  if (!reward) meta = copy.startNote;
  else if (reward.kind === "coins") meta = copy.coinsNote;
  else if (reward.kind === "helpline") {
    meta = flair.games.zone_match;
    info = copy.helplineNote;
  } else {
    meta = copy.slots[reward.item.slot];
    info = reward.item.id === "road-badge" ? `${copy.badgeUpgrades} · ${copy.neverSold}` : copy.neverSold;
  }
  const rarity = reward?.kind === "item" ? reward.item.rarity : null;

  return (
    <div data-road-hero={level} className="relative">
      <NightBackdrop className="absolute inset-0 size-full" />
      <div className="relative h-[240px] sm:h-[320px]">
        <div className="absolute inset-0 flex items-center justify-center px-6 pb-2 pt-8" key={`${level}-${index}`}>
          {reward ? (
            <RoadRewardArt reward={reward} hero className={heroArtClass(reward)} />
          ) : (
            <span className="font-poppins text-[40px] font-semibold uppercase tracking-[0.04em] text-white/70">{copy.start}</span>
          )}
        </div>
      </div>

      <div className="relative mx-auto flex min-h-[160px] max-w-[520px] flex-col items-center px-6 pb-8 pt-2 text-center">
        <h3 className="text-[22px] uppercase text-white sm:text-[26px]" style={HEAD}>{name}</h3>
        <p className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 font-poppins text-[12px] font-medium text-white/50">
          <span className="inline-flex items-center gap-1.5">
            {state !== "owned" && <LockIcon className="size-3" />}
            {fill(copy.roadLevel, { n: level })}
          </span>
          {meta && (
            <>
              <span aria-hidden>·</span>
              <span>{meta}</span>
            </>
          )}
          {rarity && (
            <span className="inline-flex items-center gap-2">
              <span aria-hidden>·</span>
              <span aria-hidden className="inline-flex">
                <RarityDot rarity={rarity} inline />
              </span>
              <span>{t(`store.rarity.${rarity}` as MessageKey)}</span>
            </span>
          )}
          {info && (
            <span
              tabIndex={0}
              role="img"
              title={info}
              aria-label={info}
              className="inline-flex size-4 items-center justify-center rounded-full text-white/40 outline-none hover:text-white/80 focus-visible:ring-2 focus-visible:ring-white"
            >
              <InfoIcon className="size-3.5" />
            </span>
          )}
        </p>

        {rewards.length > 1 && (
          <div className="mt-4 flex gap-4" role="group">
            {rewards.map((r, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onIndex(i)}
                aria-pressed={i === index}
                className={cn(
                  "border-b-2 pb-1 font-poppins text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  i === index ? "border-white text-white" : "border-transparent text-white/45 hover:text-white/80",
                )}
              >
                {r.kind === "item" ? copy.slots[r.item.slot] : rewardName(r, copy, flair, locale)}
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 w-full max-w-[340px]">
          {state === "owned" ? (
            reward && isEquippable(reward) ? (
              <button
                type="button"
                onClick={() => toast.message(copy.equipSoon)}
                className="h-10 w-full rounded-full bg-white font-poppins text-[13px] font-semibold uppercase tracking-[0.08em] text-black transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
              >
                {copy.equip}
              </button>
            ) : null
          ) : (
            <>
              <div className="flex items-baseline justify-between font-poppins text-[12px] font-medium text-white/60 tabular-nums">
                <span>{fill(copy.xpOf, { xp: n(progress.xp), need: n(need) })}</span>
                {member && <span className="text-white/50">{fill(copy.xpLeft, { n: n(xpLeft) })}{games ? ` · ${games}` : ""}</span>}
              </div>
              <div
                className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(toward * 100)}
                aria-label={name}
              >
                <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${Math.max(1.5, toward * 100)}%` }} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── the view ──────────────────────────────────────────────────────────── */

interface Pick {
  level: number;
  index: number;
  /** The XP the pick was made at: a new XP value (dev panel, a finish) re-opens on the next item. */
  forXp: number;
  /** And the `?road=` it was made under (a new link re-opens on that level). */
  forLink: number;
}

/**
 * The Season 3 Road, Valorant-pass style: the season's title and the next-item line, a big render of the selected
 * level's reward, a row of five levels (one chapter) and a chapter pager. Opens on the chapter holding the next item;
 * `?road=<level>` opens a given level (the store's Earn row links here).
 */
export function SeasonRoad({ className }: { className?: string }) {
  const { copy, locale } = useRoadCopy();
  const { copy: flair } = useFlairCopy();
  const { progress, xpPerGame, member, loading } = useRoad();
  const params = useSearchParams();
  const linked = Number(params?.get("road"));
  const last = ROAD_CHAPTERS;
  const fallback = useMemo<Pick>(() => {
    const level = Number.isInteger(linked) && linked >= 1 && linked <= last * 5 ? linked : progress.nextItem?.level ?? progress.nextLevel?.level ?? ROAD_LAST_LEVEL;
    return { level, index: 0, forXp: progress.xp, forLink: linked };
  }, [linked, last, progress]);
  const [pick, setPick] = useState<Pick | null>(null);
  const selected = pick && pick.forXp === progress.xp && Object.is(pick.forLink, linked) ? pick : fallback;
  const lastLevel = last * LEVELS_PER_CHAPTER;
  const { attach: attachRow, row, chapter: viewChapter, scrollToLevel } = useTileRow(lastLevel);
  const chapter = Math.min(viewChapter, last);
  // A tap picks a tile already in view: only selections from elsewhere (a link, the XP, the keyboard) scroll the row.
  const tapped = useRef(false);

  const select = (level: number, index = 0, fromTap = false) => {
    tapped.current = fromTap;
    setPick({ level, index, forXp: progress.xp, forLink: linked });
  };
  const first = useRef(true);
  useEffect(() => {
    if (!row) return;
    // The keyboard focus stays with the selection, whatever moved it (a link to another level included).
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused.dataset.roadTile && row.contains(focused) && Number(focused.dataset.roadTile) !== selected.level) {
      row.querySelector<HTMLElement>(`[data-road-tile="${selected.level}"]`)?.focus({ preventScroll: true });
    }
    if (tapped.current) {
      tapped.current = false;
      return;
    }
    scrollToLevel(selected.level, "center", !first.current);
    first.current = false;
  }, [row, selected.level, scrollToLevel]);
  const goChapter = (c: number) => scrollToLevel(chapterLevels(Math.max(1, Math.min(last, c)))[0]!);
  const onRowKey = (e: ReactKeyboardEvent) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, Home: -lastLevel, End: lastLevel };
    if (!(e.key in step)) return;
    e.preventDefault();
    const level = Math.max(1, Math.min(lastLevel, selected.level + step[e.key]!));
    select(level);
    // The focus moves with the selection, so Enter acts on the tile shown; the row's scroll follows the selection.
    row?.querySelector<HTMLElement>(`[data-road-tile="${level}"]`)?.focus({ preventScroll: true });
  };

  const tileLabel = (level: number) => {
    const rewards = rewardsAt(level);
    const names = rewards.length ? rewards.map((r) => rewardName(r, copy, flair, locale)).join(", ") : copy.start;
    const state = tierState(level, progress);
    return `${fill(copy.roadLevel, { n: level })}: ${names}${state === "owned" ? `, ${copy.unlocked}` : state === "locked" ? `, ${copy.locked}` : ""}`;
  };

  if (loading) return <div className={cn("h-[640px] animate-pulse rounded-[20px] bg-white/[0.04]", className)} aria-busy data-season-road-loading />;

  return (
    <div className={cn("text-white", className)} data-season-road data-road-level={progress.level}>
      <div className="mb-3">
        <p className="font-poppins text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
          <span className="text-brand-yellow">{copy.season}</span> · {flair.badges.season_road} · {copy.free}
        </p>
        <h2 className="mt-2 text-[26px] uppercase text-white sm:text-[30px]" style={HEAD}>
          {fill(copy.roadLevel, { n: progress.level })}
        </h2>
      </div>
      {member ? (
        <NextItemLine progress={progress} xpPerGame={xpPerGame} className="mb-8 max-w-[560px]" />
      ) : (
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <p className="font-poppins text-[14px] font-semibold text-white/85">{copy.guestPitch}</p>
          <SignInLink placement="season_road" className="rounded-full bg-brand-green px-4 py-2 font-poppins text-[13px] font-bold uppercase tracking-wide text-white hover:bg-brand-green-deep">
            {copy.signUp}
          </SignInLink>
        </div>
      )}

      <Hero
        level={selected.level}
        index={selected.index}
        onIndex={(i) => select(selected.level, i)}
        progress={progress}
        xpPerGame={xpPerGame}
        member={member}
      />

      <div
        ref={attachRow}
        role="group"
        onKeyDown={onRowKey}
        aria-label={copy.levels.replace("{from}", "1").replace("{to}", String(lastLevel))}
        className="-mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:cursor-grab sm:snap-none sm:gap-3 sm:px-1 sm:[mask-image:linear-gradient(90deg,transparent,#000_20px,#000_calc(100%-20px),transparent)]"
        data-road-tiles={chapter}
      >
        {Array.from({ length: lastLevel }, (_, i) => i + 1).map((level) => (
          <Tile
            key={level}
            level={level}
            state={tierState(level, progress)}
            current={level === progress.level}
            selected={level === selected.level}
            onSelect={() => select(level, 0, true)}
            label={tileLabel(level)}
          />
        ))}
      </div>

      <Pager chapter={chapter} last={last} progress={progress} onChapter={goChapter} copy={copy} />
    </div>
  );
}
