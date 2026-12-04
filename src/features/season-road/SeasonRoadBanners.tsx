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
import { formatUsd } from "@/features/store/coins/realMoney";
import { useRoad } from "./useRoad";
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

/**
 * Under the ticket: Premium in one row, its contents as the picture (three cards and a ball, still). Locked: what it
 * gives and its price, into the Season Pass's buy sheet; owned: "Premium active". Nothing while it isn't on sale.
 */
export function PassStrip({ className }: { className?: string }) {
  const { copy, locale } = usePassCopy();
  const pass = useSeasonPass();
  const { road } = useRoad();
  if (!road || pass.loading || (pass.state !== "locked" && pass.state !== "owned")) return null;
  const owned = pass.state === "owned";
  // What Premium adds for this player: the cosmetics their level hasn't reached yet.
  const n = road.passItems.filter((r) => r.entry.server.state === "locked").length;
  return (
    <Link
      href={owned ? seasonRoadHref() : `${seasonRoadHref()}?pass=buy`}
      className={cn(
        "group flex items-end gap-3 overflow-hidden rounded-[12px] bg-road-night pl-2 pr-3 pt-1.5 transition-colors hover:bg-road-night/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow sm:pr-4",
        className,
      )}
      data-pass-strip={pass.state}
    >
      <PassShowcase layout="compact" className="w-[64px] shrink-0 sm:w-[72px]" />
      <span className="min-w-0 flex-1 self-center pb-1.5">
        <span className="block font-poppins text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
          {copy.name} · <span className="text-brand-yellow">{copy.premium}</span>
        </span>
        <span className="mt-1 block truncate font-poppins text-[13px] font-semibold text-white sm:text-[14px]">
          {owned ? copy.active : fill(copy.storeLine, { n })}
        </span>
      </span>
      <span
        className={cn(
          "mb-2.5 inline-flex shrink-0 items-center gap-1 self-center rounded-full px-3 py-1.5 font-poppins text-[12px] font-bold tabular-nums transition-[filter] group-hover:brightness-110",
          owned ? "text-white/70" : "bg-brand-yellow text-road-ink",
        )}
      >
        {owned ? copy.open : formatUsd(pass.priceCents, locale)}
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
export function TicketBanner({ previewGuest = false, className }: { previewGuest?: boolean; className?: string }) {
  const d = useBannerData(previewGuest);
  const { copy } = useRoadCopy();
  if (d.loading) return <Skeleton className={className} />;
  if (d.hidden) return null;
  const notch = `radial-gradient(circle 8px at calc(100% - ${STUB_W}) 0, transparent 98%, #000 100%) top / 100% 51% no-repeat, radial-gradient(circle 8px at calc(100% - ${STUB_W}) 100%, transparent 98%, #000 100%) bottom / 100% 51% no-repeat`;
  return (
    <BannerLink href={d.road ? seasonRoadHref(d.target) : seasonRoadHref()} label={d.aria} className={className}>
      <div
        className="flex h-[112px] overflow-hidden rounded-[14px] [--stub:112px] sm:h-[108px] sm:[--stub:204px]"
        style={{ WebkitMask: notch, mask: notch }}
        data-banner="a"
      >
        <div
          className="relative flex min-w-0 flex-1 flex-col justify-between bg-[#0E1B3D] py-3.5 pl-4 pr-5 sm:py-4 sm:pl-6 sm:pr-7"
          style={{ backgroundImage: TICKET_STRIPES }}
        >
          <div className="flex items-center gap-3 font-poppins text-[10px] font-bold uppercase tracking-[0.18em]">
            <span className="text-brand-yellow">{copy.season}</span>
            <span className="truncate text-white/55">{d.road && !d.done ? fill(copy.nextItem, { item: d.name, level: d.target }) : d.title}</span>
          </div>
          <p className="line-clamp-2 font-poppins text-[16px] font-bold leading-tight text-white sm:line-clamp-1 sm:text-[24px]">{d.member ? (d.done ? copy.roadComplete : copy.stamp) : copy.guestPitch}</p>
          <div className="flex items-center gap-3">
            <div className="relative h-[2px] flex-1 rounded-full bg-white/15">
              <span className="absolute inset-y-0 left-0 rounded-full bg-brand-yellow" style={{ width: `${Math.max(2, d.fraction * 100)}%` }} />
            </div>
            {d.road && !d.done && <span className="shrink-0 font-poppins text-[11px] font-semibold tabular-nums text-white/75">{d.xpText}{d.games && <span className="hidden text-white/45 sm:inline"> · {d.games}</span>}</span>}
          </div>
        </div>
        <div className="relative w-[var(--stub)] shrink-0 bg-[#F2EAD3] text-[#0E1B3D]">
          <span className="absolute inset-y-3 left-0 border-l-2 border-dashed border-[#0E1B3D]/30" aria-hidden />
          <div className="flex h-full items-center gap-3 pl-3 pr-3 sm:pl-5 sm:pr-4">
            <Thumb reward={d.reward} className="hidden size-[76px] shrink-0 rounded-[10px] bg-[#0E1B3D] sm:flex" />
            <div className="flex min-w-0 flex-1 flex-col items-center gap-1 sm:items-start">
              <Thumb reward={d.reward} className="size-[52px] rounded-[8px] bg-[#0E1B3D] sm:hidden" />
              <span className="font-poppins text-[9px] font-bold uppercase tracking-[0.2em] text-[#0E1B3D]/55">{d.done ? copy.complete : copy.admitOne}</span>
              <span className="whitespace-nowrap font-poppins text-[14px] font-extrabold tabular-nums leading-none sm:text-[17px]">
                {!d.road ? copy.free : d.done ? fill(copy.lv, { n: d.level }) : <>{fill(copy.lv, { n: d.level })} <span className="text-[#C99A2E]">→</span> {fill(copy.lv, { n: d.target })}</>}
              </span>
              {d.road && <Barcode road={d.road} className="mt-1 hidden h-[18px] w-full sm:block" />}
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
