"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { useFlairCopy } from "@/features/flair/copy";
import { cn } from "@/lib/utils";
import { fill, gamesText, useRoadCopy } from "./copy";
import { MAX_GAMES_SHOWN, gamesFor, type RoadReward } from "./road";
import { rewardsAt, type RoadModel } from "./model";
import { RewardFit, rewardName } from "./RoadRewardArt";
import { ChevronIcon } from "./art/RoadArt";
import { PassShowcase } from "./PassShowcase";
import { usePassCopy } from "./passCopy";
import { useSeasonPass } from "./usePass";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useRoad, useRoadFixture } from "./useRoad";
import { seasonRoadHref } from "./flag";

/* The store's Season Road strip: a matchday ticket (owner 12-01 picked it from four directions). */

export { SEASON_ROAD_ROUTE, seasonRoadHref } from "./flag";


interface BannerData {
  member: boolean;
  road: RoadModel | null;
  level: number;
  target: number;
  reward: RoadReward | undefined;
  name: string;
  xpLeft: number;
  xpText: string;
  games: string | null;
  fraction: number;
  done: boolean;
  title: string;
  aria: string;
}

function useBannerData(previewGuest: boolean): BannerData & { loading: boolean; hidden: boolean } {
  const state = useRoad();
  const { copy, locale } = useRoadCopy();
  const { copy: flair } = useFlairCopy();
  const member = state.member && !previewGuest;
  const road = member ? state.road : null;
  const p = member ? state.progress : null;
  const next = p?.nextItem ?? null;
  const done = Boolean(road && p && !next);
  const target = road && p ? (next?.level ?? p.nextLevel?.level ?? road.lastLevel) : 1;
  const reward: RoadReward | undefined = road ? (next?.reward ?? rewardsAt(road, road.lastLevel)[0]) : undefined;
  const xpLeft = next?.xpLeft ?? p?.nextLevel?.xpLeft ?? 0;
  const g = gamesFor(xpLeft, state.xpPerGame);
  const name = reward ? rewardName(reward, copy, flair, locale) : "";
  const xpText = `${xpLeft.toLocaleString(locale)} XP`;
  return {
    loading: state.loading && !previewGuest,
    // A member's Road switched off (or unreadable) shows no strip; a guest gets the sign-up pitch.
    hidden: member && !road,
    member,
    road,
    level: p?.level ?? 1,
    target,
    reward,
    name,
    xpLeft,
    xpText,
    games: road && g <= MAX_GAMES_SHOWN ? gamesText(copy, locale, g) : null,
    fraction: next?.fraction ?? p?.nextLevel?.fraction ?? (done ? 1 : 0),
    done,
    title: flair.badges.season_road,
    aria: !member ? copy.guestPitch : done ? copy.roadComplete : fill(copy.nextItem, { item: name, level: target }) + ` · ${fill(copy.xpLeft, { n: xpLeft.toLocaleString(locale) })}`,
  };
}

/** The reward fitted to the stub's square, the same way as the Road's tiles (whole animation inside, clipped). */
function Thumb({ reward, className }: { reward: RoadReward | undefined; className?: string }) {
  if (!reward) return null;
  return (
    <span className={cn("relative", className)}>
      <RewardFit reward={reward} moving className="absolute inset-[8%]" />
    </span>
  );
}

/** A separate Season Pass shortcut below the coin packs. */
export function PassStrip({ className }: { className?: string }) {
  const { copy, locale } = usePassCopy();
  const pass = useSeasonPass();
  const { road } = useRoad();
  if (!road || pass.loading || (pass.state !== "locked" && pass.state !== "owned")) return null;
  const owned = pass.state === "owned";
  // Exclude skins already in inventory, including grants above the current level.
  const n = road.passItems.filter((r) => !r.entry.server.equip && (r.entry.server.state === "locked" || r.entry.server.owed)).length;
  return (
    <Link
      href={owned ? seasonRoadHref() : `${seasonRoadHref()}?pass=buy`}
      className={cn(
        "group flex items-center gap-3 overflow-hidden rounded-[12px] bg-road-night max-[420px]:grid max-[420px]:grid-cols-[auto_minmax(0,1fr)] max-[420px]:gap-y-1 pl-2 pr-3 pt-1.5 transition-colors hover:bg-road-night/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow sm:pr-4",
        className,
      )}
      data-pass-strip={pass.state}
    >
      <PassShowcase layout="compact" className="w-[64px] shrink-0 max-[420px]:row-span-2 sm:w-[72px]" />
      <span className="min-w-0 flex-1 self-center pb-1.5">
        <span className="block font-poppins text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
          <span className="text-brand-yellow">{copy.name}</span>
        </span>
        <span className="mt-1 block [overflow-wrap:anywhere] font-poppins text-[13px] font-semibold text-white sm:text-[14px]">
          {owned ? copy.active : fill(copy.storeLine, { n })}
        </span>
      </span>
      <span
        className={cn(
          "mb-2.5 inline-flex shrink-0 items-center gap-1 self-center justify-self-start rounded-full px-3 py-1.5 font-poppins text-[12px] font-bold tabular-nums transition-[filter] group-hover:brightness-110",
          owned ? "text-white/70" : "bg-brand-yellow text-road-ink",
        )}
      >
        {owned ? copy.open : <><CoinIcon size={18} />{pass.offer?.price.toLocaleString(locale)}</>}
        <ChevronIcon dir="right" className="size-3" />
      </span>
    </Link>
  );
}

function BannerLink({ href, label, className, style, children }: { href: string; label: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      style={style}
      className={cn("group relative block rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page", className)}
      data-season-road-entry
    >
      {children}
    </Link>
  );
}

/* ── A · Matchday ticket ─────────────────────────────────────────────────── */

const STUB_W = "var(--stub)";
/** The ticket's printed hatching (the Premium band and the pass sheet wear it too). */
export const TICKET_STRIPES = "repeating-linear-gradient(135deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 7px)";

/** A: a matchday ticket — the next item on the stub as "admit one", the level as the seat, XP as a printed rule. */
export function TicketBanner({ previewGuest = false, className, compact = false }: { previewGuest?: boolean; className?: string; compact?: boolean }) {
  const d = useBannerData(previewGuest);
  const demo = useRoadFixture();
  const { copy } = useRoadCopy();
  if (d.loading) return <Skeleton className={className} />;
  if (d.hidden) return null;
  const notch = `radial-gradient(circle 8px at calc(100% - ${STUB_W}) 0, transparent 98%, #000 100%) top / 100% 51% no-repeat, radial-gradient(circle 8px at calc(100% - ${STUB_W}) 100%, transparent 98%, #000 100%) bottom / 100% 51% no-repeat`;
  return (
    <BannerLink href={seasonRoadHref(d.road ? d.target : undefined)} label={d.aria} className={className}>
      <div
        className={cn("flex overflow-hidden", compact ? "min-h-[76px] [--stub:0px] sm:[--stub:184px]" : "min-h-[98px] rounded-[14px] [--stub:112px] sm:h-[88px] sm:[--stub:204px]")}
        style={compact ? undefined : { WebkitMask: notch, mask: notch }}
        data-banner="a"
      >
        <div
          className="relative flex min-w-0 flex-1 flex-col justify-between bg-[#0E1B3D] py-2 pl-4 pr-5 sm:py-2.5 sm:pl-5 sm:pr-5"
          style={{ backgroundImage: TICKET_STRIPES }}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-poppins text-[10px] font-bold uppercase tracking-wide sm:tracking-[0.18em]">
            <span className="max-w-full shrink-0 truncate text-brand-yellow">{copy.season}{compact && d.road && ` · ${fill(copy.lv, { n: d.level })}`}{demo && !compact && " · Preview"}</span>
            <span className="[overflow-wrap:anywhere] text-white/70">{d.road && !d.done ? fill(copy.nextItem, { item: d.name, level: d.target }) : d.title}</span>
          </div>
          <p className="line-clamp-2 font-poppins text-[16px] font-bold leading-tight text-white sm:line-clamp-1 sm:text-[20px]">{d.member ? (d.done ? copy.roadComplete : copy.stamp) : copy.guestPitch}</p>
          <div className="flex items-center gap-3">
            <div className="relative h-[2px] flex-1 rounded-full bg-white/15">
              <span className="absolute inset-y-0 left-0 rounded-full bg-brand-yellow" style={{ width: `${Math.max(2, d.fraction * 100)}%` }} />
            </div>
            {d.road && !d.done && <span className="shrink-0 font-poppins text-[11px] font-semibold tabular-nums text-white/75">{d.xpText}{d.games && <span className="hidden text-white/45 sm:inline"> · {d.games}</span>}</span>}
          </div>
        </div>
        <div className={cn("relative w-[var(--stub)] shrink-0 bg-[#F2EAD3] text-[#0E1B3D]", compact && "hidden sm:block")}>
          <span className="absolute inset-y-3 left-0 border-l-2 border-dashed border-[#0E1B3D]/30" aria-hidden />
          <div className="flex h-full items-center gap-3 pl-3 pr-3 sm:pl-5 sm:pr-4">
            <Thumb reward={d.reward} className={cn("hidden shrink-0 rounded-[10px] bg-[#0E1B3D] sm:flex", compact ? "size-12" : "size-[76px]")} />
            <div className="flex min-w-0 flex-1 flex-col items-center gap-1 sm:items-start">
              <Thumb reward={d.reward} className="size-[52px] rounded-[8px] bg-[#0E1B3D] sm:hidden" />
              <span className="font-poppins text-[9px] font-bold uppercase tracking-[0.2em] text-[#0E1B3D]/55">{d.done ? copy.complete : copy.admitOne}</span>
              <span className="whitespace-nowrap font-poppins text-[14px] font-extrabold tabular-nums leading-none sm:text-[15px]">
                {!d.road ? copy.free : d.done ? fill(copy.lv, { n: d.level }) : <>{fill(copy.lv, { n: d.level })} <span className="text-[#C99A2E]">→</span> {fill(copy.lv, { n: d.target })}</>}
              </span>
              {d.road && <Barcode road={d.road} className="mt-1 hidden h-[14px] w-full sm:block" />}
            </div>
          </div>
        </div>
      </div>
    </BannerLink>
  );
}

/** The whole Road as a barcode: one bar per level, the ones reached printed dark, item levels taller. */
function Barcode({ road, className }: { road: RoadModel; className?: string }) {
  const items = new Set(road.itemLevels);
  const w = 100 / road.lastLevel;
  return (
    <svg viewBox="0 0 100 14" preserveAspectRatio="none" className={className} aria-hidden>
      {Array.from({ length: road.lastLevel }, (_, i) => {
        const l = i + 1;
        const tall = items.has(l);
        return <rect key={l} x={i * w} y={tall ? 0 : 4} width={w * (tall ? 0.65 : 0.4)} height={tall ? 14 : 10} fill="#0E1B3D" opacity={l <= road.level ? 0.95 : 0.35} />;
      })}
    </svg>
  );
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("h-[108px] animate-pulse rounded-[14px] bg-white/[0.04]", className)} aria-busy />;
}
