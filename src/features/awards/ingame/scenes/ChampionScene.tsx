'use client';

import { Bot, CalendarDays, Swords } from 'lucide-react';
import { GoldenBallTrophy } from '@/features/awards/art/GoldenBall';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { BOT, CHAMP } from '../fixtures';
import { GOLD, HonourIcon } from '../honours';
import { Phone } from '../shared';

/** Another Play-page card above and below, so the daily card sits in its real place. */
function OtherCard({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="rounded-3xl bg-surface-play-card px-4 py-3">
      <p className="text-sm font-black">{title}</p>
      <p className="text-xs text-white/70">{sub}</p>
    </div>
  );
}

export function ChampionScene({ on }: { on: boolean }) {
  return (
    <Phone height={540} className="bg-surface-page-alt">
      <div className="flex flex-col gap-3 px-4 pt-4">
        <p className="text-xl font-black">Play</p>
        <OtherCard title="Kick Off" sub="Ranked · 1v1" />
        {on ? (
          <div className="relative overflow-hidden rounded-3xl border-2 bg-[#14213D] p-4" style={{ borderColor: GOLD.base }} data-daily="beat-the-champion">
            <div className="relative z-10 max-w-[58%]">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-red-soft px-2 py-0.5 text-xs font-black">
                <Swords className="size-3" /> Boss
              </span>
              <p className="mt-2 text-xl font-black leading-[1.05]">Beat the Champion</p>
              <p className="mt-1 flex items-center gap-1 text-xs font-bold" style={{ color: GOLD.light }}>
                <HonourIcon honour={{ id: 'golden-ball' }} size={14} /> {CHAMP.name} · Golden Ball S3
              </p>
              <p className="mt-2 text-xs leading-snug text-white/70">
                <Bot className="mr-1 inline size-3.5 align-[-2px]" />A computer boss in {CHAMP.name}&rsquo;s look and kit (with their OK). The honours stay theirs.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="flex h-10 items-center rounded-full bg-brand-green px-5 text-sm font-extrabold">Play</span>
                <span className="text-xs font-bold text-white/70">Kick Off · 1 try today</span>
              </div>
            </div>
            <div className="absolute right-3 top-3 flex h-[200px] w-[40%] flex-col items-center justify-end">
              <span className="mb-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[9px] font-black text-white">Boss · computer</span>
              <AvatarFullBody customization={CHAMP.look} className="h-[78%]" />
            </div>
            {/* The prize, drawn apart from the bot: the boss never holds the trophy. */}
            <div className="relative z-10 mt-4 flex items-center gap-3 border-t border-line pt-3" data-champion-prize>
              <GoldenBallTrophy metal="gold" plate="S3" className="h-14 w-auto shrink-0" title="The Golden Ball trophy" />
              <p className="text-xs font-semibold leading-snug text-white/70">
                Beat him to earn a <b style={{ color: GOLD.light }}>badge</b>. The Golden Ball stays his.
              </p>
            </div>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-3xl bg-surface-play-card p-4" data-daily="plain">
            <div className="relative z-10 max-w-[58%]">
              <span className="inline-flex items-center gap-1 rounded-full bg-line/50 px-2 py-0.5 text-xs font-black">
                <CalendarDays className="size-3" /> Daily
              </span>
              <p className="mt-2 text-xl font-black leading-[1.05]">Daily match</p>
              <p className="mt-1 text-xs font-bold text-white/70">Kick Off vs a computer player</p>
              <div className="mt-3 flex items-center gap-2">
                <span className="flex h-10 items-center rounded-full bg-brand-green px-5 text-sm font-extrabold">Play</span>
              </div>
            </div>
            <div className="absolute bottom-3 right-3 top-3 flex w-[40%] flex-col items-center justify-end">
              <AvatarFullBody customization={BOT.look} className="h-[78%]" />
            </div>
          </div>
        )}
        <OtherCard title="Football Darts 501" sub="Daily · ranked" />
      </div>
    </Phone>
  );
}
