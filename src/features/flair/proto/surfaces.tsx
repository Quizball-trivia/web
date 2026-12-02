"use client";

import type { ReactNode } from "react";
import { Pin } from "lucide-react";

import { CountryFlag } from "@/components/CountryFlag";
import { cn } from "@/lib/utils";
import { getTierAccent } from "@/utils/tierVisuals";
import { BadgeMedal } from "../BadgeMedal";
import { tierLabel } from "../catalog";
import { MatchFlairCard, ProfileFlairCard } from "../FlairCards";
import { PlayerTitle } from "../PlayerTitle";
import { PINS, PLAYERS } from "./fixtures";
import { HEAD, toBadge, useMotion, useWide } from "./labKit";

/** Profile header. `aside` sits beside the pins (the Panini featured sticker); `footer` runs under the whole header. */
export function ProfileHeaderMock({ aside, footer }: { aside?: ReactNode; footer?: ReactNode } = {}) {
  const p = PLAYERS.kai;
  const wide = useWide();
  const animate = useMotion();
  return (
    <div className="rounded-[20px] bg-surface-play-card p-4 sm:p-6" data-mock="profile">
      <div className={cn("flex gap-5", wide ? "items-center" : "flex-col items-center text-center")}>
        <ProfileFlairCard frame={p.frame} tier={p.tier} rpLabel={`${p.rp}RP`} caption="Best rank" customization={p.look} animate={animate} className="w-[168px] sm:w-[220px]" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[26px] uppercase leading-none text-white sm:text-[40px]" style={HEAD}>{p.name}</h1>
          <PlayerTitle title={p.title} size="lg" className="mt-2.5" />
          <div className={cn("mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-poppins text-[12px] font-semibold text-white/55", !wide && "justify-center")}>
            <span className="inline-flex items-center gap-1.5"><CountryFlag code={p.country} className="h-3 w-[18px] rounded-[2px]" />Portugal</span>
            <span>Level 34</span>
            <span style={{ color: getTierAccent(p.tier) }}>{tierLabel(p.tier)} in Quiz Match</span>
          </div>
          <div className={cn("mt-4 flex gap-2", !wide && "justify-center")} data-pins>
            {PINS.map((b, i) => (
              <div key={b.id} className="flex w-[92px] flex-col items-center gap-1.5 rounded-[12px] bg-white/[0.04] px-1 pb-2 pt-2.5 text-center sm:w-[104px]">
                <BadgeMedal art={b.art} grade={b.grade} size={44} pip={b.pip} label={b.name} />
                <span className="line-clamp-2 font-poppins text-[10px] font-bold uppercase leading-tight text-white/80">{b.name}</span>
                {i === 0 && <span className="inline-flex items-center gap-0.5 font-poppins text-[8px] font-bold uppercase text-white/40"><Pin className="size-2.5" />On match cards</span>}
              </div>
            ))}
          </div>
        </div>
        {aside}
      </div>
      {footer}
    </div>
  );
}

/** Quiz Match VS. `overlays` are drawn over each card's top-right corner (the small featured sticker, step 2). */
export function VsMock({ overlays, caption }: { overlays?: [ReactNode, ReactNode]; caption?: ReactNode } = {}) {
  const wide = useWide();
  const animate = useMotion();
  const w = wide ? 200 : 150;
  const a = PLAYERS.orla;
  const b = PLAYERS.kai;
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-surface-page-alt px-2 py-6 sm:py-8" data-mock="vs">
      <div className="flex items-center justify-center gap-1 sm:gap-6">
        <div className="relative">
          <MatchFlairCard frame={a.frame} tier={a.tier} rp={a.rp} name={a.name} title={a.title} customization={a.look} animate={animate} width={w} />
          {overlays?.[0]}
        </div>
        <span className="shrink-0 text-[22px] italic text-brand-yellow sm:text-[36px]" style={{ ...HEAD, fontWeight: 900 }}>VS</span>
        <div className="relative">
          <MatchFlairCard frame={b.frame} tier={b.tier} rp={b.rp} name={b.name} title={b.title} badge={toBadge(PINS[0])} customization={b.look} mirror animate={animate} width={w} />
          {overlays?.[1]}
        </div>
      </div>
      <p className="mt-4 text-center font-poppins text-[11px] text-white/45">
        {caption ?? "Left: store frame, no badge pinned. Right: stamped season frame + earned title + pin 1."}
      </p>
    </div>
  );
}
