'use client';

/**
 * The profile's Season Achievements from the season awards API (owner 10 Dec): season by season — the current season
 * in progress, then each published season with its awards and the event places won in it (the existing event cards),
 * collapsible, each honour explained. On the member's own profile, while the recap window is open, the season's
 * Wrapped can be watched again.
 */
import { type ReactNode } from 'react';
import { Play } from 'lucide-react';
import type { AvatarCustomization } from '@/types/game';
import { useMySeasonRecap, useNow } from '@/lib/queries/seasonRecap.queries';
import type { SeasonHonoursResponse } from '@/lib/repositories/seasonRecap.repo';
import { s2Award } from '@/features/awards/season2/catalog';
import { AwardArt, GOLD, NAVY, Season2Badge } from '@/features/awards/season2/art';
import { awardStat, awardWords, catalogId, packFromRecap } from '@/features/awards/season2/fromApi';
import { useSeasonText } from '@/features/awards/season2/copy';
import { PlayerCard } from '@/features/awards/season2/Season2Lab';
import { personaOf, personaText } from '@/features/awards/season2/Season2Wrapped';
import { useRecapReplay } from '@/features/awards/season2/SeasonRecapHost';
import { hasWrapped, type S2Player } from '@/features/awards/season2/pack';
import { SeasonHonours, type SeasonBlock, type SeasonHonour } from './SeasonHonours';

export interface EventAwardLike { id: string; eventSlug: string; place: number; awardedAt: string }

/** When Season 3 ends (the profile's current block). */
const SEASON3_ENDS = '2027-02-28';
const GROUP_RANK: Record<string, number> = { trophy: 0, game: 1, medal: 2, everyone: 3 };

export function SeasonHonoursLive({ honours, isSelf, owner, eventAwards, renderEvent, title }: {
  honours: SeasonHonoursResponse;
  isSelf: boolean;
  owner: { nick: string; look: AvatarCustomization | null; country: string | null; club: string | null };
  eventAwards: EventAwardLike[];
  renderEvent: (award: EventAwardLike) => ReactNode;
  title: string;
}) {
  const T = useSeasonText();
  const H = T.c.honours;
  const day = T.dayYear;
  const dayMonth = T.day;
  const { data: mine } = useMySeasonRecap();
  const now = useNow();
  const replay = useRecapReplay();
  const recap = isSelf ? mine?.recap ?? null : null;
  const cardOwner: S2Player = { nick: owner.nick, country: owner.country, club: owner.club, look: owner.look };
  const frameCard = (live: boolean) => <PlayerCard player={cardOwner} ids={live ? ['s2-frame', 's2-frame-live'] : ['s2-frame']} className="w-[34px]" />;

  const seasons = [...honours.seasons].sort((a, b) => b.season - a.season);
  const current = (seasons[0]?.season ?? 2) + 1;
  // Each event place goes to exactly one season: a board trophy by the season in its slug, any other by the season
  // whose [from, to) holds it; after the latest one it is the current season's, before the first an earlier one's.
  const seasonOfEvent = (e: EventAwardLike): number => {
    const board = /^lb-s(\d+)-/.exec(e.eventSlug);
    if (board) return Number(board[1]);
    const at = Date.parse(e.awardedAt);
    for (const s of seasons) if (at >= Date.parse(s.from) && at < Date.parse(s.to)) return s.season;
    if (seasons.length && at >= Date.parse(seasons[0]!.to)) return current;
    return (seasons[seasons.length - 1]?.season ?? current) - 1;
  };
  const bySeason = new Map<number, EventAwardLike[]>();
  for (const e of eventAwards) {
    const n = seasonOfEvent(e);
    bySeason.set(n, [...(bySeason.get(n) ?? []), e]);
  }
  const eventsOf = (n: number) => bySeason.get(n) ?? [];

  const currentEvents = eventsOf(current);
  const blocks: SeasonBlock[] = [{
    season: current,
    status: 'current',
    span: T.f(H.ends, { date: T.dayYear(SEASON3_ENDS) }),
    honours: [],
    note: H.currentNote,
    ...(currentEvents.length ? { count: currentEvents.length, extra: <div className="space-y-2">{currentEvents.map(renderEvent)}</div> } : {}),
  }];
  for (const s of seasons) {
    const seasonDays = Math.round((Date.parse(s.to) - Date.parse(s.from)) / 86_400_000);
    const rows: SeasonHonour[] = [...s.awards]
      .sort((a, b) => (GROUP_RANK[a.group] ?? 9) - (GROUP_RANK[b.group] ?? 9))
      .filter((a) => !(a.award === 'frame' && s.awards.some((x) => x.award === 'regular')))
      .flatMap((a) => {
        const def = s2Award(catalogId(a.award, a.scope));
        if (!def) return [];
        const words = awardWords(a.award, a.scope, T, s.season);
        return [{
          key: `${a.award}:${a.scope}`,
          art: <AwardArt award={def} size={40} country={a.award === 'ambassador' ? a.scope : undefined} frameCard={frameCard} />,
          name: words.name,
          how: words.how,
          stat: awardStat(a, { seasonDays, season: s.season }, T),
          date: day(s.to),
          major: a.group === 'trophy',
          ...(a.award === 'tots' ? { href: `/season/${s.season}/team` } : {}),
        }];
      });
    const events = eventsOf(s.season);
    const story = recap && recap.season === s.season && recap.open ? packFromRecap(recap, owner, T).players[owner.nick] : undefined;
    blocks.push({
      season: s.season,
      status: 'finished',
      span: `${dayMonth(s.from)} – ${day(s.to)}`,
      honours: rows,
      count: rows.length + events.length,
      // Shown only while the window is still open (checked again at the tap).
      lead: story && hasWrapped(story) && recap?.closesAt && now < Date.parse(recap.closesAt) ? (
        <WatchRow days={story.wrapped.days.length} plays={story.wrapped.plays} persona={personaText(T, personaOf(story.wrapped)).name} until={dayMonth(new Date(Date.parse(recap.closesAt) - 1).toISOString())} season={s.season} onWatch={() => replay.play(s.season, recap.closesAt)} />
      ) : undefined,
      extra: events.length ? <div className="space-y-2">{events.map(renderEvent)}</div> : undefined,
    });
  }
  // Earlier seasons' event places (Season 1 and before the first published season), one block per season.
  const published = new Set([current, ...seasons.map((s) => s.season)]);
  const oldest = seasons[seasons.length - 1];
  for (const n of [...bySeason.keys()].filter((k) => !published.has(k)).sort((a, b) => b - a)) {
    const list = eventsOf(n);
    blocks.push({ season: n, status: 'finished', span: oldest ? T.f(H.until, { date: day(oldest.from) }) : '', honours: [], count: list.length, extra: <div className="space-y-2">{list.map(renderEvent)}</div> });
  }
  return <SeasonHonours title={title} seasons={blocks} />;
}

function WatchRow({ days, plays, persona, until, season, onWatch }: { days: number; plays: number; persona: string; until: string; season: number; onWatch: () => void }) {
  const T = useSeasonText();
  const H = T.c.honours;
  return (
    <button type="button" onClick={onWatch} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:brightness-110" style={{ background: '#1645FF' }} data-wrapped-replay>
      <span className="flex h-14 w-12 shrink-0 items-center justify-center"><Season2Badge size={42} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-poppins text-[14px] font-extrabold leading-tight text-white">{T.f(H.wrappedTitle, { season })}</span>
        <span className="mt-0.5 block truncate text-[12px] text-white/80">{T.f(H.wrappedLine, { days: T.num(days), plays: T.num(plays), persona })}</span>
        <span className="mt-0.5 block text-[11px] font-bold text-white/60">{T.f(H.watchUntil, { date: until })}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-black uppercase" style={{ background: GOLD, color: NAVY }}>
        <Play className="size-3.5 fill-current" /> {H.watch}
      </span>
    </button>
  );
}
