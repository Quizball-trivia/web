"use client";

import { Bell, CalendarDays, Flame, Gamepad2, Settings, ShoppingBag, Trophy, Users } from "lucide-react";

import { AppLogo } from "@/components/AppLogo";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { AppShellPageChrome } from "@/components/layout/app-shell/AppShellPageChrome";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { ME } from "@/features/leaderboard/preview/fixtures";
import { cn } from "@/lib/utils";
import { COINS, DAILIES_DONE, DAILY_COINS, GAMES, STREAK } from "../fixtures";
import { poppins } from "../parts";
import { PROTO_AVATAR, PROTO_TIER } from "./CurrentProfile";

export type Page = "play" | "game" | "tables" | "events" | "social" | "store" | "profile";

const NAV: { id: Page; label: string; Icon: typeof Gamepad2 }[] = [
  { id: "play", label: "Play", Icon: Gamepad2 },
  { id: "tables", label: "Tables", Icon: Trophy },
  { id: "events", label: "Events", Icon: CalendarDays },
  { id: "social", label: "Social", Icon: Users },
  { id: "store", label: "Store", Icon: ShoppingBag },
];

/** Header profile: avatar in its rank frame + name. */
function ProfileChip({ onClick, active }: { onClick: () => void; active?: boolean }) {
  return (
    <button type="button" aria-label={`Profile · ${ME.username}`} onClick={onClick} className={cn("flex min-w-0 items-center gap-2 rounded-full py-0.5 pl-0.5 pr-2 transition-colors lg:gap-2.5 lg:pr-3", active ? "bg-line/50" : "hover:bg-line/30")}>
      <TierFrameAvatar tier={PROTO_TIER} avatarCustomization={PROTO_AVATAR} avatarFallback="avatar-2" countryCode={ME.country} size="sm" />
      <span className="min-w-0 text-left max-[410px]:hidden">
        <span className="block max-w-[8.5rem] truncate text-sm font-black text-white">{ME.username}</span>
        <span className="block font-poppins text-xs font-bold text-white/50">Level 34</span>
      </span>
    </button>
  );
}

function CoinPill() {
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-full bg-brand-yellow pl-1 pr-3 text-sm tabular-nums text-black" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700 }}>
      <CoinIcon size={22} />{COINS.toLocaleString()}
    </span>
  );
}

function BellButton() {
  return (
    <span className="relative flex size-9 items-center justify-center rounded-full bg-line/50 text-white/70">
      <Bell className="size-[18px]" />
      <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-brand-red ring-2 ring-surface-page" />
    </span>
  );
}

/** Today's progress, shown in the sidebar on desktop. */
function TodayPanel() {
  const pct = Math.round((DAILIES_DONE / GAMES.length) * 100);
  return (
    <div className="rounded-xl bg-line/30 p-3">
      <div className="flex items-center justify-between">
        <span className="font-poppins text-xs font-black text-white/70">Today</span>
        <span className="font-mono text-xs text-brand-yellow">07:12:40</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Flame className="size-6 shrink-0 fill-brand-orange text-brand-orange" />
        <span className="text-xl leading-none text-white" style={poppins}>{STREAK.current}</span>
        <span className="font-poppins text-xs font-bold leading-tight text-white/70">day<br />streak</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line/50"><div className="h-full rounded-full bg-brand-green" style={{ width: `${pct}%` }} /></div>
      <div className="mt-1.5 flex justify-between font-poppins text-xs font-bold text-white/70">
        <span>{DAILIES_DONE}/{GAMES.length} dailies</span>
        <span className="inline-flex items-center gap-0.5 text-white/70"><CoinIcon size={10} />{(GAMES.length - DAILIES_DONE) * DAILY_COINS} left</span>
      </div>
    </div>
  );
}

export function Shell({ page, go, children }: { page: Page; go: (p: Page) => void; children: React.ReactNode }) {
  const active = page === "game" ? "play" : page;
  return (
    <div className="relative min-h-dvh font-fun text-white">
      <AppShellPageChrome />
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col bg-black px-4 py-6 lg:flex">
        <button type="button" onClick={() => go("play")} className="mx-auto mb-7 transition-opacity hover:opacity-80" aria-label="Play"><AppLogo size="lg" /></button>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ id, label, Icon }) => {
            const on = id === active;
            return (
              <button key={id} type="button" onClick={() => go(id)} aria-current={on ? "page" : undefined}
                className={cn("group flex h-11 items-center gap-3 rounded-xl px-3 text-base transition-colors", on ? "bg-line/50 text-white" : "text-white/70 hover:bg-line/30 hover:text-white")} style={poppins}>
                <Icon className={cn("size-5", on ? "text-brand-green-light" : "text-white/50 group-hover:text-white/70")} strokeWidth={on ? 2.5 : 2} />
                {label}
                {id === "social" && !on && <span className="ml-auto rounded-full bg-brand-red px-1.5 text-xs leading-4 text-play-ink">2</span>}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto space-y-3">
          <TodayPanel />
          <button type="button" className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-white/50 hover:bg-line/30 hover:text-white" style={poppins}>
            <Settings className="size-[18px]" />Settings
          </button>
        </div>
      </aside>

      <div className="relative z-10 lg:pl-[232px]">
        {/* desktop top bar */}
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-end gap-2.5 border-b border-line bg-surface-page/85 px-6 backdrop-blur-md lg:flex">
          <CoinPill />
          <BellButton />
          <span className="mx-1 h-6 w-px bg-line/50" />
          <ProfileChip onClick={() => go("profile")} active={active === "profile"} />
        </header>

        {/* phone top bar */}
        <header className="flex items-center justify-between gap-2 px-4 pb-1 pt-3 lg:hidden">
          <ProfileChip onClick={() => go("profile")} active={active === "profile"} />
          <div className="flex shrink-0 items-center gap-1.5">
            <span id="qb-mobile-friends" />
            <CoinPill />
            <BellButton />
          </div>
        </header>

        <main className="pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-10">{children}</main>
      </div>

      {/* phone bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-black/90 backdrop-blur-md lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto flex max-w-lg items-stretch px-2">
          {NAV.map(({ id, label, Icon }) => {
            const on = id === active;
            return (
              <button key={id} type="button" onClick={() => go(id)} aria-current={on ? "page" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-1 pb-2 pt-2.5">
                <span className={cn("absolute top-0 h-[3px] w-8 rounded-b-full transition-colors", on ? "bg-white text-black" : "bg-transparent")} />
                <span className="relative">
                  <Icon className={cn("size-[22px]", on ? "text-white" : "text-white/50")} strokeWidth={on ? 2.5 : 2} />
                  {id === "social" && !on && <span className="absolute -right-2 -top-1 rounded-full bg-brand-red px-1 text-xs leading-[14px] text-play-ink" style={poppins}>2</span>}
                </span>
                <span className={cn("max-w-full truncate font-poppins text-xs font-bold", on ? "text-white" : "text-white/50")}>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
