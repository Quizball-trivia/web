'use client';

import { Landmark, Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { HoldingGoldenBall } from '@/features/awards/art/HoldingTrophy';
import { SeasonCupTrophy, SuperGoldenBallTrophy, TROPHIES, trophyName } from '@/features/awards/art/trophies';
import { CHAMP, DUNA, KEVO, LUZ, NATIONS_GLOBE, PAMPA, ROCA, SEASON_CUPS, SELVA, TEAM_OF_SEASON, VARELO, VELA, type Person } from '../fixtures';
import { BALL_METAL, GOLD, HonourIcon, trophyOf, type HonourId } from '../honours';
import { Phone } from '../shared';

const PODIUM: { p: Person; id: 'golden-ball' | 'silver-ball' | 'bronze-ball'; label: string; h: number; color: string }[] = [
  { p: PAMPA, id: 'silver-ball', label: 'Silver Ball', h: 46, color: '#C7CBD1' },
  { p: CHAMP, id: 'golden-ball', label: 'Golden Ball', h: 64, color: GOLD.base },
  { p: LUZ, id: 'bronze-ball', label: 'Bronze Ball', h: 34, color: '#CD7F32' },
];

/** The positional results (forward, keeper, midfielder, defender). Invented numbers. */
const POSITIONS: { p: Person; id: HonourId; why: string }[] = [
  { p: VARELO, id: 'golden-boot', why: '412 ranked wins' },
  { p: SELVA, id: 'silver-boot', why: '398 ranked wins' },
  { p: ROCA, id: 'bronze-boot', why: '371 ranked wins' },
  { p: KEVO, id: 'golden-glove', why: '97 perfect matches' },
  { p: SELVA, id: 'playmaker', why: 'Average rank 3.4 across all 10 games' },
  { p: VARELO, id: 'the-wall', why: '71% win rate over 640 ranked matches' },
];

/** 1-4-3-3, top of the pitch = attack. */
const LINES = [TEAM_OF_SEASON.slice(8, 11), TEAM_OF_SEASON.slice(5, 8), TEAM_OF_SEASON.slice(1, 5), TEAM_OF_SEASON.slice(0, 1)];

function Trophy({ id, className }: { id: HonourId; className: string }) {
  const t = trophyOf(id)!;
  const { Component } = TROPHIES[t.trophy];
  return <Component metal={t.metal} plate="S3" className={className} title={trophyName(t.trophy, t.metal)} />;
}

function Heading({ children }: { children: ReactNode }) {
  return <p className="mb-2 mt-6 text-sm font-black uppercase tracking-[0.08em]">{children}</p>;
}

/** One result: the trophy, what it is, who won it and why. */
function ResultRow({ trophy, label, name, why, face }: { trophy: ReactNode; label: string; name: ReactNode; why: string; face?: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-white/[0.05] px-3 py-2">
      <span className="flex h-14 w-10 shrink-0 items-end justify-center">{trophy}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: GOLD.light }}>{label}</p>
        <div className="truncate text-sm font-extrabold">{name}</div>
        <p className="text-[11px] text-white/55">{why}</p>
      </div>
      {face}
    </li>
  );
}

function Pitch() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#2c8a3e] px-2 py-3" data-hof-formation>
      <div className="pointer-events-none absolute inset-2 rounded-lg border-2 border-white/35" />
      <div className="pointer-events-none absolute inset-x-2 top-1/2 h-0.5 bg-white/35" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/35" />
      <div className="pointer-events-none absolute bottom-2 left-1/2 h-8 w-28 -translate-x-1/2 border-2 border-b-0 border-white/35" />
      <div className="relative flex flex-col gap-3">
        {LINES.map((line, i) => (
          <div key={i} className="flex justify-around">
            {line.map((p) => (
              <div key={p.name} className="flex w-[72px] flex-col items-center">
                <span className="grid size-10 place-items-center overflow-hidden rounded-full border-2 bg-[#14213D]" style={{ borderColor: GOLD.base }}>
                  <AvatarDisplay customization={p.look} size="sm" className="size-9" />
                </span>
                <span className="mt-0.5 max-w-full truncate rounded bg-black/55 px-1 text-[9px] font-bold">{p.name}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HallOfFameScene({ on }: { on: boolean }) {
  if (!on) {
    return (
      <Phone height={300} className="grid place-items-center bg-surface-page-alt">
        <p className="max-w-[260px] text-center text-sm text-white/60">Without honours there is no Hall of Fame: a season ends and its best players are only a line in the leaderboard archive.</p>
      </Phone>
    );
  }
  const face = (p: Person) => <AvatarDisplay customization={p.look} size="sm" />;
  return (
    <Phone height={2280} className="bg-surface-page-alt">
      <div className="px-4 pt-4">
        <header className="flex items-center gap-2">
          <Landmark className="size-6" style={{ color: GOLD.base }} />
          <div>
            <p className="text-xl font-black leading-tight">Hall of Fame</p>
            <p className="text-[11px] font-semibold text-white/55">Every season&rsquo;s results, engraved and kept for ever</p>
          </div>
        </header>
        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold uppercase text-surface-page">Season 3</span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-extrabold uppercase text-white/55">Season 4 · in play</span>
        </div>

        <div className="mt-5 flex items-end justify-center gap-2" data-hof-podium>
          {PODIUM.map(({ p, id, label, h, color }) => (
            <div key={id} className="flex w-[104px] flex-col items-center">
              {/* The winner lifts the Golden Ball; Silver and Bronze hold theirs at the chest. */}
              <HoldingGoldenBall look={p.look} mode={id === 'golden-ball' ? 'lift' : 'chest'} metal={BALL_METAL[id]} className={id === 'golden-ball' ? 'w-[80px]' : 'w-[66px]'} />
              <div className="mt-1 flex w-full flex-col items-center rounded-t-lg pt-1.5" style={{ height: h + 34, background: color }}>
                <span className="grid size-7 place-items-center rounded-full bg-[#14213D]"><HonourIcon honour={{ id }} size={20} /></span>
                <span className="mt-0.5 max-w-[96%] truncate text-[11px] font-black text-[#14213D]">{p.name}</span>
                <span className="text-[9px] font-bold uppercase text-[#14213D]/75">{label}</span>
              </div>
            </div>
          ))}
        </div>

        <Heading>Season Cups · No. 1 in each game</Heading>
        <ul className="grid grid-cols-5 gap-x-1 gap-y-3" data-hof-cups>
          {SEASON_CUPS.map(({ game, person }) => (
            <li key={game} className="flex min-w-0 flex-col items-center text-center">
              <SeasonCupTrophy metal="gold" plate={game} className="h-14 w-auto" title={`${game} Season Cup`} />
              <span className="mt-1 line-clamp-2 text-[9px] font-bold uppercase leading-tight text-white/55">{game}</span>
              <span className="max-w-full truncate text-[10px] font-extrabold">{person.name}</span>
            </li>
          ))}
        </ul>

        <Heading>By position</Heading>
        <ul className="space-y-2" data-hof-positions>
          {POSITIONS.map(({ p, id, why }) => {
            const t = trophyOf(id)!;
            return <ResultRow key={id} trophy={<Trophy id={id} className="h-14 w-auto" />} label={trophyName(t.trophy, t.metal)} name={p.name} why={why} face={face(p)} />;
          })}
        </ul>

        <Heading>Special results</Heading>
        <ul className="space-y-2" data-hof-special>
          <ResultRow trophy={<Trophy id="challenger-cup" className="h-14 w-auto" />} label="Challenger Cup" name={DUNA.name} why="Climbed 412 places in the overall table from week 6" face={face(DUNA)} />
          <ResultRow
            trophy={<Trophy id="nations-globe" className="h-14 w-auto" />}
            label="Nations Globe"
            name={
              <span className="flex items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element -- a local 4:3 svg flag, no optimisation needed */}
                <img src={`/assets/football-grid/flags/${NATIONS_GLOBE.country.toLowerCase()}.svg`} alt="" className="h-3.5 w-5 rounded-[2px] object-cover" />
                {NATIONS_GLOBE.name}
                <Star className="size-4 fill-current" style={{ color: GOLD.base }} aria-label="Gold star over the flag" />
              </span>
            }
            why={`Captain ${NATIONS_GLOBE.captain.name} lifts it. Every member who played 30+ days gets the gold star next season.`}
            face={face(NATIONS_GLOBE.captain)}
          />
          <ResultRow trophy={<Trophy id="breakthrough" className="h-14 w-auto" />} label="Breakthrough" name={VELA.name} why="Best new player" face={face(VELA)} />
        </ul>

        <div className="mb-2 mt-6 flex items-center gap-2">
          <Trophy id="team-of-season" className="h-10 w-auto" />
          <p className="text-sm font-black uppercase tracking-[0.08em]">Team of the Season</p>
        </div>
        <Pitch />

        <Heading>Era</Heading>
        <div className="flex items-center gap-3 rounded-2xl border border-dashed px-3 py-3" style={{ borderColor: `${GOLD.base}88` }} data-hof-era>
          <SuperGoldenBallTrophy metal="gold" plate="S3–S6" className="h-16 w-auto shrink-0 opacity-60" title="Ball of the Era" />
          <div className="min-w-0">
            <p className="text-sm font-extrabold">Ball of the Era · S3–S6</p>
            <p className="text-[11px] text-white/60">Decided at the close of S6, for the best total over four seasons, and only if they won a Golden Ball in them.</p>
          </div>
        </div>

        <p className="mt-4 pb-5 text-center text-[11px] text-white/45">Results only. What players completed during S3 (GOATs, Treble, Grand Slam…) is on their profiles. A winner can leave this page.</p>
      </div>
    </Phone>
  );
}
