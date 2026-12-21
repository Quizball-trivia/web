'use client';

/**
 * The winner on the real Season 3 profile screen (ProfileSeason3, as /profile/<id> shows another player), with the
 * honours season by season (SeasonHonours) in place of the flat Season Achievements list: Season 3 in progress, Season 2
 * with every award and the events they placed in, Season 1 if they won something there. Prototype data: the local pack.
 */

import { ProfileSeason3 } from '@/features/profile/season3/ProfileSeason3';
import { SeasonHonours, type SeasonBlock, type SeasonHonour } from '@/features/profile/season3/SeasonHonours';
import { SEASON_CLOSE } from '@/features/awards/profile/data';
import type { PlayerStats } from '@/types/game';
import type { RankedProfileResponse } from '@/lib/repositories/ranked.repo';
import { s2Award, type S2Award } from './catalog';
import { AwardArt, GOLD, Medal, NAVY, Season2Badge } from './art';
import { personaOf, personaText } from './Season2Wrapped';
import { seasonText } from './copy';
import { Play } from 'lucide-react';
import { awardsOf, hasWrapped, wrappedOpen, wrappedUntil, type S2Pack, type S2Player } from './pack';
import type { ReactNode } from 'react';

const PLACE = ['', '1st', '2nd', '3rd'];
const PLACE_COLOR = ['', '#D4AF37', '#9AA3AF', '#CD7F32'];
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** One of the season's event places (Weekend League weeks, the World Cup) as an honour row. */
function eventHonour(e: { slug: string; place: number; at: string }): SeasonHonour & { season: number } {
  const wc = e.slug.includes('world-cup');
  return {
    key: `event-${e.slug}`,
    season: wc ? 1 : 2,
    art: <Medal icon={wc ? 'star' : 'calendar'} enamel={PLACE_COLOR[e.place] ?? '#6B7A90'} size={40} label={PLACE[e.place]} />,
    name: wc ? `World Cup — ${PLACE[e.place]} place` : `Weekend League — ${PLACE[e.place]} place`,
    how: wc ? 'Season 1 World Cup, final standings' : `The weekend's league, final table (week of ${day(e.slug.slice(-10))})`,
    date: day(e.at),
    major: e.place === 1,
  };
}

/** Why this player has an "everyone" reward (days, rank). */
function everyoneStat(a: S2Award, p: S2Player): string | undefined {
  if (a.id === 's2-frame' || a.id === 's2-frame-live') return p.days ? `Played ${p.days} of 143 days` : undefined;
  if (a.id === 's2-tier-frame') return p.tier ? `Finished ${p.tier === 'Starting11' ? 'Starting 11' : p.tier}${p.rp ? ` · ${p.rp.toLocaleString('en-US')} RP` : ''}` : undefined;
  return undefined;
}

/**
 * Their Season 2 Wrapped, to watch again: on their own profile only (it is their story), for as long as the profile
 * keeps the season. It plays by itself once, at the first login after the close.
 */
function WrappedRow({ player, onReplay, now }: { player: S2Player; onReplay: () => void; now: Date }) {
  if (!hasWrapped(player) || !wrappedOpen(now)) return null;
  const w = player.wrapped;
  const until = new Date(wrappedUntil().getTime() - 1).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <button type="button" onClick={onReplay} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:brightness-110" style={{ background: '#1645FF' }} data-wrapped-replay>
      <span className="flex h-14 w-12 shrink-0 items-center justify-center"><Season2Badge size={42} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-poppins text-[14px] font-extrabold leading-tight text-white">Your Season 2 Wrapped</span>
        <span className="mt-0.5 block truncate text-[12px] text-white/80">
          {w.days.length} days · {w.plays.toLocaleString('en-US')} games · {personaText(seasonText('en'), personaOf(w)).name}
        </span>
        <span className="mt-0.5 block text-[11px] font-bold text-white/60">Watch it again until {until}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-black uppercase" style={{ background: GOLD, color: NAVY }}>
        <Play className="size-3.5 fill-current" /> Watch
      </span>
    </button>
  );
}

export function seasonBlocksFor(pack: S2Pack, nick: string, frameCard: (live: boolean | 'tier') => ReactNode, onReplay?: () => void, now: Date = new Date()): SeasonBlock[] {
  const p = pack.players[nick];
  const { ids, wins } = awardsOf(pack, nick);
  const events = (p.events ?? []).map(eventHonour);
  // The big ones first, the everyone rewards last; one Season 2 frame (the animated one replaces the plain).
  const rank = (a: S2Award) => (a.s2 === 'trophy' ? 0 : a.s2 === 'game' ? 1 : a.s2 === 'medal' ? 2 : 3);
  const s2: SeasonHonour[] = ids
    .map(s2Award)
    .filter((a): a is S2Award => !!a && !(a.id === 's2-frame' && ids.includes('s2-frame-live')))
    .sort((a, b) => rank(a) - rank(b))
    .map((a) => ({
      key: a.id,
      art: a.id === 's2-tier-frame' ? frameCard('tier') : <AwardArt award={a} size={40} country={wins.find((w) => w.award === a.id)?.country} frameCard={(live) => frameCard(live)} />,
      name: a.name,
      how: a.how,
      stat: wins.find((w) => w.award === a.id)?.stat ?? everyoneStat(a, p),
      date: '10 Dec 2026',
      major: a.s2 === 'trophy',
    }));
  const blocks: SeasonBlock[] = [
    {
      season: 3,
      status: 'current',
      span: `Ends ${SEASON_CLOSE}`,
      honours: [],
      note: 'Season 3 honours are handed out when the season ends. Ranks, cups and medals are still up for grabs.',
    },
    {
      season: 2,
      status: 'finished',
      span: '20 Jul – 10 Dec 2026',
      honours: [...s2, ...events.filter((e) => e.season === 2)],
      lead: onReplay ? <WrappedRow player={p} onReplay={onReplay} now={now} /> : undefined,
    },
  ];
  const s1 = events.filter((e) => e.season === 1);
  if (s1.length) blocks.push({ season: 1, status: 'finished', span: 'Until 20 Jul 2026', honours: s1 });
  return blocks;
}

export function RealProfile({ pack, nick, frameCard, onReplay, asOwner = true, now = new Date() }: { pack: S2Pack; nick: string; frameCard: (live: boolean | 'tier') => ReactNode; onReplay?: () => void; asOwner?: boolean; now?: Date }) {
  const p = pack.players[nick];
  const w = p.wrapped;
  const player: PlayerStats = {
    id: `s2-preview-${nick}`,
    username: p.nick,
    avatar: '',
    avatarCustomization: p.look ?? undefined,
    coins: 0,
    level: 1,
    xp: 0,
    xpToNextLevel: 100,
    totalScore: 0,
    gamesPlayed: w?.plays ?? p.plays ?? 0,
    correctAnswers: w?.qm?.correct ?? 0,
    currentStreak: 0,
    bestStreak: w?.streak.len ?? 0,
    achievements: [],
    badges: [],
    rank: 0,
    ownedItems: [],
  };
  const ranked: RankedProfileResponse | null = p.tier
    ? { rp: p.rp ?? 0, tier: p.tier, placementStatus: 'placed', placementPlayed: 10, placementRequired: 10, placementWins: 7, currentWinStreak: 0, lastRankedMatchAt: null }
    : null;
  const qm = w?.qm;
  const mode = (n: number, wins: number) => ({ gamesPlayed: n, wins, losses: Math.max(0, n - wins), draws: 0, winRate: n ? Math.round((wins / n) * 100) : 0 });
  return (
    <div className="container mx-auto max-w-7xl px-0 pt-2">
      <ProfileSeason3
        viewMode="other"
        player={player}
        country={p.country}
        favoriteClub={p.club}
        rankedProfile={ranked}
        matchStatsSummary={qm?.matches ? { overall: mode(qm.matches, qm.wins ?? 0), ranked: mode(qm.matches, qm.wins ?? 0), friendly: mode(0, 0) } : null}
        recentMatches={[]}
        seasonHonours={<SeasonHonours title="Season Achievements" seasons={seasonBlocksFor(pack, nick, frameCard, asOwner ? onReplay : undefined, now)} />}
      />
    </div>
  );
}
