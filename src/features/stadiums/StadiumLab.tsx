"use client";

/**
 * /dev/stadiums: the "home ground" cosmetic, for the owner to react to. The gallery, then the ground on its surfaces
 * (Quiz Match VS backdrop, profile, the live 3D Quiz Match stadium). Fixture players only; tiers and prices follow
 * the rarity doc.
 */

import { useState, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";

import { AvatarPreview } from "@/components/AvatarPreview";
import { CountryFlag } from "@/components/CountryFlag";
import { RARITY_DOT, RarityDot } from "@/features/store/rarity";
import { MatchFlairCard, ProfileFlairCard } from "@/features/flair/FlairCards";
import { PlayerTitle } from "@/features/flair/PlayerTitle";
import { PLAYERS } from "@/features/flair/proto/fixtures";
import { HEAD, MotionCtx, Section, SubHead, useAnimate, useReducedMotion, useWide } from "@/features/flair/proto/labKit";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { StadiumArt } from "./art/StadiumArt";
import { StadiumPicture } from "./StadiumPicture";
import { STADIUMS, STADIUM_BY_ID, type StadiumDef } from "./catalog";
import type { StadiumId } from "./art/scenes";
import { Stadium3DPreview, type PreviewView } from "./Stadium3DPreview";
import { detailForTier } from "./themes";
import { useMatchTimeOfDay, type TimeOfDay } from "@/features/stadium/timeOfDay";
import { useInitialTier } from "@/features/stage/stageQuality";
import type { ThemeDetail } from "@/features/stadium/theme";

const BUY = { backgroundColor: "#BA02E8" } as const;
const coins = (n: number) => n.toLocaleString("en");

function Toggle({ on, onChange, children, label }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 font-poppins text-[12px] font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow",
        on ? "border-brand-yellow bg-brand-yellow/10 text-brand-yellow" : "border-white/15 text-white/60",
      )}
    >
      {children}
    </button>
  );
}

function Rarity({ s }: { s: StadiumDef }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <RarityDot rarity={s.rarity} inline />
      <span className="font-poppins text-[10px] font-bold uppercase tracking-wide" style={{ color: s.rarity === "starter" ? undefined : RARITY_DOT[s.rarity] }}>{s.rarity}</span>
    </span>
  );
}

function Chooser({ value, onChange }: { value: StadiumId; onChange: (id: StadiumId) => void }) {
  return (
    <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="radiogroup" aria-label="Stadium">
      {STADIUMS.filter((s): s is StadiumDef & { id: StadiumId } => s.id !== "road").map((s) => (
        <button
          key={s.id}
          type="button"
          role="radio"
          aria-checked={s.id === value}
          onClick={() => onChange(s.id)}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1.5 font-poppins text-[11px] font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow",
            s.id === value ? "border-white bg-white text-surface-page" : "border-white/15 text-white/60 hover:text-white",
          )}
        >
          {s.name}
        </button>
      ))}
    </div>
  );
}

/** "Label: Auto · A · B": Auto (null) shows what it resolved to; without `auto` there is no Auto chip. */
function ChipLine<T extends string>({ label, value, options, onPick, auto }: { label: string; value: T | null; options: [T, string][]; onPick: (v: T | null) => void; auto?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={label}>
      <span className="w-[72px] font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">{label}</span>
      {auto !== undefined && (
        <Toggle on={value === null} onChange={() => onPick(null)} label={`${label} auto`}>
          Auto{value === null ? ` · ${auto}` : ""}
        </Toggle>
      )}
      {options.map(([v, text]) => (
        <Toggle key={v} on={value === v} onChange={() => onPick(v)} label={`${label} ${text}`}>
          {text}
        </Toggle>
      ))}
    </div>
  );
}

/* ───────── 1. Gallery ───────── */

function StadiumCard({ s, night }: { s: StadiumDef; night: boolean }) {
  const animate = useAnimate();
  return (
    <div className="flex flex-col overflow-hidden rounded-[18px] bg-surface-play-card" data-stadium-card={s.id}>
      <div className="relative aspect-[400/240] overflow-hidden">
        <StadiumPicture id={s.id} night={night} animate={animate} title={`${s.name} illustration`} />
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-center gap-2 text-[15px] uppercase text-white" style={HEAD}>
          {s.country && <CountryFlag code={s.country} className="h-3 w-[18px] shrink-0 rounded-[2px]" />}
          <span className="truncate">{s.name}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <Rarity s={s} />
          {s.showpiece && <span className="rounded-full bg-brand-yellow/15 px-2 py-0.5 font-poppins text-[9px] font-bold uppercase text-brand-yellow">Season showpiece</span>}
          {s.extra && <span className="rounded-full bg-white/[0.08] px-2 py-0.5 font-poppins text-[9px] font-bold uppercase text-white/55">Extra · not in the rarity list</span>}
        </div>
        <p className="mt-1.5 font-poppins text-[11px] leading-snug text-white/55">{s.story}</p>
        <div className="mt-auto pt-3">
          {s.price === null ? (
            <div className="flex min-h-10 items-center justify-center rounded-[12px] bg-white/[0.06] px-3 text-center font-poppins text-[11px] font-bold uppercase leading-tight text-brand-yellow">{s.earn}</div>
          ) : (
            <button type="button" className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[12px] text-[14px] uppercase text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow" style={{ ...HEAD, ...BUY }} aria-label={`Buy ${s.name} for ${coins(s.price)} coins`}>
              {coins(s.price)} <CoinIcon size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────── 2. Quiz Match VS ───────── */

function VsBackdrop({ id, night }: { id: StadiumId; night: boolean }) {
  const wide = useWide();
  const animate = useAnimate();
  const s = STADIUM_BY_ID[id];
  const w = wide ? 200 : 140;
  const a = PLAYERS.orla;
  const b = PLAYERS.kai;
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-surface-page-alt" data-mock="vs-stadium">
      {/* The ground sits high so its roofline shows above the cards; the cards stand on its forecourt. */}
      <StadiumArt id={id} night={night} animate={animate} align="xMidYMin" className={wide ? "h-[78%]" : "h-[46%]"} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(7,16,19,0.35) 0%, rgba(7,16,19,0) 22%, rgba(7,16,19,0.1) 55%, rgba(7,16,19,0.88) 100%)" }} />
      <div className={cn("relative px-2 pb-5 pt-4 sm:pb-8 sm:pt-6", wide ? "min-h-[560px]" : "min-h-[440px]", "flex flex-col")}>
        <div className="mb-3 flex justify-center sm:mb-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/85 sm:text-[11px]">
            {s.country && <CountryFlag code={s.country} className="h-2.5 w-[15px] rounded-[2px]" />}
            Home stadium · {s.name}
          </span>
        </div>
        <div className="mt-auto flex items-center justify-center gap-1 sm:gap-8">
          <MatchFlairCard frame={a.frame} tier={a.tier} rp={a.rp} name={a.name} title={a.title} customization={a.look} animate={animate} width={w} />
          <span className="shrink-0 text-[22px] italic text-brand-yellow sm:text-[40px]" style={{ ...HEAD, fontWeight: 900, textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}>VS</span>
          <MatchFlairCard frame={b.frame} tier={b.tier} rp={b.rp} name={b.name} title={b.title} customization={b.look} mirror animate={animate} width={w} />
        </div>
        <p className="mt-4 text-center font-poppins text-[11px] text-white/70">ORLA_VANCE is at home: her stadium fills the screen behind both cards.</p>
      </div>
    </div>
  );
}

/* ───────── 3. Profile ───────── */

function ProfileBackdrop({ id, night }: { id: StadiumId; night: boolean }) {
  const wide = useWide();
  const animate = useAnimate();
  const p = PLAYERS.orla;
  const s = STADIUM_BY_ID[id];
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-surface-play-card" data-mock="profile-stadium">
      <StadiumArt id={id} night={night} animate={animate} align={wide ? "xMidYMax" : "xMidYMin"} className={wide ? "left-[30%] w-[70%]" : ""} />
      <div className="absolute inset-0" style={{ background: wide ? "linear-gradient(90deg, rgba(19,35,43,0.96) 0%, rgba(19,35,43,0.85) 32%, rgba(19,35,43,0.1) 62%, rgba(19,35,43,0.2) 100%)" : "linear-gradient(180deg, rgba(19,35,43,0.1) 0%, rgba(19,35,43,0.35) 32%, rgba(19,35,43,0.97) 56%)" }} />
      <div className={cn("relative flex gap-5 p-4 sm:p-6", wide ? "items-center" : "flex-col items-center pt-20 text-center")}>
        <ProfileFlairCard frame={p.frame} tier={p.tier} rpLabel={`${p.rp}RP`} customization={p.look} animate={animate} className="w-[150px] sm:w-[200px]" />
        <div className="min-w-0">
          <h3 className="truncate text-[26px] uppercase leading-none text-white sm:text-[40px]" style={HEAD}>{p.name}</h3>
          {p.title && <PlayerTitle title={p.title} size="lg" className="mt-2.5" />}
          <div className={cn("mt-3 inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 font-poppins text-[11px] font-bold uppercase text-white/85", !wide && "mx-auto")}>
            {s.country && <CountryFlag code={s.country} className="h-2.5 w-[15px] rounded-[2px]" />}
            Home · {s.name}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The figure standing in front of the ground: a frameless "home" card (share card / profile hero option). */
function HomeCard({ id, night, width }: { id: StadiumId; night: boolean; width: number }) {
  const animate = useAnimate();
  const p = PLAYERS.kai;
  const s = STADIUM_BY_ID[id];
  return (
    <div className="relative shrink-0 overflow-hidden rounded-[18px] bg-surface-page-alt" style={{ width, height: Math.round(width * 1.45) }} data-mock="home-card">
      <StadiumArt id={id} night={night} animate={animate} align="xMidYMax" className="-left-[45%] h-[62%] w-[190%]" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(7,16,19,0) 45%, rgba(7,16,19,0.9) 86%)" }} />
      <div className="absolute left-1/2 top-[25%] w-[42%] -translate-x-1/2">
        <AvatarPreview customization={p.look} width="100%" fullBody />
      </div>
      <div className="absolute inset-x-0 bottom-[4%] flex flex-col items-center text-center">
        <span className="font-poppins text-[13px] font-black uppercase text-white" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}>{p.name}</span>
        <span className="mt-1 font-poppins text-[9px] font-bold uppercase tracking-wide text-white/65">Home · {s.name}</span>
      </div>
    </div>
  );
}

/* ───────── Page ───────── */

export function StadiumLab() {
  const [night, setNight] = useState(true);
  const [motion, setMotion] = useState(true);
  const [vsId, setVsId] = useState<StadiumId>("madrid");
  const [profileId, setProfileId] = useState<StadiumId>("tbilisi");
  const [stageId, setStageId] = useState<StadiumId>("london");
  const [detailPick, setDetailPick] = useState<ThemeDetail | null>(null);
  const [timePick, setTimePick] = useState<TimeOfDay | null>(null);
  const autoTime = useMatchTimeOfDay();
  const autoDetail = detailForTier(useInitialTier());
  const [view, setView] = useState<PreviewView>("outside");
  const reduced = useReducedMotion();
  return (
    <MotionCtx.Provider value={motion}>
      <main className="min-h-dvh bg-surface-page px-4 pb-24 pt-6 text-white sm:px-8">
        <div className="mx-auto max-w-[1280px]">
          <header className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center justify-between gap-3 bg-surface-page/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
            <div>
              <h1 className="text-[20px] uppercase sm:text-[26px]" style={HEAD}>Stadiums</h1>
              <p className="mt-1 font-poppins text-[11px] text-white/50">Home stadium prototype · flat vector · fixtures only</p>
            </div>
            <div className="flex gap-2">
              <Toggle on={night} onChange={setNight} label="Night">{night ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}{night ? "Night" : "Day"}</Toggle>
              <Toggle on={motion} onChange={setMotion} label="Motion">Motion</Toggle>
            </div>
          </header>

          <Section id="gallery" title="1 · The stadiums" note="Eighteen stadiums, drawn from the architecture of real stadiums and named by city and feature only: no club, sponsor or stadium names, no crests or lettering. Names, tiers and prices follow the rarity doc (ITEM-RARITY-AND-EARNING §4.2); three extras are marked. The free default, Quizball Park, is today's 3D ground and isn't drawn here. At night the windows light up and a floodlight haze hangs over the bowl. The haze is the only thing that moves: it breathes slowly and stops under reduced motion.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {STADIUMS.map((s) => <StadiumCard key={s.id} s={s} night={night} />)}
            </div>
          </Section>

          <Section id="vs" title="2 · Quiz Match VS" note="The home player's stadium is the backdrop for the VS screen. A dark scrim at the top and bottom keeps the cards in front and the building recognisable behind.">
            <Chooser value={vsId} onChange={setVsId} />
            <VsBackdrop id={vsId} night={night} />
          </Section>

          <Section id="profile" title="3 · Profile" note="Option A: the stadium behind the profile header (the frame card stays as it is). Option B: a frameless home card with the figure standing in front of the stadium, for a share card or the profile hero.">
            <Chooser value={profileId} onChange={setProfileId} />
            <SubHead>A · Profile header</SubHead>
            <ProfileBackdrop id={profileId} night={night} />
            <SubHead>B · Home card</SubHead>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {(["tbilisi", "london", "buenosaires", "munich"] as StadiumId[]).map((id) => <HomeCard key={id} id={id === "tbilisi" ? profileId : id} night={night} width={168} />)}
            </div>
          </Section>

          <Section id="stage" title="4 · Quiz Match 3D stadium (live)" note="The real Quiz Match stadium dressed as the chosen one: seat colours, stand shape (one, two or three tiers, a steep wall, an open end), the roof (ring, closed, membrane, wave, one-side canopy), the outer skin, the floodlights and the signature pieces. Built once per ground, nothing extra per frame. Graphics: Low = colours only, Medium = + stands and roof, High = + signature pieces (players get Auto, picked per device). Time: Auto follows the player's own clock (day, dusk, night). Without a home stadium the match looks exactly as today.">
            <Chooser value={stageId} onChange={setStageId} />
            <div className="mb-3 flex flex-col gap-2">
              <ChipLine label="Time" value={timePick} auto={autoTime} options={[["day", "Day"], ["dusk", "Dusk"], ["night", "Night"]]} onPick={setTimePick} />
              <ChipLine label="Graphics" value={detailPick} auto={autoDetail === "colors" ? "Low" : autoDetail === "shape" ? "Medium" : "High"} options={[["colors", "Low"], ["shape", "Medium"], ["full", "High"]]} onPick={setDetailPick} />
              <ChipLine label="Camera" value={view} options={[["outside", "Outside"], ["match", "Touchline"]]} onPick={(v) => setView(v ?? "outside")} />
              <p className="font-poppins text-[11px] text-white/50">Players always get Auto: the time from their own clock, the graphics level picked for their device.</p>
            </div>
            <Stadium3DPreview id={stageId} time={timePick ?? autoTime} detail={detailPick ?? autoDetail} view={view} animate={motion && !reduced} />
            <p className="mt-3 font-poppins text-[11px] leading-relaxed text-white/50">Same view at <code className="text-white/80">/dev/stadium-3d?ground={stageId}</code> (drag to orbit; presets for the match&apos;s shots).</p>
          </Section>
        </div>
      </main>
    </MotionCtx.Provider>
  );
}
