"use client";

/**
 * /dev/flair: the Season 3 frames, titles and badges prototype for owner approval (plan P0.3). Fixtures only.
 */

import { useState, type ReactNode } from "react";
import { Check, Pin } from "lucide-react";

import { CountryFlag } from "@/components/CountryFlag";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { getTierAccent } from "@/utils/tierVisuals";
import { BadgeMedal, badgeSrc } from "../BadgeMedal";
import {
  PRESTIGE_TITLES,
  RARITY_BG,
  RARITY_LABEL,
  RARITY_TEXT,
  STORE_FRAMES,
  TIERS,
  type StoreFrameDef,
  tierLabel,
  type PlayerTitleValue,
} from "../catalog";
import { MatchFlairCard, ProfileFlairCard, RowFlairAvatar } from "../FlairCards";
import type { FrameRef } from "../FlairFrame";
import { PlayerTitle } from "../PlayerTitle";
import { BADGES, BADGE_BY_ID, FAMILIES, LOOKS, PINS, PLAYERS, STREAK, seasonFrame, wlFrame, type Family, type FixtureBadge, type FixturePlayer } from "./fixtures";
import { HEAD, MotionCtx, Section, SubHead, toBadge, useMotion, useWide } from "./labKit";
import { PaniniSection } from "./panini/PaniniSection";
import { ProfileHeaderMock, VsMock } from "./surfaces";

const BUY = { backgroundColor: "#BA02E8" } as const;
const coins = (n: number) => n.toLocaleString("en");

function Price({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-poppins font-bold tabular-nums text-white", className)}>
      {coins(value)} <CoinIcon size={15} />
    </span>
  );
}

/* ───────────── 1. Store frames ───────────── */

function FrameSpecimen({ frame, title, sub, subClass, idea, right, flag }: { frame: FrameRef; title: string; sub: string; subClass?: string; idea?: string; right?: ReactNode; flag?: string }) {
  const wide = useWide();
  const animate = useMotion();
  const p = PLAYERS.orla;
  return (
    <div className="rounded-[18px] bg-surface-play-card p-3 sm:p-4" data-specimen={title}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2 text-[15px] uppercase text-white" style={HEAD}>
            {flag && <CountryFlag code={flag} className="h-3 w-[18px] shrink-0 rounded-[2px]" />}
            <span className="truncate">{title}</span>
          </div>
          <div className={cn("mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide", subClass ?? "text-white/50")}>{sub}</div>
          {idea && <div className="mt-1 font-poppins text-[11px] leading-snug text-white/55">{idea}</div>}
        </div>
        {right}
      </div>
      <div className="flex items-end justify-between gap-2 sm:justify-start sm:gap-5">
        <ProfileFlairCard frame={frame} tier={p.tier} rpLabel={`${p.rp}RP`} customization={p.look} animate={animate} className="w-[148px] sm:w-[240px]" />
        <MatchFlairCard frame={frame} tier={p.tier} rp={p.rp} name={p.name} title={p.title} badge={toBadge(PINS[0])} customization={p.look} animate={animate} width={wide ? 168 : 118} />
        <div className="flex flex-col items-center gap-1">
          <RowFlairAvatar frame={frame} customization={p.look} />
          <span className="font-poppins text-[9px] font-semibold uppercase text-white/35">44 px</span>
        </div>
      </div>
    </div>
  );
}

const STORE_GROUPS: { group: StoreFrameDef["group"]; head: string }[] = [
  { group: "country", head: "Country stories · one per country we serve, plus World · Rare 3,000 / Epic 5,000 (Epic moves)" },
  { group: "starter", head: "Starter · 600 · generic football" },
  { group: "club", head: "Direction for later · club colours (two colours you pick, no crest) · Common 1,500" },
];

function StoreFramesSection() {
  return (
    <Section
      id="store-frames"
      title="1 · Store frames"
      note="Flat vector, drawn in code. Each country frame tells one football story through its own visual culture: flags, colours and folk motifs only, no crests, logos, mascots or faces. A calm field inside keeps the figure and rank readable; no plate, medallion or stamp. Shown on the profile card, the Quiz Match VS card and the 44 px row avatar (a bolder row drawing). Epic frames move lightly at card size only (sun rays turn, stars twinkle, papel picado flutters, rain falls, a gold glint): transform/opacity layers, paused off screen, still under reduced motion."
    >
      {STORE_GROUPS.map(({ group, head }) => (
        <div key={group} data-frame-group={group}>
          <SubHead>{head}</SubHead>
          <div className="grid gap-3 lg:grid-cols-2">
            {STORE_FRAMES.filter((f) => f.group === group).map((f) => (
              <FrameSpecimen
                key={f.id}
                frame={{ kind: "store", id: f.id }}
                title={f.name}
                flag={f.country}
                sub={`${RARITY_LABEL[f.rarity]}${f.animated ? " · moves" : ""}`}
                subClass={RARITY_TEXT[f.rarity]}
                idea={f.idea}
                right={<Price value={f.price} className="text-[13px]" />}
              />
            ))}
          </div>
        </div>
      ))}
    </Section>
  );
}

/* ───────────── 2. Earned frames ───────────── */

function EarnedFramesSection() {
  const p = PLAYERS.kai;
  return (
    <Section
      id="earned-frames"
      title="2 · Earned frames (stamped)"
      note="Never sold. Every earned frame is flat metal with the honours set no store frame has: a swallowtail stamp plate and a medallion at the tip. Weekend League climbs with laurels (gold / silver / bronze by place); season-end stands on fluted columns under three stars, metal by tier band, the tier's own card showing through the arch. The plate names where and when it was won; rows keep a bold blank plate so earned still reads at 44 px."
    >
      <SubHead>Weekend League podium</SubHead>
      <div className="grid gap-3 lg:grid-cols-2">
        {([1, 2, 3] as const).map((place) => (
          <FrameSpecimen key={place} frame={wlFrame(place)} title={`Weekend League ${["1st", "2nd", "3rd"][place - 1]}`} sub="Earned · stamp from the granted reward" subClass="text-brand-yellow-soft" />
        ))}
      </div>

      <SubHead>Season-end frames · one per tier · stamp “S3 · Quiz Match · tier”</SubHead>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
        {TIERS.map((tier) => (
          <div key={tier} className="flex flex-col items-center gap-2 rounded-[14px] bg-surface-play-card p-2 pb-3" data-season-tier={tier}>
            <ProfileFlairCard frame={seasonFrame(tier)} tier={tier} customization={p.look} className="w-full max-w-[150px]" />
            <div className="flex items-center gap-2">
              <RowFlairAvatar frame={seasonFrame(tier)} customization={p.look} />
              <span className="font-poppins text-[10px] font-bold uppercase leading-tight" style={{ color: getTierAccent(tier) }}>{tierLabel(tier)}</span>
            </div>
          </div>
        ))}
      </div>

      <SubHead>Guess first · 44 px, shuffled, unlabelled: which are earned?</SubHead>
      <div className="mb-2 flex flex-wrap gap-2 rounded-[14px] bg-surface-play-card p-3" data-guess>
        {GUESS.map((f, i) => <RowFlairAvatar key={i} frame={f} customization={LOOKS.green} />)}
      </div>

      <SubHead>At a glance · 44 px rows · bought (top) vs earned (bottom)</SubHead>
      <div className="rounded-[14px] bg-surface-play-card p-3" data-glance>
        <div className="flex flex-wrap gap-2">
          {STORE_FRAMES.filter((f) => f.group !== "club").map((f) => <RowFlairAvatar key={f.id} frame={{ kind: "store", id: f.id }} customization={LOOKS.green} />)}
        </div>
        <div className="my-3 h-px bg-white/[0.08]" />
        <div className="flex flex-wrap gap-2">
          {([1, 2, 3] as const).map((place) => <RowFlairAvatar key={place} frame={wlFrame(place)} customization={LOOKS.green} />)}
          {TIERS.map((tier) => <RowFlairAvatar key={tier} frame={seasonFrame(tier)} customization={LOOKS.green} />)}
        </div>
      </div>
    </Section>
  );
}

const GUESS: FrameRef[] = [
  { kind: "store", id: "frame_spain" }, seasonFrame("Captain"), { kind: "store", id: "frame_brazil" }, wlFrame(2),
  { kind: "store", id: "frame_mexico" }, { kind: "store", id: "frame_chalk" }, seasonFrame("Rotation"), { kind: "store", id: "frame_argentina" },
  wlFrame(1), { kind: "store", id: "frame_world" }, seasonFrame("GOAT"), { kind: "store", id: "frame_turkey" },
];

/* ───────────── 3. Badges ───────────── */

const GRADED: { name: string; art: FixtureBadge["art"]; grades: { grade: "bronze" | "silver" | "gold"; label: string }[] }[] = [
  { name: "Weekend League", art: { glyph: "wl" }, grades: [{ grade: "gold", label: "Champion" }, { grade: "silver", label: "Runner-up" }, { grade: "bronze", label: "Third" }] },
  { name: "Season 1 World Cup", art: { glyph: "worldcup" }, grades: [{ grade: "gold", label: "1st" }, { grade: "silver", label: "2nd" }, { grade: "bronze", label: "3rd" }] },
  { name: "Season board trophy", art: { glyph: "board" }, grades: [{ grade: "gold", label: "No.1" }, { grade: "silver", label: "No.2" }, { grade: "bronze", label: "No.3" }] },
  { name: "Perfect Match", art: { glyph: "perfect" }, grades: [{ grade: "bronze", label: "1" }, { grade: "silver", label: "5" }, { grade: "gold", label: "25" }] },
  { name: "Comeback", art: { glyph: "comeback" }, grades: [{ grade: "bronze", label: "1" }, { grade: "silver", label: "5" }, { grade: "gold", label: "25" }] },
  { name: "Specialist · category", art: { glyph: "specialist" }, grades: [{ grade: "bronze", label: "30 · 60 %" }, { grade: "silver", label: "100 · 70 %" }] },
  { name: "On Fire", art: { glyph: "onfire" }, grades: [{ grade: "bronze", label: "7 days" }, { grade: "silver", label: "30 days" }, { grade: "gold", label: "100 days" }] },
];

function BadgesSection() {
  const wide = useWide();
  const big = wide ? 64 : 52;
  return (
    <Section
      id="badges"
      title="3 · Badges and medals"
      note="Earned only. One flat icon set, drawn in code: bold silhouettes, a single ink outline, 2–3 flat colours and a little wit (a top hat for the hat-trick, a stopwatch with a ball face, a spotless glove). Classics are round stickers, each its own colour. Graded families wear the grade as a flat metal rim plus 1–3 stars, and each family keeps its own silhouette (rosette, star-topped disc, shield, burst, diamond, hexagon, flame) so it still reads at 18 px. Locked: greys with a lock. Match cards carry one tiny badge (16–18 px)."
    >
      <SubHead>Classics (legacy 7)</SubHead>
      <div className="flex flex-wrap gap-4">
        {BADGES.filter((b) => b.family === "classics").map((b) => (
          <div key={b.id} className="flex w-[84px] flex-col items-center gap-1.5 text-center">
            <BadgeMedal art={b.art} grade="single" size={big} label={b.name} />
            <span className="font-poppins text-[10px] font-bold uppercase leading-tight text-white/75">{b.name}</span>
          </div>
        ))}
      </div>

      <SubHead>Graded badges · each grade, locked, tiny</SubHead>
      <div className="grid gap-2 lg:grid-cols-2">
        {GRADED.map((g) => (
          <div key={g.name} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[14px] bg-surface-play-card px-3 py-3" data-graded={g.name}>
            <div className="w-full font-poppins text-[12px] font-bold uppercase text-white sm:w-[120px]">{g.name}</div>
            {g.grades.map((x) => (
              <div key={x.grade} className="flex w-[64px] flex-col items-center gap-1 text-center">
                <BadgeMedal art={g.art} grade={x.grade} size={big - 8} label={`${g.name} ${x.label}`} />
                <span className="font-poppins text-[9px] font-bold uppercase text-white/55">{x.label}</span>
              </div>
            ))}
            <div className="flex w-[52px] flex-col items-center gap-1 text-center">
              <BadgeMedal art={g.art} grade="bronze" size={big - 8} locked label={`${g.name} locked`} />
              <span className="font-poppins text-[9px] font-bold uppercase text-white/60">Locked</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-black/40 py-0.5 pl-0.5 pr-2">
              {[g.grades[g.grades.length - 1], g.grades[0]].map((x, i) => (
                <BadgeMedal key={i} art={g.art} grade={x.grade} size={i ? 18 : 16} tiny />
              ))}
              <span className="font-poppins text-[9px] font-bold uppercase text-white/50">16 · 18</span>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* ───────────── 4. Titles ───────────── */

const PRESTIGE: PlayerTitleValue = { kind: "prestige", text: "Never Over" };

function TitleSurfaces({ title, player }: { title: PlayerTitleValue; player: FixturePlayer }) {
  const animate = useMotion();
  return (
    <div className="flex flex-col gap-4 rounded-[18px] bg-surface-play-card p-4">
      <div className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/45">Earned title · seal by rarity</div>
      <div>
        <div className="mb-1 font-poppins text-[9px] font-bold uppercase text-white/30">Profile header</div>
        <div className="truncate text-[24px] uppercase text-white" style={HEAD}>{player.name}</div>
        <PlayerTitle title={title} size="lg" className="mt-1.5" />
      </div>
      <div className="flex flex-col items-start gap-4 sm:flex-row">
        <div>
          <div className="mb-1 font-poppins text-[9px] font-bold uppercase text-white/30">VS card</div>
          <MatchFlairCard frame={player.frame} tier={player.tier} rp={player.rp} name={player.name} title={title} badge={title.kind === "prestige" ? toBadge(BADGE_BY_ID.comeback) : null} customization={player.look} animate={animate} width={128} />
        </div>
        <div className="w-full min-w-0 sm:flex-1">
          <div className="mb-1 font-poppins text-[9px] font-bold uppercase text-white/30">Leaderboard row</div>
          <div className="flex items-center gap-2 rounded-[10px] bg-black/25 px-2 py-1.5">
            <span className="w-7 text-center font-poppins text-[14px] font-black text-white">#4</span>
            <RowFlairAvatar frame={player.frame} customization={player.look} />
            <div className="min-w-0">
              <div className="truncate font-fun text-[13px] font-black uppercase text-white">{player.name}</div>
              <PlayerTitle title={title} size="sm" className="mt-0.5" />
            </div>
          </div>
          <div className="mb-1 mt-4 font-poppins text-[9px] font-bold uppercase text-white/30">Lobby seat</div>
          <LobbySeat player={{ ...player, title }} ready />
        </div>
      </div>
    </div>
  );
}

function TitlesSection() {
  return (
    <Section
      id="titles"
      title="4 · Titles"
      note="One short line under the name. Titles are earned only (owner 2026-11-30): no title is sold. Each wears a seal in its metal by rarity: bronze, silver, gold, animated gold."
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <TitleSurfaces title={PRESTIGE} player={PLAYERS.kai} />
        <div className="flex flex-col gap-2 rounded-[18px] bg-surface-play-card p-4">
          {(["bronze", "silver", "gold", "animated"] as const).map((seal, i) => (
            <PlayerTitle key={seal} title={{ text: ["Party Starter", "Never Over", "Centurion", "Hall of Famer"][i]!, seal }} size="lg" />
          ))}
        </div>
      </div>

      <SubHead>Prestige titles (from badges)</SubHead>
      <div className="flex flex-wrap gap-2">
        {PRESTIGE_TITLES.map((t) => (
          <span key={t.text} className="inline-flex flex-col gap-1 rounded-[10px] bg-surface-play-card px-3 py-2">
            <PlayerTitle title={{ kind: "prestige", text: t.text }} />
            <span className="font-poppins text-[9px] font-semibold uppercase text-white/35">{t.from}</span>
          </span>
        ))}
      </div>

    </Section>
  );
}

/* ───────────── 5. Mockups ───────────── */

function LeaderboardMock() {
  const wide = useWide();
  const rows: (FixturePlayer & { rank: number; me?: boolean })[] = [
    { ...PLAYERS.branko, rank: 1 },
    { ...PLAYERS.orla, rank: 2 },
    { ...PLAYERS.kai, rank: 3, me: true },
    { ...PLAYERS.tessa, rank: 4 },
    { ...PLAYERS.milo, rank: 5 },
  ];
  return (
    <div className="overflow-hidden rounded-[14px] border-2 border-white/[0.08] bg-surface-play-card" data-mock="leaderboard">
      {rows.map((r) => (
        <div key={r.name} className={cn("relative grid grid-cols-12 items-center gap-2 border-t border-white/[0.05] px-3 py-2 first:border-t-0 sm:gap-4 sm:px-4", r.me && "bg-brand-green/[0.12]")}>
          {r.me && <span className="absolute inset-y-0 left-0 w-1 bg-brand-green-light" aria-hidden />}
          <span className="col-span-2 text-center font-poppins text-[18px] font-black tabular-nums text-white sm:col-span-1 sm:text-[22px]">#{r.rank}</span>
          <div className="col-span-7 flex min-w-0 items-center gap-2 sm:col-span-6 sm:gap-3">
            <RowFlairAvatar frame={r.frame} customization={r.look} width={wide ? 58 : 44} labelled />
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate font-fun text-[13px] font-black uppercase text-white sm:text-[16px]">{r.name}</span>
                {r.me && <span className="shrink-0 rounded-full bg-brand-green-light px-1.5 py-px font-poppins text-[9px] font-black uppercase text-surface-page">You</span>}
              </div>
              {r.title && <PlayerTitle title={r.title} size="sm" className="mt-1" />}
              <div className="mt-1 font-fun text-[9px] font-black uppercase sm:hidden" style={{ color: getTierAccent(r.tier) }}>{tierLabel(r.tier)}</div>
            </div>
          </div>
          <span className="hidden text-center font-fun text-[13px] font-black uppercase sm:col-span-3 sm:block" style={{ color: getTierAccent(r.tier) }}>{tierLabel(r.tier)}</span>
          <span className="col-span-3 text-right font-poppins text-[14px] font-black tabular-nums text-white sm:col-span-2 sm:text-center sm:text-[18px]">{coins(r.rp)}</span>
        </div>
      ))}
    </div>
  );
}

function LobbySeat({ player, ready = false }: { player: FixturePlayer; ready?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-[14px] bg-white/[0.05] px-2.5 py-2" data-lobby-seat={player.name}>
      <RowFlairAvatar frame={player.frame} customization={player.look} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-poppins text-[13px] font-black uppercase text-white">{player.name}</div>
        {player.title && <PlayerTitle title={player.title} size="sm" className="mt-1" />}
        <div className="mt-1 font-poppins text-[10px] font-semibold uppercase" style={{ color: getTierAccent(player.tier) }}>{tierLabel(player.tier)}</div>
      </div>
      <span className={cn("shrink-0 rounded-full px-2 py-1 font-poppins text-[9px] font-black uppercase", ready ? "bg-brand-green/20 text-brand-green-light" : "bg-white/[0.06] text-white/45")}>{ready ? "Ready" : "Joining"}</span>
    </div>
  );
}

function LobbyMock() {
  return (
    <div className="rounded-[20px] bg-surface-play-card p-3 sm:p-4" data-mock="lobby">
      <div className="mb-3 flex items-center justify-between font-poppins text-[11px] font-bold uppercase text-white/50">
        <span>Friends lobby · 3 / 4</span>
        <span className="text-white/35">Bot fills the last seat</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <LobbySeat player={PLAYERS.branko} ready />
        <LobbySeat player={PLAYERS.tessa} ready />
        <LobbySeat player={PLAYERS.milo} />
        <LobbySeat player={PLAYERS.rufus} ready />
      </div>
      <p className="mt-3 font-poppins text-[10px] text-white/40">{PLAYERS.rufus.name} is a computer player: a store frame only, never titles, stamps or medals.</p>
    </div>
  );
}

function StoreMock() {
  const p = PLAYERS.orla;
  const owned = new Set(["frame_chalk", "frame_brazil"]);
  const equipped = "frame_brazil";
  const animate = useMotion();
  return (
    <div data-mock="store">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="text-[18px] uppercase text-white" style={HEAD}>Frames</h3>
        <span className="font-poppins text-[11px] text-white/45">One frame for every game</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {STORE_FRAMES.filter((f) => f.group !== "club").map((f) => {
          const frame: FrameRef = { kind: "store", id: f.id };
          const has = owned.has(f.id);
          return (
            <div key={f.id} className="flex flex-col items-center rounded-[20px] bg-store-card px-3 pb-3 pt-4" data-store-frame={f.id}>
              <div className="flex items-end gap-2">
                <ProfileFlairCard frame={frame} tier={p.tier} customization={p.look} animate={animate} className="w-[104px] sm:w-[120px]" />
                <RowFlairAvatar frame={frame} customization={p.look} />
              </div>
              <div className="mt-3 flex w-full items-center justify-center gap-1.5 text-center text-[14px] uppercase leading-tight text-white" style={HEAD}>
                {f.country && <CountryFlag code={f.country} className="h-2.5 w-[15px] shrink-0 rounded-[2px]" />}
                <span className="truncate">{f.name}</span>
              </div>
              <p className="mt-1 line-clamp-3 text-center font-poppins text-[10px] leading-snug text-white/50">{f.idea}</p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", RARITY_BG[f.rarity])} />
                <span className={cn("font-poppins text-[10px] font-bold uppercase tracking-wide", RARITY_TEXT[f.rarity])}>{RARITY_LABEL[f.rarity]}</span>
              </div>
              <div className="mt-3 w-full">
                {f.id === equipped ? (
                  <div className="flex h-10 items-center justify-center gap-1.5 rounded-[12px] bg-brand-green/15 font-poppins text-[12px] font-bold uppercase text-brand-green-light"><Check className="size-4" />Equipped</div>
                ) : has ? (
                  <button type="button" aria-label={`Equip ${f.name}`} className="h-10 w-full rounded-[12px] border-2 border-brand-green font-poppins text-[12px] font-bold uppercase text-white hover:bg-brand-green/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow">Equip</button>
                ) : (
                  <button type="button" className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[12px] text-[14px] uppercase text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow" style={{ ...HEAD, ...BUY }} aria-label={`Buy ${f.name} for ${coins(f.price)} coins`}>
                    {coins(f.price)} <CoinIcon size={18} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CabinetTile({ b, pinned }: { b: FixtureBadge; pinned: boolean }) {
  const [have, need] = b.progress ?? [0, 0];
  return (
    <div className={cn("relative flex flex-col items-center rounded-[14px] px-2 pb-3 pt-3 text-center", b.earned ? "bg-surface-play-card" : "bg-white/[0.025]")} data-cabinet={b.id}>
      {pinned && <Pin className="absolute right-2 top-2 size-3 text-brand-yellow" aria-label="Pinned" />}
      <BadgeMedal art={b.art} grade={b.grade} size={52} locked={!b.earned} pip={b.earned ? b.pip : undefined} label={b.name} />
      <div className={cn("mt-2 line-clamp-2 min-h-[2.4em] font-poppins text-[11px] font-bold uppercase leading-tight", b.earned ? "text-white" : "text-white/50")}>{b.name}</div>
      <div className="mt-0.5 line-clamp-2 font-poppins text-[9.5px] leading-snug text-white/45">{b.earned ? b.detail ?? (b.grade === "single" ? "Earned" : b.grade[0].toUpperCase() + b.grade.slice(1)) : b.rule}</div>
      {b.progress && (
        <div className="mt-2 w-full">
          <div className="h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${Math.min(100, (have / need) * 100)}%` }} />
          </div>
          <div className="mt-1 font-poppins text-[9px] font-semibold tabular-nums text-white/45">{have} / {need}{b.earned ? " to next" : ""}</div>
        </div>
      )}
    </div>
  );
}

function CabinetMock() {
  const earned = BADGES.filter((b) => b.earned).length;
  const almost = BADGES.filter((b) => b.progress).sort((x, y) => y.progress![0] / y.progress![1] - x.progress![0] / x.progress![1]).slice(0, 3);
  const pinned = new Set(PINS.map((p) => p.id));
  const [filter, setFilter] = useState<Family | "all">("all");
  return (
    <div className="rounded-[20px] bg-surface-page-alt p-3 sm:p-5" data-mock="cabinet">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[18px] uppercase text-white" style={HEAD}>Badge cabinet</h3>
        <span className="font-poppins text-[12px] font-bold tabular-nums text-white/50">{earned} / {BADGES.length}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Badge families">
        {[{ id: "all" as const, label: "All" }, ...FAMILIES].map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn("rounded-full px-3 py-1.5 font-poppins text-[11px] font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow", filter === f.id ? "bg-white text-surface-page" : "bg-white/[0.06] text-white/70 hover:text-white")}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="rounded-[14px] bg-surface-play-card p-3">
          <div className="mb-2 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">Almost there</div>
          <div className="flex flex-col gap-2">
            {almost.map((b) => (
              <div key={b.id} className="flex items-center gap-2.5">
                <BadgeMedal art={b.art} grade={b.earned ? (b.grade === "bronze" ? "silver" : "gold") : b.grade} size={30} locked={!b.earned} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-poppins text-[11px] font-bold uppercase text-white/85">{b.name}</div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-yellow" style={{ width: `${(b.progress![0] / b.progress![1]) * 100}%` }} /></div>
                </div>
                <span className="font-poppins text-[10px] font-bold tabular-nums text-white/50">{b.progress![0]}/{b.progress![1]}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2 sm:flex-col">
          <div className="flex-1 rounded-[14px] bg-surface-play-card px-4 py-3">
            <div className="font-poppins text-[10px] font-bold uppercase text-white/45">Current streak</div>
            <div className="mt-1 font-poppins text-[22px] font-black tabular-nums text-brand-orange">{STREAK.current}<span className="ml-1 text-[11px] text-white/45">days</span></div>
          </div>
          <div className="flex-1 rounded-[14px] bg-surface-play-card px-4 py-3">
            <div className="font-poppins text-[10px] font-bold uppercase text-white/45">Best streak</div>
            <div className="mt-1 font-poppins text-[22px] font-black tabular-nums text-white">{STREAK.best}<span className="ml-1 text-[11px] text-white/45">days</span></div>
          </div>
        </div>
      </div>
      <div className="mt-1 font-poppins text-[10px] text-white/35">Streak = days you finished a daily.</div>
      {FAMILIES.filter((f) => filter === "all" || filter === f.id).map((f) => {
        const list = BADGES.filter((b) => b.family === f.id);
        if (!list.length) return null;
        return (
          <div key={f.id} className="mt-5">
            <div className="mb-2 flex items-center gap-2 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">
              {f.label}<span className="text-white/30">{list.filter((b) => b.earned).length}/{list.length}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
              {list.map((b) => <CabinetTile key={b.id} b={b} pinned={pinned.has(b.id)} />)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MockupsSection() {
  return (
    <Section id="mockups" title="5 · In place" note="The pieces on the real surfaces: profile header, leaderboard rows, Quiz Match VS, a lobby, the store and the badge cabinet.">
      <div className="flex flex-col gap-8">
        <div data-section="mock-profile"><SubHead>Profile header · frame, title, 3 pinned badges</SubHead><ProfileHeaderMock /></div>
        <div data-section="mock-leaderboard"><SubHead>Leaderboard rows · frame + small title</SubHead><LeaderboardMock /></div>
        <div data-section="mock-vs"><SubHead>Quiz Match VS</SubHead><VsMock /></div>
        <div data-section="mock-lobby"><SubHead>Lobby seats</SubHead><LobbyMock /></div>
        <div data-section="mock-store"><SubHead>Store · frames and title packs</SubHead><StoreMock /></div>
        <div data-section="mock-cabinet"><SubHead>Badge cabinet</SubHead><CabinetMock /></div>
      </div>
    </Section>
  );
}

/* ───────────── 6. Concepts (not in the store) ───────────── */

const FRAME_CONCEPTS = [
  { file: "frame-laurel", name: "Golden Laurel", why: "Beautiful, but laurels are the Weekend League honours mark. Selling them would blur bought vs earned." },
  { file: "frame-carnival", name: "Samba Carnival", why: "Joyful; strong alternate for Rare. Lost to Street Cage on silhouette at 44 px (the top gets busy)." },
  { file: "frame-lions-v2", name: "Lion Guardians", why: "Majestic Legendary alternate. Lost to Jade Dragon, which is the more memorable single idea." },
  { file: "frame-var", name: "VAR Broadcast", why: "Reads as app UI, not a trophy; the console sat in the rank-text zone." },
  { file: "frame-chrome", name: "Chrome Derby", why: "Red/blue derby idea is good, but the fin details read like letters and it looks generic esports." },
  { file: "frame-confetti", name: "Champions' Confetti", why: "Weakest silhouette; celebration belongs to earned frames." },
  { file: "frame-goldenball-v1", name: "Golden Ball v1", why: "Not spectacular enough for 8,000 and the ball covered the RP line. Regenerated as the store version." },
  { file: "frame-lions-v1", name: "Lion Guardians v1", why: "The crest shield sat in the rank-text zone. Regenerated (v2, above)." },
] as const;

const BADGE_CONCEPTS = [
  { file: "badge-comeback-v1", name: "Comeback v1", why: "The arrow read as a tick, too close to Perfect Match. Replaced by the U-turn ball." },
  { file: "badge-trophy-collector-alt-cup", name: "Trophy Collector alt", why: "One big cup: too close to the Weekend League medal." },
  { file: "badge-trophy-collector-alt-cabinet", name: "Trophy Collector alt", why: "Display cabinet: fine at 40 px, mush at 18 px." },
] as const;

const PREV_FRAMES = [
  ["leather", "Old Leather"], ["tactics", "Tactics Board"], ["retro", "Retro Sticker"], ["turf", "Hallowed Turf"],
  ["floodlit", "Floodlights"], ["scarves", "Terrace Scarves"], ["winter", "Winter Derby"], ["cage", "Street Cage"],
  ["ultras", "Ultras"], ["galaxy", "Galaxy Night"], ["golden_ball", "Golden Ball"], ["dragon", "Jade Dragon"],
] as const;
const PREV_EARNED = [["wl-1", "WL 1st"], ["wl-2", "WL 2nd"], ["season-gold", "Season gold"], ["season-bronze", "Season bronze"]] as const;
const PREV_BADGES: FixtureBadge["art"][] = [
  { classic: "debut_match" }, { classic: "hat_trick_hero" }, { classic: "lightning_counter" }, { classic: "clean_sheet" }, { classic: "winning_streak" },
  { classic: "multiplayer_master" }, { classic: "trophy_collector" }, { glyph: "wl" }, { glyph: "worldcup" }, { glyph: "board" }, { glyph: "perfect" },
  { glyph: "comeback" }, { glyph: "specialist" }, { glyph: "onfire" },
];

/** The previous (generated, realistic) round, side by side with nothing: for comparison only. */
function PreviousRound() {
  return (
    <div data-concepts="previous-round">
      <SubHead>Previous round · generated art (3zzt) · replaced by the flat set above</SubHead>
      <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {[...PREV_FRAMES.map(([f, n]) => [`frames/${f}-card`, n] as const), ...PREV_EARNED.map(([f, n]) => [`earned/${f}-card`, n] as const)].map(([file, name]) => (
          <figure key={file} className="flex shrink-0 flex-col items-center gap-1 rounded-[12px] bg-surface-play-card p-2" data-prev={file}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local concept art */}
            <img src={`/assets/flair/${file}.webp`} alt={`${name}, previous round`} loading="lazy" className="aspect-[200/320] w-[84px]" />
            <figcaption className="font-poppins text-[9px] font-bold uppercase text-white/45">{name}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2 rounded-[12px] bg-surface-play-card p-3">
        {PREV_BADGES.map((art, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- local concept art
          <img key={i} src={badgeSrc(art, "silver", false)} alt="" loading="lazy" className="size-11" />
        ))}
      </div>
    </div>
  );
}

function ConceptsSection() {
  return (
    <Section
      id="concepts"
      title="6 · Concepts not chosen"
      note="The previous generated round, then older alternates, so you can compare or pull one back in. Everything here is original art: no real crests, trophies, marks or text."
    >
      <PreviousRound />
      <SubHead>Older alternates</SubHead>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-concepts="frames">
        {FRAME_CONCEPTS.map((c) => (
          <figure key={c.file} className="flex flex-col items-center rounded-[16px] bg-surface-play-card p-3 text-center" data-concept={c.file}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local concept art */}
            <img src={`/assets/flair/concepts/${c.file}.webp`} alt={`${c.name} concept`} loading="lazy" className="aspect-[200/320] w-[120px] sm:w-[140px]" />
            <figcaption className="mt-2">
              <div className="text-[13px] uppercase text-white" style={HEAD}>{c.name}</div>
              <p className="mt-1 font-poppins text-[11px] leading-snug text-white/50">{c.why}</p>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3" data-concepts="badges">
        {BADGE_CONCEPTS.map((c) => (
          <figure key={c.file} className="flex items-center gap-3 rounded-[16px] bg-surface-play-card p-3" data-concept={c.file}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local concept art */}
            <img src={`/assets/flair/concepts/${c.file}.webp`} alt={`${c.name} concept`} loading="lazy" className="size-14 shrink-0" />
            <figcaption>
              <div className="text-[13px] uppercase text-white" style={HEAD}>{c.name}</div>
              <p className="mt-1 font-poppins text-[11px] leading-snug text-white/50">{c.why}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

/* ───────────── Page ───────────── */

const NAV = [
  ["store-frames", "Store frames"],
  ["earned-frames", "Earned"],
  ["badges", "Badges"],
  ["titles", "Titles"],
  ["mockups", "In place"],
  ["concepts", "Concepts"],
  ["panini", "Shmanini stickers"],
] as const;

export function FlairLab() {
  const [motion, setMotion] = useState(true);
  return (
    <MotionCtx.Provider value={motion}>
      <div className="min-h-dvh overflow-x-clip bg-surface-page text-white">
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-surface-page/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 shrink-0">
              <div className="text-[14px] uppercase text-white sm:text-[16px]" style={HEAD}>Season 3 flair</div>
              <div className="font-poppins text-[10px] font-semibold uppercase text-white/40">Prototype · fixtures</div>
            </div>
            <nav className="-my-1 flex min-w-0 flex-1 gap-1 overflow-x-auto py-1 [scrollbar-width:none]">
              {NAV.map(([id, label]) => (
                <a key={id} href={`#${id}`} className="shrink-0 rounded-full bg-white/[0.06] px-2.5 py-1 font-poppins text-[11px] font-bold uppercase text-white/65 hover:text-white">{label}</a>
              ))}
            </nav>
            <button
              type="button"
              onClick={() => setMotion((v) => !v)}
              aria-pressed={motion}
              className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 font-poppins text-[11px] font-bold uppercase text-white/70 hover:text-white"
            >
              Motion {motion ? "on" : "off"}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1200px] px-4 pb-24">
          <StoreFramesSection />
          <EarnedFramesSection />
          <BadgesSection />
          <TitlesSection />
          <MockupsSection />
          <ConceptsSection />
          <PaniniSection />
        </main>
      </div>
    </MotionCtx.Provider>
  );
}

