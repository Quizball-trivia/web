"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { SignInLink } from "@/features/marketing/public/PublicLinks";
import { useFlairCopy } from "@/features/flair/copy";
import { RarityDot } from "@/features/store/rarity";
import { cn } from "@/lib/utils";
import { PassGlyph } from "./art/PassArt";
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
  roadProgress,
  tierState,
  xpForLevel,
  type RoadProgress,
  type RoadReward,
  type TierState,
} from "./road";
import { RewardFit, RoadRewardArt, rewardName } from "./RoadRewardArt";
import { useTileRow } from "./useTileRow";
import { useRoad } from "./useRoad";
import { ITEM_LEVEL_LIST } from "./road";
import { inPass, passLevel, unlockedBy } from "./pass";
import { usePassCopy } from "./passCopy";
import { PassCheckout, PassPanel, openPassSheet } from "./PassPanel";
import { PassUnlock } from "./PassUnlock";
import { ItemBeat } from "./ItemBeat";
import { motion } from "motion/react";
import { PassDevUrl } from "./PassDev";
import { PASS_DEV, setPassMoments, usePassMoments } from "./usePass";

const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 700, letterSpacing: "0", lineHeight: 1 } as const;

/** How much of the hero's box a reward fills (every reward is fitted to the same box, then drawn at this share). */
function heroScale(reward: RoadReward): number {
  if (reward.kind === "coins") return 0.7;
  if (reward.kind === "helpline") return 0.62;
  switch (reward.item.slot) {
    case "ball":
      return 1;
    case "badge":
      return 0.72;
    case "tifo":
      return 0.94;
    case "stadium":
      return 0.92;
    default:
      return 1;
  }
}

const isEquippable = (reward: RoadReward) => reward.kind === "item" && reward.item.slot !== "badge";

/* ── tiles ─────────────────────────────────────────────────────────────── */

function Tile({ level, state, by, passLocked, current, selected, onSelect, label, flip }: {
  level: number;
  state: TierState;
  /** How an unlocked tile was unlocked: the Road level, or the Season Pass (a skin above the player's level). */
  by: "level" | "pass" | null;
  /** A skin the pass would unlock now (no pass yet): "Pass or L{n}". */
  passLocked: boolean;
  current: boolean;
  selected: boolean;
  onSelect: () => void;
  label: string;
  /** The tile's reward arriving (after Premium is bought, or a level reached): its own beat, ItemBeat. */
  flip: { at: number; delay: number } | null;
}) {
  const { copy: pass } = usePassCopy();
  const { copy, locale } = useRoadCopy();
  const { copy: flair } = useFlairCopy();
  const rewards = rewardsAt(level);
  const main = rewards[0];
  // Every tile says what kind of reward it is, so a card animation (drawn on its card) never reads as a frame.
  const type = !main ? null : main.kind === "item" ? copy.slots[main.item.slot] : rewardName(main, copy, flair, locale);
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
      data-road-by={by ?? undefined}
      data-road-pass-locked={passLocked ? "" : undefined}
      className={cn(
        "group relative flex h-[112px] w-[100px] shrink-0 snap-center flex-col overflow-hidden rounded-[12px] bg-transparent text-left ring-1 ring-white/10 transition-colors [perspective:600px] hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-[132px] sm:w-[148px]",
        state === "next" && "ring-brand-yellow/70",
        by === "pass" && "ring-brand-yellow/30",
        selected && "ring-2 ring-white",
      )}
    >
      <span className="flex min-h-0 flex-1 flex-col">
        <span className="flex h-4 items-center justify-between gap-1 px-2 pt-1.5 sm:h-5 sm:px-2.5 sm:pt-2">
          <span className="min-w-0 truncate font-poppins text-[10px] font-semibold leading-none text-white/55 sm:text-[11px]" data-road-tile-type>
            {type}
          </span>
          {(passLocked || by === "pass") && (
            <PassGlyph lock={passLocked} className={cn("size-3.5 shrink-0 sm:size-4", passLocked ? "text-brand-yellow/80" : "text-brand-yellow")} />
          )}
        </span>
        <span className="relative flex min-h-0 flex-1 items-center justify-center px-2 pt-1">
          {main ? (
            <ItemBeat reward={main} at={flip?.at ?? null} delay={flip?.delay ?? 0}>
              <RewardFit
                reward={main}
                className={cn("size-[52px] transition-[filter,opacity] sm:size-[76px]", state === "locked" && (passLocked ? "opacity-70 grayscale-[0.85]" : "opacity-60"))}
              />
            </ItemBeat>
          ) : (
            <KickOffIcon className="size-[34px] text-white/45" />
          )}
        </span>
        <span className="flex items-center justify-between gap-1 px-2.5 pb-2 pt-1">
          <span className={cn("inline-flex min-w-0 items-center gap-1.5 font-poppins text-[12px] font-semibold tabular-nums", state === "next" ? "text-brand-yellow" : "text-white/60")}>
            {current && <span className="size-1.5 shrink-0 rounded-full bg-brand-yellow" aria-hidden />}
            {passLocked ? (
              <span className="truncate text-[10.5px] text-brand-yellow/85 sm:text-[12px]">{fill(pass.orLevel, { n: level })}</span>
            ) : (
              level
            )}
          </span>
          {state === "owned" ? (
            <motion.span
              key={flip?.at ?? "still"}
              className="inline-flex shrink-0"
              // An arriving reward is ticked once it has landed.
              initial={flip ? { opacity: 0, scale: 0.4 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: flip ? flip.delay + 0.7 : 0, duration: 0.18 }}
            >
              <TickIcon className={cn("size-3.5", by === "pass" ? "text-brand-yellow" : "text-white/55")} />
            </motion.span>
          ) : state === "locked" && !passLocked ? (
            <LockIcon className="size-3 shrink-0 text-white/35" />
          ) : null}
        </span>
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

function Hero({ level, index, onIndex, progress, xpPerGame, member, passOwned, passOnSale, arrived, byLevel = false }: {
  level: number;
  index: number;
  onIndex: (i: number) => void;
  progress: RoadProgress;
  xpPerGame: number;
  member: boolean;
  passOwned: boolean;
  /** The pass can be bought now: a locked skin offers it. */
  passOnSale: boolean;
  /** This level was just reached by playing: its bar fills, the level is called, then the reward arrives. */
  arrived: number | null;
  /** The arrival is a level reached by playing (the bar and "Level N unlocked"), not Premium's. */
  byLevel?: boolean;
}) {
  const { copy: pass } = usePassCopy();
  const { copy, locale } = useRoadCopy();
  const { t } = useLocale();
  const { copy: flair } = useFlairCopy();
  const rewards = rewardsAt(level);
  const reward = rewards[Math.min(index, rewards.length - 1)];
  const byPass = passOwned && level > progress.level && inPass(reward);
  const state = byPass ? "owned" : tierState(level, progress);
  const offerPass = state !== "owned" && passOnSale && inPass(reward);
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
    <div data-road-hero={level} className="relative scroll-mt-20">
      <NightBackdrop className="absolute inset-0 size-full" />
      <div className="relative h-[240px] sm:h-[320px]">
        {arrived !== null && byLevel && (
          <motion.div key={arrived} className="absolute inset-x-0 top-2 z-10 mx-auto flex w-full max-w-[260px] flex-col items-center gap-2.5" data-level-unlock={level}>
            <span className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <motion.span className="block h-full rounded-full bg-brand-yellow" initial={{ width: "55%" }} animate={{ width: "100%" }} transition={{ duration: 0.4, ease: [0.3, 0, 0.2, 1] }} />
            </span>
            <motion.span
              className="font-poppins text-[18px] font-extrabold uppercase leading-none tracking-[0.04em] text-brand-yellow sm:text-[20px]"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {fill(pass.levelUnlocked, { n: level })}
            </motion.span>
          </motion.div>
        )}
        <div className="absolute inset-0 flex items-center justify-center px-6 pb-2 pt-8" key={`${level}-${index}`}>
          {reward?.kind === "item" && reward.item.slot === "title" ? (
            <RoadRewardArt reward={reward} hero />
          ) : reward ? (
            <ItemBeat reward={reward} at={arrived} delay={0.4} className={cn("absolute inset-x-6 bottom-2", arrived !== null && byLevel ? "top-16" : "top-8")}>
              <RewardFit reward={reward} hero scale={heroScale(reward)} className="size-full" />
            </ItemBeat>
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
            {byPass ? <PassGlyph className="size-3.5 text-brand-yellow" /> : null}
            {offerPass ? fill(pass.orLevel, { n: level }) : fill(copy.roadLevel, { n: level })}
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
              <motion.button
                key={arrived ?? "still"}
                // Just reached: Equip comes once the reward has landed.
                initial={arrived !== null ? { opacity: 0, y: 6 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: arrived !== null ? 1.15 : 0, duration: 0.2 }}
                type="button"
                onClick={() => toast.message(copy.equipSoon)}
                className="h-10 w-full rounded-full bg-white font-poppins text-[13px] font-semibold uppercase tracking-[0.08em] text-black transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
              >
                {copy.equip}
              </motion.button>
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
              {offerPass && (
                <button
                  type="button"
                  onClick={openPassSheet}
                  className="mt-4 inline-flex items-center gap-2 rounded-full px-1 font-poppins text-[12px] font-semibold text-brand-yellow underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
                  data-pass-hero-cta
                >
                  <PassGlyph lock className="size-4" />
                  {pass.unlockNow}
                </button>
              )}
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
  const { progress, xpPerGame, member, loading, pass, passOwned } = useRoad();
  const moments = usePassMoments();
  const passOnSale = pass === "locked";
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

  // Levels reached by playing while the Season Pass is open: the hero shows the reward arriving, its tile too.
  const lastLevel_ = useRef<number | null>(null);
  useEffect(() => {
    const before = lastLevel_.current;
    lastLevel_.current = member ? progress.level : null;
    if (before === null || !member || progress.level <= before) return;
    const levels = ITEM_LEVEL_LIST.filter((l) => l > before && l <= progress.level && !(passOwned && passLevel(l)));
    if (levels.length > 0) setPassMoments({ levelUp: { levels, at: Date.now() } });
  }, [progress.level, member, passOwned]);
  // The level just reached goes to the hero: its bar fills, the level is called, the reward arrives there.
  const levelUpSeen = useRef<number | null>(null);
  /** For the first beat of a level-up the header still reads the level before, then turns over with the bar. */
  const [heldLevel, setHeldLevel] = useState<number | null>(null);
  /** And the next-item line keeps pointing at the reward being won until the bar fills. */
  const [heldNext, setHeldNext] = useState<number | null>(null);
  useEffect(() => {
    const up = moments.levelUp;
    if (!up) return;
    if (levelUpSeen.current !== up.at) {
      levelUpSeen.current = up.at;
      const reached = up.levels[up.levels.length - 1]!;
      select(reached);
      // The row is already on the level when the reveal starts (no scroll during it).
      tapped.current = true;
      scrollToLevel(reached, "center", false);
      setHeldLevel(reached - 1);
      setHeldNext(reached);
      window.setTimeout(() => setHeldLevel(null), 400);
      window.setTimeout(() => setHeldNext(null), 400);
      document.querySelector("[data-road-hero]")?.scrollIntoView({ block: "start", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    const id = window.setTimeout(() => setPassMoments({ levelUp: null }), 4000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per level-up
  }, [moments.levelUp]);
  // After Premium is bought the row goes to the first reward it unlocked, and each unlocked tile's reward arrives in
  // turn along the row.
  const cascadeFrom = moments.cascade === null ? null : (ITEM_LEVEL_LIST.find((l) => l > progress.level && passLevel(l)) ?? null);
  const cascadeSeen = useRef<number | null>(null);
  useEffect(() => {
    if (moments.cascade === null) return;
    if (cascadeSeen.current !== moments.cascade && cascadeFrom !== null) {
      cascadeSeen.current = moments.cascade;
      select(cascadeFrom);
      row?.scrollIntoView({ block: "nearest", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    const id = window.setTimeout(() => setPassMoments({ cascade: null }), 6000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per cascade
  }, [moments.cascade]);
  const firstShown = cascadeFrom !== null ? Math.max(1, cascadeFrom - 2) : chapterLevels(chapter)[0]!;
  const flipOf = (level: number, by: "level" | "pass" | null) => {
    if (moments.cascade !== null && by === "pass") return { at: moments.cascade, delay: 0.25 + Math.max(0, level - firstShown) * 0.06 };
    if (moments.levelUp && moments.levelUp.levels.includes(level)) return { at: moments.levelUp.at, delay: 0.3 };
    return null;
  };

  const tileLabel = (level: number) => {
    const rewards = rewardsAt(level);
    const names = rewards.length ? rewards.map((r) => rewardName(r, copy, flair, locale)).join(", ") : copy.start;
    const state = unlockedBy(level, progress.level, passOwned) ? "owned" : tierState(level, progress);
    return `${fill(copy.roadLevel, { n: level })}: ${names}${state === "owned" ? `, ${copy.unlocked}` : state === "locked" ? `, ${copy.locked}` : ""}`;
  };

  if (loading) return <div className={cn("h-[640px] animate-pulse rounded-[20px] bg-white/[0.04]", className)} aria-busy data-season-road-loading />;

  return (
    <div className={cn("text-white", className)} data-season-road data-road-level={progress.level}>
      <div className="mb-3">
        <p className="font-poppins text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
          <span className="text-brand-yellow">{copy.season}</span> · {flair.badges.season_road}
        </p>
        <h2 className="mt-2 text-[26px] uppercase text-white sm:text-[30px]" style={HEAD}>
          {fill(copy.roadLevel, { n: heldLevel ?? progress.level })}
        </h2>
      </div>
      {member ? (
        <NextItemLine progress={heldNext !== null ? roadProgress(xpForLevel(heldNext) - 1) : progress} xpPerGame={xpPerGame} className="mb-6 max-w-[560px]" />
      ) : (
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <p className="font-poppins text-[14px] font-semibold text-white/85">{copy.guestPitch}</p>
          <SignInLink placement="season_road" className="rounded-full bg-brand-green px-4 py-2 font-poppins text-[13px] font-bold uppercase tracking-wide text-white hover:bg-brand-green-deep">
            {copy.signUp}
          </SignInLink>
        </div>
      )}

      {/* Out of the way while a reward just reached by playing has the stage. */}
      {!moments.levelUp && <PassPanel className="mb-8" />}

      <Hero
        passOwned={passOwned}
        passOnSale={passOnSale}
        level={selected.level}
        index={selected.index}
        onIndex={(i) => select(selected.level, i)}
        progress={progress}
        xpPerGame={xpPerGame}
        member={member}
        arrived={
          moments.levelUp && moments.levelUp.levels.includes(selected.level)
            ? moments.levelUp.at
            : moments.cascade !== null && selected.level === cascadeFrom
              ? moments.cascade
              : null
        }
        byLevel={Boolean(moments.levelUp && moments.levelUp.levels.includes(selected.level))}
      />

      <div
        ref={attachRow}
        role="group"
        onKeyDown={onRowKey}
        aria-label={copy.levels.replace("{from}", "1").replace("{to}", String(lastLevel))}
        className="-mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:cursor-grab sm:snap-none sm:gap-3 sm:px-1 sm:[mask-image:linear-gradient(90deg,transparent,#000_20px,#000_calc(100%-20px),transparent)]"
        data-road-tiles={chapter}
      >
        {Array.from({ length: lastLevel }, (_, i) => i + 1).map((level) => {
          const by = unlockedBy(level, progress.level, passOwned);
          return (
          <Tile
            key={level}
            level={level}
            by={by}
            passLocked={!by && passOnSale && passLevel(level)}
            flip={flipOf(level, by)}
            state={by ? "owned" : tierState(level, progress)}
            current={level === progress.level}
            selected={level === selected.level}
            onSelect={() => select(level, 0, true)}
            label={tileLabel(level)}
          />
          );
        })}
      </div>

      <Pager chapter={chapter} last={last} progress={progress} onChapter={goChapter} copy={copy} />
      <PassCheckout />
      <PassUnlock />
      {PASS_DEV && <PassDevUrl />}
    </div>
  );
}
