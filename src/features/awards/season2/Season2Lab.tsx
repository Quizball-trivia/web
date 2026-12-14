'use client';

/**
 * Dev prototype (/dev/season2-awards): the Season 2 awards (owner 10 Dec). Three views: the awards and who won them,
 * a winner's profile on the web and on a phone, and the moment they get them on their first login after the season.
 * Real winners come only from a local pack in development (pack.ts); otherwise an invented sample.
 */

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Play, Trophy as TrophyIcon } from 'lucide-react';
import { HonourCard, heldFromAward } from '@/features/awards/card/HonourCard';
import { HonourStage } from '@/features/awards/ceremony/honours';
import { BoardTrophyCard, parseBoardTrophySlug } from '@/components/shared/BoardTrophy';
import { PlayerTitle, type SealMetal } from '@/features/flair/PlayerTitle';
import { tierLabel, type Tier } from '@/features/flair/catalog';
import type { FrameRef } from '@/features/flair/FlairFrame';
import { CountryFlag } from '@/components/CountryFlag';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { EVERYONE, GAME_CUPS, MEDALS, S2, TOTS_POSITIONS, TROPHIES_S2, isOnPitch, nightOrder, s2Award, type S2Award } from './catalog';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { AwardArt, GAME_COLOR, GOLD, GOLD_LIGHT, NAVY, NAVY_2, Season2Badge, Season2Frame } from './art';
import { Emblem } from './emblems';
import { Season2Wrapped, type Sfx } from './Season2Wrapped';
import { seasonText, useSeasonText, type SeasonText } from './copy';
import { SLOT_GAME, awardKeyOf, awardWords } from './fromApi';
import { FLAIR_COPY } from '@/features/flair/copy';
import { seasonAwardText } from '@/features/flair/display';
import { RealProfile } from './RealProfile';
import { SAMPLE_PACK, awardsOf, fetchSeason2Pack, type S2Pack, type S2Player, type S2Win, hasWrapped, wrappedOpen, S2_CLOSED_AT } from './pack';

const FALLBACK_LOOK = { skin: 'skin_male_white', hair: 'hair_boy_basic', jersey: 'jersey_blue' } as AvatarCustomization;
const lookOf = (p: S2Player | undefined) => (p?.look && Object.keys(p.look).length ? p.look : FALLBACK_LOOK);
const fmt = (n: number | null | undefined) => (n == null ? '–' : n.toLocaleString('en-US'));
/** An item's name with its placeholders filled in ("No. 1 · {Country}" → "No. 1 · Greece"). */

export function useSeason2Pack(): S2Pack | null {
  const [pack, setPack] = useState<S2Pack | null>(null);
  useEffect(() => {
    let live = true;
    void fetchSeason2Pack().then((p) => live && setPack(p ?? SAMPLE_PACK));
    return () => {
      live = false;
    };
  }, []);
  return pack;
}

/* ── what a player wears ─────────────────────────────────────────────── */

const TITLE_ORDER = ['s2-champion', 's2-silver', 's2-bronze', 's2-peoples', 's2-invincible', 's2-record', 's2-breakthrough', 's2-ever-present'];
/** The title they'd show first: their biggest award's. */
function bestTitle(ids: string[], T: SeasonText = seasonText('en'), wins: S2Win[] = [], season = 2): { text: string; seal: SealMetal; id: string } {
  // The big awards first, then the player's other wins, then "S2 Regular", and "Season 2" last.
  const rest = ids.filter((id) => s2Award(id)?.s2 !== 'everyone');
  const award = [...TITLE_ORDER, ...rest, 's2-frame-live', 's2-badge'].map(s2Award).find((a) => a && ids.includes(a.id) && a.title);
  if (!award?.title) return { text: titleText(T, 's2-badge', wins, season), seal: 'bronze', id: 's2-badge' };
  const seal: SealMetal = award.id === 's2-champion' ? 'animated' : award.id === 's2-silver' ? 'silver' : award.id === 's2-bronze' ? 'bronze' : award.id === 's2-frame-live' ? 'silver' : 'gold';
  return { text: titleText(T, award.id, wins, season), seal, id: award.id };
}

/** An award's title in the player's language (the identity copy's season-award titles). */
function titleText(T: SeasonText, id: string, wins: S2Win[], season: number): string {
  const { award, scope } = awardKeyOf(id);
  const country = wins.find((w) => w.award === id)?.country;
  return seasonAwardText({ award, season: String(season), scope: award === 'ambassador' ? country ?? '' : scope }, FLAIR_COPY[T.locale] ?? FLAIR_COPY.en, T.locale);
}

/** A catalog award with its words (name, rule, stage labels) in the player's language. */
function localAward(a: S2Award, T: SeasonText, season: number): S2Award {
  const { award, scope } = awardKeyOf(a.id);
  const words = awardWords(award, scope, T, season);
  return { ...a, name: words.name, how: words.how, labels: { night: T.f(T.c.moment.awardsNight, { season }), seasonLine: `${words.name} · ${T.f(T.c.honours.season, { season })}`, goesTo: T.c.moment.goesTo, team: T.c.awards.tots.name } };
}

/** The trophy they hold on their card: the biggest one. */
function heldOf(ids: string[]) {
  const order = ['s2-champion', 's2-silver', 's2-bronze', 's2-peoples', 's2-tots', 's2-invincible', 's2-breakthrough', ...GAME_CUPS.map((c) => c.id), 's2-record'];
  const a = order.find((id) => ids.includes(id));
  return a ? heldFromAward(s2Award(a)!) : null;
}

/** Their card: the Season 2 frame (animated for 20+ days), else the S2 final-rank frame, else the plain tier frame. */
export function PlayerCard({ player, ids, className, plain = false }: { player: S2Player; ids: string[]; className?: string; plain?: boolean }) {
  const tier = (player.tier ?? 'Academy') as Tier;
  const s2Frame = ids.includes('s2-frame-live') ? 'live' : ids.includes('s2-frame') ? 'plain' : null;
  const frame: FrameRef = player.tier ? { kind: 'season', tier, season: S2.season, stamp: { top: 'S2 · Kick Off', bottom: tierLabel(tier) } } : { kind: 'tier', tier };
  return (
    <HonourCard
      frame={frame}
      frameOverride={s2Frame && !plain ? <Season2Frame live={s2Frame === 'live'} /> : undefined}
      look={lookOf(player)}
      tierLabel={player.tier ? tierLabel(tier) : player.nick}
      rpLabel={player.rp ? `${fmt(player.rp)} RP` : undefined}
      country={player.country}
      club={player.club}
      season={S2.season}
      hold={plain ? null : heldOf(ids)}
      armband={ids.includes('s2-ever-present')}
      boots={ids.includes('s2-record') ? 'gold' : null}
      className={className}
    />
  );
}

function Flag({ code, className }: { code: string | null | undefined; className?: string }) {
  if (!code) return null;
  return (
    <span className={cn('inline-block size-4 shrink-0 overflow-hidden rounded-full align-[-3px]', className)}>
      <CountryFlag code={code.toLowerCase()} shape="1x1" className="!block !size-full" style={{ backgroundSize: 'cover' }} />
    </span>
  );
}

/* ── Team of the Season, on a pitch ──────────────────────────────────── */

/** The XI in a 4-3-3 on a flat pitch: each player's head, position, name and the stat that earned the spot. */
/** A Team of the Season place opens that member's profile (private members and the prototype stay plain). */
function SpotLink({ userId, mine, className, style, slot, children }: { userId?: string; mine: boolean; className: string; style?: CSSProperties; slot: string; children: ReactNode }) {
  if (!userId && !mine) return <div className={className} style={style} data-tots-slot={slot}>{children}</div>;
  return (
    <Link href={mine ? '/profile' : `/profile/${encodeURIComponent(userId!)}`} className={cn(className, 'rounded-lg outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-white/70')} style={style} data-tots-slot={slot} data-tots-link>
      {children}
    </Link>
  );
}

export function TotsPitch({ pack, you, compact = false }: { pack: S2Pack; you?: string; compact?: boolean }) {
  const T = useSeasonText();
  const xi = pack.tots ?? [];
  const off = TOTS_POSITIONS.filter((spot) => !isOnPitch(spot.slot));
  return (
    <div className={cn('flex w-full flex-col gap-2', compact ? 'max-w-[340px]' : 'max-w-[560px]')} data-s2-tots>
    <div className={cn('relative w-full overflow-hidden rounded-2xl', compact ? 'aspect-[3/4]' : 'aspect-[4/5]')} style={{ background: '#1C7A45' }}>
      <svg viewBox="0 0 100 125" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => <rect key={i} x="0" y={i * 25 - 12.5} width="100" height="12.5" fill="#1F844B" />)}
        <g fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.5">
          <rect x="4" y="4" width="92" height="117" />
          <line x1="4" y1="62.5" x2="96" y2="62.5" />
          <circle cx="50" cy="62.5" r="11" />
          <rect x="25" y="4" width="50" height="17" />
          <rect x="25" y="104" width="50" height="17" />
          <rect x="38" y="4" width="24" height="6" />
          <rect x="38" y="115" width="24" height="6" />
        </g>
      </svg>
      <div className="absolute left-2 top-2 z-10 rounded-md px-2 py-0.5 font-poppins text-[10px] font-black uppercase tracking-wide" style={{ background: NAVY, color: GOLD_LIGHT }}>
        Team of the Season · S2
      </div>
      {TOTS_POSITIONS.filter((spot) => isOnPitch(spot.slot)).map((spot) => {
        const pick = xi.find((t) => t.slot === spot.slot);
        const p = pick ? pack.players[pick.nick] : undefined;
        const mine = !!you && pick?.nick === you;
        return (
          <SpotLink key={spot.slot} userId={pick?.userId} mine={mine} slot={spot.slot} className="absolute z-[1] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center" style={{ left: `${spot.x}%`, top: `${spot.y}%`, width: compact ? 70 : 96 }}>
            <span className="relative">
              <span className="block overflow-hidden rounded-full" style={{ background: NAVY, border: `${mine ? 3 : 2}px solid ${mine ? GOLD_LIGHT : GOLD}` }}>
                <AvatarDisplay customization={lookOf(p)} size={compact ? 'sm' : 'md'} className={compact ? '!size-9' : '!size-12'} />
              </span>
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded px-1 font-poppins text-[8.5px] font-black leading-[13px]" style={{ background: GOLD, color: NAVY }}>{spot.pos}</span>
            </span>
            <span className={cn('mt-1.5 max-w-full truncate rounded px-1 font-poppins font-extrabold leading-tight text-white', compact ? 'text-[9.5px]' : 'text-[11px]')} style={{ background: mine ? GOLD : 'rgba(7,13,31,0.75)', color: mine ? NAVY : undefined }}>
              {p?.country && <Flag code={p.country} className="mr-0.5 !size-2.5 align-[-1px]" />}{pick?.nick ?? '—'}
            </span>
            <span className={cn('mt-0.5 max-w-full truncate font-bold leading-tight', compact ? 'text-[8.5px]' : 'text-[9.5px]')} style={{ color: GOLD_LIGHT }}>{T.game(SLOT_GAME[spot.slot] ?? spot.game)}</span>
          </SpotLink>
        );
      })}
    </div>
    {/* The bench and the manager: the rest of the games. */}
    <div className="grid grid-cols-4 gap-1.5 rounded-2xl p-2 sm:grid-cols-8" style={{ background: NAVY_2 }} data-s2-bench>
      {off.map((spot) => {
        const pick = xi.find((t) => t.slot === spot.slot);
        const p = pick ? pack.players[pick.nick] : undefined;
        const mine = !!you && pick?.nick === you;
        return (
          <SpotLink key={spot.slot} userId={pick?.userId} mine={mine} slot={spot.slot} className="flex min-w-0 flex-col items-center text-center">
            <span className="block overflow-hidden rounded-full" style={{ background: NAVY, border: `2px solid ${mine ? GOLD_LIGHT : spot.slot === 'mgr' ? GOLD : 'rgba(255,255,255,0.35)'}` }}>
              <AvatarDisplay customization={lookOf(p)} size="sm" className={compact ? '!size-7' : '!size-9'} />
            </span>
            <span className="mt-0.5 rounded px-1 text-[8px] font-black leading-[12px]" style={{ background: spot.slot === 'mgr' ? GOLD : 'rgba(255,255,255,0.15)', color: spot.slot === 'mgr' ? NAVY : '#fff' }}>{spot.slot === 'mgr' ? 'MANAGER' : 'SUB'}</span>
            <span className="mt-0.5 max-w-full truncate rounded px-0.5 text-[9px] font-extrabold" style={mine ? { background: GOLD, color: NAVY } : undefined}>{pick?.nick ?? '—'}</span>
            <span className="max-w-full truncate text-[8.5px] font-bold" style={{ color: GOLD_LIGHT }}>{T.game(SLOT_GAME[spot.slot] ?? spot.game)}</span>
          </SpotLink>
        );
      })}
    </div>
    </div>
  );
}

function TotsSection({ pack }: { pack: S2Pack }) {
  return (
    <section className="mt-8">
      <h2 className="font-poppins text-lg font-black text-white">Team of the Season</h2>
      <p className="mt-0.5 text-sm text-white/55">Every game is a place in the team: the XI, seven on the bench and the manager. Each place goes to one of that game&apos;s best of the season, filled together so no one appears twice.</p>
      <div className="mt-3 flex flex-wrap items-start gap-6">
        <TotsPitch pack={pack} />
        <ul className="min-w-[260px] flex-1 space-y-1.5">
          {TOTS_POSITIONS.map((s) => {
            const pick = pack.tots?.find((t) => t.slot === s.slot);
            return (
              <li key={s.slot} className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-3 py-2 text-[12.5px]">
                <span className="w-9 rounded px-1 text-center text-[10px] font-black" style={{ background: GOLD, color: NAVY }}>{s.pos}</span>
                <span className="w-28 shrink-0 font-bold text-white">{s.game}</span>
                <span className="flex-1 text-white/60">{s.role} · {s.why}</span>
                <span className="flex shrink-0 items-center gap-1 truncate font-bold text-brand-yellow">{pick && <Flag code={pack.players[pick.nick]?.country} />}{pick?.nick}</span>
                <span className="hidden w-40 shrink-0 truncate text-right text-[11px] text-white/50 xl:block">{pick?.stat}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ── 1. the awards ───────────────────────────────────────────────────── */

function Tile({ award, wins, pack, onPick, art }: { award: S2Award; wins: S2Win[]; pack: S2Pack; onPick: (nick: string) => void; art?: ReactNode }) {
  return (
    <div className="flex flex-col rounded-2xl bg-white/[0.05] p-3" data-s2-tile={award.id}>
      <div className="flex h-28 items-end justify-center">{art ?? <AwardArt award={award} size={64} country={wins[0]?.country ?? undefined} />}</div>
      <div className="mt-2 font-poppins text-sm font-extrabold leading-tight text-white">{award.name}</div>
      <div className="mt-0.5 text-[11px] leading-snug text-white/55">{award.how}</div>
      <div className="mt-2 flex flex-col gap-1">
        {wins.length === 0 && <span className="text-[11px] text-white/35">{award.perSeason}</span>}
        {wins.slice(0, 3).map((w) => (
          <button key={w.nick + (w.country ?? '')} type="button" onClick={() => onPick(w.nick)} className="flex items-center gap-1.5 rounded-lg bg-white/[0.06] px-2 py-1 text-left hover:bg-white/[0.12]">
            <Flag code={w.country ?? pack.players[w.nick]?.country} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-bold text-brand-yellow">{w.nick}</span>
              <span className="block truncate text-[10.5px] text-white/60">{w.stat}</span>
            </span>
            <ChevronRight className="size-3.5 text-white/40" />
          </button>
        ))}
        {wins.length > 3 && <span className="text-[10.5px] text-white/45">+ {wins.length - 3} more</span>}
      </div>
    </div>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-poppins text-lg font-black text-white">{title}</h2>
      {sub && <p className="mt-0.5 text-sm text-white/55">{sub}</p>}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{children}</div>
    </section>
  );
}

function AwardsView({ pack, onPick }: { pack: S2Pack; onPick: (nick: string) => void }) {
  const winsOf = (id: string) => pack.wins.filter((w) => w.award === id);
  const sample = pack.players[pack.wins[0]?.nick] ?? Object.values(pack.players)[0];
  const t = pack.totals;
  const everyoneCount: Record<string, string> = { 's2-badge': `${fmt(t.members)} players`, 's2-frame': `${fmt(t.d5)} players`, 's2-frame-live': `${fmt(t.d20)} players`, 's2-tier-frame': `${fmt(t.placed)} players` };
  return (
    <>
      <Section title="For everyone who played" sub="The more you played, the more you get. Everything stacks.">
        {EVERYONE.map((a) => (
          <Tile
            key={a.id}
            award={a}
            wins={[]}
            pack={pack}
            onPick={onPick}
            art={
              a.id === 's2-badge' ? <Season2Badge size={70} /> :
              a.id === 's2-tier-frame' ? <PlayerCard player={{ ...sample, tier: 'Captain', rp: 5200 }} ids={[]} plain className="w-[70px]" /> :
              <PlayerCard player={sample} ids={[a.id === 's2-frame-live' ? 's2-frame-live' : 's2-frame']} plain={false} className="w-[70px]" />
            }
          />
        ))}
        <div className="flex flex-col justify-center rounded-2xl border border-dashed border-white/15 p-3 text-[12px] text-white/60">
          {Object.entries(everyoneCount).map(([id, n]) => (
            <div key={id} className="flex justify-between gap-2 py-0.5"><span>{s2Award(id)?.name}</span><b className="text-white">{n}</b></div>
          ))}
          <div className="flex justify-between gap-2 py-0.5"><span>GOAT (gold frame)</span><b className="text-white">{t.goat}</b></div>
        </div>
      </Section>
      <Section title="Season 2 trophies" sub="Lifted on the night. One player each (Team of the Season: 11).">
        {TROPHIES_S2.map((a) => <Tile key={a.id} award={a} wins={winsOf(a.id)} pack={pack} onPick={onPick} />)}
      </Section>
      <TotsSection pack={pack} />
      <Section title="Champion of every game" sub="No. 1 of each game's Season 2 table.">
        {GAME_CUPS.map((a) => <Tile key={a.id} award={a} wins={winsOf(a.id)} pack={pack} onPick={onPick} />)}
      </Section>
      <Section title="Special medals" sub="The season's stories.">
        {MEDALS.map((a) => <Tile key={a.id} award={a} wins={winsOf(a.id)} pack={pack} onPick={onPick} />)}
      </Section>
    </>
  );
}

/* ── 2. the profile, web and phone ───────────────────────────────────── */

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/[0.06] px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wide text-white/50">{label}</div>
      <div className="font-poppins text-base font-black tabular-nums text-white">{value}</div>
    </div>
  );
}

function HonourTile({ award, win, compact, frameCard }: { award: S2Award; win?: S2Win; compact: boolean; frameCard: (live: boolean | 'tier') => ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-white/[0.05] p-2 text-center" data-s2-honour={award.id}>
      <div className={cn('flex items-end justify-center', compact ? 'h-16' : 'h-20')}>
        {award.id === 's2-tier-frame' ? frameCard('tier') : <AwardArt award={award} size={compact ? 44 : 54} country={win?.country} frameCard={frameCard} />}
      </div>
      <div className="mt-1 line-clamp-2 text-[11px] font-extrabold leading-tight text-white">{award.name}</div>
      {win && <div className="mt-0.5 line-clamp-2 text-[9.5px] leading-tight text-white/55">{win.stat}</div>}
    </div>
  );
}


export function Profile({ pack, nick, phone }: { pack: S2Pack; nick: string; phone: boolean }) {
  const p = pack.players[nick] ?? Object.values(pack.players)[0];
  const { ids, wins } = awardsOf(pack, p.nick);
  const title = bestTitle(ids);
  // One Season 2 frame on the shelf: the animated one replaces the plain one.
  const honours = ids.map(s2Award).filter((a): a is S2Award => !!a && !(a.id === 's2-frame' && ids.includes('s2-frame-live')));
  const big = honours.filter((a) => a.s2 !== 'everyone');
  const everyone = honours.filter((a) => a.s2 === 'everyone');
  const ordered = [...nightOrder(big.map((a) => a.id)).reverse(), ...everyone];
  const card = <PlayerCard player={p} ids={ids} className={phone ? 'w-[150px]' : 'w-[200px]'} />;
  // The frame tiles show their own card in that frame (an empty frame read as a missing picture).
  const miniCard = (live: boolean | 'tier') =>
    live === 'tier' ? <PlayerCard player={p} ids={[]} plain className={phone ? 'w-[40px]' : 'w-[50px]'} /> : <PlayerCard player={p} ids={live ? ['s2-frame', 's2-frame-live'] : ['s2-frame']} className={phone ? 'w-[40px]' : 'w-[50px]'} />;
  const identity = (
    <div className={cn('flex flex-col', phone ? 'items-center text-center' : 'items-start')}>
      <div className="flex items-center gap-2 font-poppins text-2xl font-black text-white">
        <Flag code={p.country} className="size-5" /> {p.nick}
      </div>
      <PlayerTitle title={title} size="md" className="mt-1.5" />
      <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-white/55">
        <Season2Badge size={16} /> Season 2 · {p.joined ? `joined ${new Date(p.joined).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}` : 'player'}
        {p.club ? ` · ${p.club}` : ''}
      </div>
    </div>
  );
  const stats = (
    <div className={cn('grid gap-2', phone ? 'grid-cols-3' : 'grid-cols-4')}>
      <StatChip label="Days played" value={`${fmt(p.days)} / ${pack.seasonDays ?? 143}`} />
      <StatChip label="Games played" value={fmt(p.plays)} />
      <StatChip label="Final rank" value={p.tier ? tierLabel(p.tier) : '–'} />
      {!phone && <StatChip label="Different games" value={fmt(p.games)} />}
    </div>
  );
  const shelf = (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 font-poppins text-sm font-black uppercase tracking-wide text-white">
          <TrophyIcon className="size-4 text-brand-yellow" /> Season 2 honours
        </h3>
        <span className="text-[11px] text-white/45">{ordered.length} items</span>
      </div>
      <div className={cn('grid gap-2', phone ? 'grid-cols-3' : 'grid-cols-5')}>
        {ordered.map((a) => <HonourTile key={a.id} award={a} win={wins.find((w) => w.award === a.id)} compact={phone} frameCard={miniCard} />)}
      </div>
    </div>
  );
  return (
    <div className="min-h-full font-poppins" style={{ background: NAVY }} data-s2-profile={phone ? 'phone' : 'web'}>
      {/* A band in the season's colours behind the card. */}
      <div className="h-16" style={{ background: NAVY_2, borderBottom: `3px solid ${GOLD}` }} />
      {phone ? (
        <div className="-mt-10 flex flex-col items-center gap-4 px-4 pb-6">
          {card}
          {identity}
          {stats}
          {shelf}
        </div>
      ) : (
        <div className="-mt-10 grid grid-cols-[220px_1fr] gap-8 px-8 pb-8">
          <div className="flex flex-col items-center gap-3">{card}</div>
          <div className="flex flex-col gap-5 pt-12">
            {identity}
            {stats}
            {shelf}
          </div>
        </div>
      )}
    </div>
  );
}

function Device({ label, width, children }: { label: string; width: number; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-[11px] font-bold uppercase tracking-wide text-white/50">{label}</span>
      <div className="overflow-hidden rounded-[22px] border border-white/15" style={{ width }}>{children}</div>
    </div>
  );
}

/* ── 3. the login moment ─────────────────────────────────────────────── */

type Step = { kind: 'over' } | { kind: 'badge' } | { kind: 'frame'; live: boolean } | { kind: 'night'; award: S2Award } | { kind: 'reveal'; award: S2Award } | { kind: 'boards' } | { kind: 'done' };

function stepsFor(ids: string[], skipIntro = false, boards = 0): Step[] {
  const steps: Step[] = skipIntro ? [{ kind: 'badge' }] : [{ kind: 'over' }, { kind: 'badge' }];
  if (ids.includes('s2-frame')) steps.push({ kind: 'frame', live: ids.includes('s2-frame-live') });
  for (const a of nightOrder(ids)) {
    // Awards Night (lifted on stage) only for the season's trophies; game cups and medals reveal straight away, or a
    // player with five cups sits through five stage scenes.
    if (a.s2 === 'trophy') steps.push({ kind: 'night', award: a });
    steps.push({ kind: 'reveal', award: a });
  }
  // The season's country / club board trophies (event awards), shown here instead of their own ceremony.
  if (boards > 0) steps.push({ kind: 'boards' });
  steps.push({ kind: 'done' });
  return steps;
}

const pop = { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -16 }, transition: { type: 'spring' as const, stiffness: 260, damping: 24 } };

function NextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="mt-6 h-12 w-full max-w-xs rounded-2xl font-poppins text-sm font-black uppercase tracking-wide" style={{ background: GOLD, color: NAVY }} data-s2-next>
      {children}
    </button>
  );
}

export function LoginMoment({ pack, nick, onDone, skipIntro = false, play, onWear }: { pack: S2Pack; nick: string; onDone: () => void; skipIntro?: boolean; play?: (s: Sfx, v?: number) => void; /** The last button: wear the new title (then onDone). */ onWear?: (titleAwardId: string) => Promise<void> | void }) {
  const p = pack.players[nick] ?? Object.values(pack.players)[0];
  const { ids, wins } = useMemo(() => awardsOf(pack, p.nick), [pack, p.nick]);
  const boards = useMemo(() => (pack.boards ?? []).flatMap((b) => { const trophy = parseBoardTrophySlug(b.eventSlug); return trophy ? [{ ...b, trophy }] : []; }), [pack.boards]);
  const steps = useMemo(() => stepsFor(ids, skipIntro, boards.length), [ids, skipIntro, boards.length]);
  const [i, setI] = useState(0);
  const step = steps[i];
  const next = () => (i + 1 < steps.length ? setI(i + 1) : onDone());
  const you = useMemo(() => ({ look: lookOf(p), nick: p.nick.toUpperCase(), stadium: 'floodlit' as const }), [p]);
  const T = useSeasonText();
  const M = T.c.moment;
  const season = pack.season ?? 2;
  const title = bestTitle(ids, T, wins, season);
  const momentRoot = useRef<HTMLDivElement>(null);
  useEffect(() => { momentRoot.current?.focus(); }, [i]);
  // A cue as each reward comes in (the Wrapped's sound; silent without it).
  useEffect(() => {
    if (!play) return;
    const cue: Sfx | null =
      step.kind === 'badge' ? 'unlock' : step.kind === 'frame' ? 'sign' : step.kind === 'night' ? 'cheer' : step.kind === 'done' ? 'win' :
      step.kind === 'reveal' ? (step.award.s2 === 'medal' ? 'sign' : 'star') : null;
    if (cue) play(cue, cue === 'cheer' ? 0.6 : 0.5);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per step
  }, [i]);

  if (step.kind === 'night') return <HonourStage key={i} award={localAward(step.award, T, season)} you={you} onDone={next} />;

  return (
    <div ref={momentRoot} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.f(M.yourSeason, { season })} className="fixed inset-0 z-[90] flex flex-col items-center overflow-y-auto px-5 pb-12 pt-14 font-poppins text-white outline-none" style={{ background: NAVY }} data-s2-moment={step.kind}>
      <button type="button" onClick={onDone} className="absolute right-4 top-4 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase text-white/70">{M.skip}</button>
      <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: GOLD }} />
      <AnimatePresence mode="wait">
        {step.kind === 'over' && (
          <motion.div key="over" {...pop} className="my-auto flex w-full max-w-md flex-col items-center text-center sm:origin-center sm:scale-[1.25]">
            <div className="text-[11px] font-black uppercase tracking-[0.3em]" style={{ color: GOLD_LIGHT }}>{T.c.wrapped.fullTime}</div>
            <h1 className="mt-2 text-4xl font-black leading-none sm:text-5xl">{T.f(M.overTitle, { season })}</h1>
            <p className="mt-2 text-sm text-white/60">{T.f(M.thanks, { from: pack.seasonFrom ? T.day(pack.seasonFrom) : S2.from, to: pack.seasonFrom ? T.day(new Date(Date.parse(pack.seasonFrom) + ((pack.seasonDays ?? 143) - 1) * 86_400_000).toISOString()) : S2.to, nick: p.nick })}</p>
            <div className="mt-6 grid w-full grid-cols-3 gap-2">
              {[
                [M.daysPlayed, T.num(p.days)],
                [M.gamesPlayed, T.num(p.plays)],
                [M.finalRank, p.tier ? tierLabel(p.tier) : '–'],
              ].map(([l, v], k) => (
                <motion.div key={l} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + k * 0.15 }} className="rounded-2xl p-3" style={{ background: NAVY_2 }}>
                  <div className="text-[10px] font-bold uppercase tracking-wide text-white/50">{l}</div>
                  <div className="mt-1 text-xl font-black tabular-nums">{v}</div>
                </motion.div>
              ))}
            </div>
            <NextButton onClick={next}>{M.seeRewards}</NextButton>
          </motion.div>
        )}
        {step.kind === 'badge' && (
          <motion.div key="badge" {...pop} className="my-auto flex w-full max-w-md flex-col items-center text-center sm:origin-center sm:scale-[1.25]">
            <div className="relative flex size-44 items-center justify-center">
              <motion.span className="absolute size-40 rounded-full" style={{ border: `4px solid ${GOLD}` }} initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 1.25, opacity: 0 }} transition={{ delay: 0.55, duration: 0.7 }} />
              <motion.div initial={{ y: -260, rotate: -18, scale: 1.4 }} animate={{ y: 0, rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 15, delay: 0.15 }}>
                <Season2Badge size={130} />
              </motion.div>
            </div>
            <div className="mt-4 text-[11px] font-black uppercase tracking-[0.25em] text-white/50">{T.f(M.everyPlayer, { season })}</div>
            <h2 className="mt-1 text-3xl font-black">{T.f(M.badgeTitle, { season })}</h2>
            <div className="mt-2"><PlayerTitle title={{ text: titleText(T, 's2-badge', wins, season), seal: 'bronze' }} /></div>
            <p className="mt-2 text-sm text-white/60">{T.f(M.badgeLine, { season })}</p>
            <NextButton onClick={next}>{M.next}</NextButton>
          </motion.div>
        )}
        {step.kind === 'frame' && (
          <motion.div key="frame" {...pop} className="my-auto flex w-full max-w-md flex-col items-center text-center sm:origin-center sm:scale-[1.25]" style={{ perspective: 900 }}>
            <motion.div initial={{ rotateY: 180, scale: 0.7 }} animate={{ rotateY: 0, scale: 1 }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}>
              <PlayerCard player={p} ids={step.live ? ['s2-frame', 's2-frame-live'] : ['s2-frame']} plain={false} className="w-[180px]" />
            </motion.div>
            <div className="mt-4 text-[11px] font-black uppercase tracking-[0.25em] text-white/50">{step.live ? T.f(M.playedDays, { n: T.num(p.days) }) : M.playedFive}</div>
            <h2 className="mt-1 text-3xl font-black">{step.live ? T.f(M.regularTitle, { season }) : T.f(M.frameTitle, { season })}</h2>
            <p className="mt-2 text-sm text-white/60">{step.live ? T.f(M.regularLine, { season }) : T.f(M.frameLine, { season })}</p>
            <NextButton onClick={next}>{M.next}</NextButton>
          </motion.div>
        )}
        {step.kind === 'reveal' && (
          <motion.div key={`reveal-${step.award.id}`} {...pop} className="my-auto flex w-full max-w-md flex-col items-center text-center sm:origin-center sm:scale-[1.25]">
            {step.award.id === 's2-tots' ? (
              <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="flex w-full justify-center">
                <TotsPitch pack={pack} you={p.nick} compact />
              </motion.div>
            ) : (
            <motion.div
              className="flex h-48 items-end justify-center"
              initial={step.award.trophy ? { scale: 0.6, opacity: 0 } : { y: -220, rotate: 25 }}
              animate={step.award.trophy ? { scale: 1, opacity: 1 } : { y: 0, rotate: [25, -10, 6, 0] }}
              transition={step.award.trophy ? { type: 'spring', stiffness: 220, damping: 16 } : { duration: 1.1, times: [0, 0.55, 0.8, 1] }}
            >
              <AwardArt award={step.award} size={120} country={wins.find((w) => w.award === step.award.id)?.country} />
            </motion.div>
            )}
            <div className="mt-4 text-[11px] font-black uppercase tracking-[0.25em]" style={{ color: GOLD_LIGHT }}>
              {T.f(step.award.s2 === 'game' ? M.labelGame : step.award.s2 === 'medal' ? M.labelMedal : M.labelTrophy, { season })}
            </div>
            <h2 className="mt-1 text-3xl font-black leading-tight">{localAward(step.award, T, season).name}</h2>
            <p className="mt-2 text-sm text-white/70">{revealLine(localAward(step.award, T, season), wins, pack, p.nick, T)}</p>
            <ul className="mt-4 w-full space-y-1.5 text-left">
              {step.award.items.map((it) => (
                <li key={it.name} className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px]" style={{ background: NAVY_2 }}>
                  <span className="rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase" style={{ background: GOLD, color: NAVY }}>{T.c.items[it.kind as keyof typeof T.c.items] ?? it.kind.replace('_', ' ')}</span>
                  {it.kind === 'title' ? titleText(T, step.award.id, wins, season) : localAward(step.award, T, season).name}
                </li>
              ))}
            </ul>
            <NextButton onClick={next}>{i + 2 < steps.length ? M.next : M.finish}</NextButton>
          </motion.div>
        )}
        {step.kind === 'boards' && (
          <motion.div key="boards" {...pop} className="my-auto flex w-full max-w-md flex-col items-center text-center sm:origin-center sm:scale-[1.1]">
            <div className="text-[11px] font-black uppercase tracking-[0.25em]" style={{ color: GOLD_LIGHT }}>{T.f(M.labelTrophy, { season })}</div>
            <div className="mt-4 w-full space-y-3 text-left">
              {boards.map((b) => <BoardTrophyCard key={b.id} trophy={b.trophy} place={b.place as 1 | 2 | 3} flat />)}
            </div>
            <NextButton onClick={next}>{M.next}</NextButton>
          </motion.div>
        )}
        {step.kind === 'done' && (
          <motion.div key="done" {...pop} className="my-auto flex w-full max-w-md flex-col items-center text-center sm:origin-center sm:scale-[1.25]">
            <PlayerCard player={p} ids={ids} className="w-[160px]" />
            <h2 className="mt-4 text-3xl font-black">{T.f(M.yourSeason, { season })}</h2>
            <div className="mt-2"><PlayerTitle title={title} /></div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {ids.map(s2Award).filter((a): a is S2Award => !!a && a.id !== 's2-tier-frame' && !(a.id === 's2-frame' && ids.includes('s2-frame-live'))).map((a) => (
                <div key={a.id} className="flex h-16 w-14 items-end justify-center" title={a.name}>
                  <AwardArt award={a} size={40} country={wins.find((w) => w.award === a.id)?.country} frameCard={(live) => <PlayerCard player={p} ids={live ? ['s2-frame', 's2-frame-live'] : ['s2-frame']} className="w-[36px]" />} />
                </div>
              ))}
            </div>
            <NextButton onClick={async () => { await onWear?.(title.id); onDone(); }}>{T.f(M.wear, { title: title.text })}</NextButton>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="absolute bottom-4 flex gap-1.5">
        {steps.map((_, k) => <span key={k} className="h-1.5 w-4 rounded-full" style={{ background: k <= i ? GOLD : 'rgba(255,255,255,0.15)' }} />)}
      </div>
    </div>
  );
}

/** Under the award's name: why they won it (Team of the Season: their position and the stat that put them there). */
function revealLine(award: S2Award, wins: S2Win[], pack: S2Pack, nick: string, T: SeasonText = seasonText('en')): string {
  if (award.id === 's2-tots') {
    const t = pack.tots?.find((x) => x.nick === nick);
    const spot = t && TOTS_POSITIONS.find((s) => s.slot === t.slot);
    if (t && spot) {
      const game = T.game(SLOT_GAME[spot.slot] ?? '');
      const M = T.c.moment;
      if (spot.slot === 'mgr') return T.f(M.totsManager, { game, stat: t.stat });
      if (spot.pos === 'SUB') return T.f(M.totsBench, { game, stat: t.stat });
      return T.f(M.totsPlace, { role: T.c.roles[spot.slot as keyof typeof T.c.roles] ?? spot.role, pos: spot.pos, game, stat: t.stat });
    }
  }
  return wins.find((w) => w.award === award.id)?.stat ?? award.how;
}

/** Prototype clock: which day after the close the player opens Quizball. */
function DayPicker({ value, onChange }: { value: number; onChange: (d: number) => void }) {
  return (
    <div className="flex items-center rounded-full bg-white/5 p-1 text-xs font-bold" data-day-picker>
      {([[0, 'Close day'], [7, '+7 days'], [13, 'Day 14 (last)'], [14, '+15 days (gone)']] as const).map(([d, label]) => (
        <button key={d} type="button" onClick={() => onChange(d)} className={cn('rounded-full px-3 py-1.5', value === d ? 'bg-white text-slate-950' : 'text-white/60')}>{label}</button>
      ))}
    </div>
  );
}

/** Every emblem large, on its disc (design review). */
function EmblemSheet() {
  const games = [...GAME_CUPS.map((c) => ({ id: c.id.replace('s2-cup-', ''), name: c.gameName ?? c.name, color: GAME_COLOR[c.id.replace('s2-cup-', '')] })), { id: 'peoples', name: "People's Champion", color: GAME_COLOR.peoples }];
  const medals = MEDALS.filter((m) => m.icon && m.icon !== 'armband' && m.icon !== 'flag').map((m) => ({ id: m.icon!, name: m.name, color: m.enamel! }));
  const Disc = ({ id, name, color }: { id: string; name: string; color: string }) => (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-white/[0.04] p-3" data-emblem-tile={id}>
      <span className="flex size-28 items-center justify-center rounded-full" style={{ background: color, border: `4px solid ${GOLD}` }}>
        <Emblem id={id} className="size-[78%]" />
      </span>
      <span className="text-center text-[12px] font-bold text-white/80">{name}</span>
    </div>
  );
  return (
    <div className="mt-6">
      <h2 className="font-poppins text-lg font-black">Game emblems (on each champion&apos;s cup)</h2>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">{games.map((g) => <Disc key={g.id} {...g} />)}</div>
      <h2 className="mt-8 font-poppins text-lg font-black">Medal emblems</h2>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">{medals.map((g) => <Disc key={g.id} {...g} />)}</div>
      <h2 className="mt-8 font-poppins text-lg font-black">Season award frames</h2>
      <div className="mt-3 flex flex-wrap gap-4" data-frame-looks>
        {(['member', 'regular', 'champion', 'tots'] as const).map((look) => (
          <div key={look} className="flex flex-col items-center gap-2">
            <div className="relative h-[256px] w-[160px]"><Season2Frame look={look} /></div>
            <span className="text-xs font-bold text-white/70">{look}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── the lab ─────────────────────────────────────────────────────────── */

const TABS = [
  { id: 'awards', label: 'The awards' },
  { id: 'real', label: 'On the real profile' },
  { id: 'profile', label: 'Their profile (web + phone)' },
  { id: 'login', label: 'When they log in' },
  { id: 'emblems', label: 'Emblems' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export function Season2Lab({ tab: tab0 = 'awards', player: player0, autoplay = false }: { tab?: Tab; player?: string; autoplay?: boolean }) {
  const pack = useSeason2Pack();
  const [tab, setTab] = useState<Tab>(tab0);
  const [nick, setNick] = useState<string | null>(player0 ?? null);
  const [playing, setPlaying] = useState(autoplay);
  const [asOwner, setAsOwner] = useState(true);
  const [replay, setReplay] = useState(false);
  // Prototype clock: the day the player opens Quizball (the Wrapped is open 14 days from the close).
  const [dayAfter, setDayAfter] = useState(0);
  const now = new Date(S2_CLOSED_AT.getTime() + dayAfter * 86_400_000 + 3_600_000);
  if (!pack) return <div className="min-h-dvh" style={{ background: NAVY }} />;
  const winners = [...new Set(pack.wins.map((w) => w.nick))];
  const current = nick && pack.players[nick] ? nick : winners[0] ?? Object.keys(pack.players)[0];
  const pick = (n: string) => {
    setNick(n);
    setTab('profile');
  };
  const picker = (
    <label className="flex w-full max-w-xl items-center gap-2 text-[12px] text-white/70">
      Player
      <select value={current} onChange={(e) => setNick(e.target.value)} className="w-full min-w-0 truncate rounded-lg bg-white/10 px-2 py-1 text-white" data-s2-player>
        {Object.values(pack.players).sort((a, b) => pack.wins.filter((w) => w.nick === b.nick).length - pack.wins.filter((w) => w.nick === a.nick).length).map((p) => (
          <option key={p.nick} value={p.nick} style={{ background: NAVY }}>
            {p.nick} · {pack.wins.filter((w) => w.nick === p.nick).map((w) => s2Award(w.award)?.name).join(', ') || 'no special award'}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="min-h-dvh overflow-x-hidden px-4 py-6 font-poppins text-white sm:px-8" style={{ background: '#070D1F' }} data-s2-lab={pack.real ? 'real' : 'sample'}>
      <div className="mx-auto max-w-[1500px]">
        <div className="flex flex-wrap items-center gap-3">
          <Season2Badge size={34} />
          <h1 className="text-2xl font-black">Season 2 awards</h1>
          <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-black uppercase', pack.real ? 'bg-brand-green text-white' : 'bg-white/10 text-white/60')}>
            {pack.real ? 'real winners (local data)' : 'invented sample'}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={cn('rounded-full px-4 py-1.5 text-[13px] font-bold', tab === t.id ? 'text-slate-950' : 'bg-white/[0.07] text-white/70')} style={tab === t.id ? { background: GOLD } : undefined} data-s2-tab={t.id}>
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'awards' && <AwardsView pack={pack} onPick={pick} />}
        {tab === 'emblems' && <EmblemSheet />}
        {tab === 'real' && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-3">
              {picker}
              <div className="flex rounded-full bg-white/5 p-1 text-xs font-bold" data-view-as>
                {([[true, 'Their own profile'], [false, 'Someone else visiting']] as const).map(([own, label]) => (
                  <button key={label} type="button" onClick={() => setAsOwner(own)} className={cn('rounded-full px-3 py-1.5', asOwner === own ? 'bg-white text-slate-950' : 'text-white/60')}>{label}</button>
                ))}
              </div>
              <DayPicker value={dayAfter} onChange={setDayAfter} />
            </div>
            <div className="mt-4">
              <RealProfile
                key={current}
                pack={pack}
                nick={current}
                onReplay={() => { setReplay(true); setPlaying(true); }}
                asOwner={asOwner}
                now={now}
                frameCard={(live) =>
                  live === 'tier' ? <PlayerCard player={pack.players[current]} ids={[]} plain className="w-[34px]" /> : <PlayerCard player={pack.players[current]} ids={live ? ['s2-frame', 's2-frame-live'] : ['s2-frame']} className="w-[34px]" />
                }
              />
            </div>
          </div>
        )}
        {tab === 'profile' && (
          <div className="mt-6">
            {picker}
            <div className="mt-4 flex flex-wrap items-start gap-6">
              <Device label="Phone · 390" width={390}><Profile pack={pack} nick={current} phone /></Device>
              <Device label="Web · 1000" width={1000}><Profile pack={pack} nick={current} phone={false} /></Device>
            </div>
          </div>
        )}
        {tab === 'login' && (
          <div className="mt-6 flex flex-col items-start gap-4">
            {picker}
            <p className="max-w-xl text-sm text-white/60">
              The first time they open Quizball after the season closes: their Season 2 Wrapped (days, games, favourites, streak, time,
              rival, biggest day, personality), then the Season 2 badge (everyone), the frame (5+ days, animated for 20+), each award —
              trophies are lifted on the Awards Night — and their new card with the title to wear. Sound on.
            </p>
            <DayPicker value={dayAfter} onChange={setDayAfter} />
            <button type="button" onClick={() => { setReplay(false); setPlaying(true); }} className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-black uppercase" style={{ background: GOLD, color: NAVY }} data-s2-play>
              <Play className="size-4" /> Play it for {current}
            </button>
          </div>
        )}
      </div>
      {playing &&
        (hasWrapped(pack.players[current]) && wrappedOpen(now) ? (
          <Season2Wrapped
            key={current}
            pack={pack}
            nick={current}
            replay={replay}
            onDone={() => setPlaying(false)}
            rewards={(sound, done) => <LoginMoment pack={pack} nick={current} onDone={done} skipIntro play={sound.play} />}
          />
        ) : (
          <LoginMoment key={current} pack={pack} nick={current} onDone={() => setPlaying(false)} />
        ))}
    </div>
  );
}
