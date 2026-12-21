'use client';

/**
 * Season 2 art: the badge every Season 2 player gets, the Season 2 card frame (and its animated "Regular" version),
 * the special medals, and one entry point that draws any Season 2 award. Flat colours only (owner rule): no glows, no
 * gradients standing in for light; the animated frame's shine is a flat pale stripe that travels round the rim.
 */

import { useId, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { Emblem } from './emblems';
import { CARD_PATH } from '@/features/flair/cardShape';
import { insetTransform } from '@/features/flair/art/band';
import { TROPHIES } from '@/features/awards/art/trophies';
import { CountryFlag } from '@/components/CountryFlag';
import { cn } from '@/lib/utils';
import type { MedalIcon, S2Award } from './catalog';

export const NAVY = '#0B1530';
export const NAVY_2 = '#16285A';
export const GOLD = '#D4AF37';
export const GOLD_LIGHT = '#F1D77A';
export const GOLD_DARK = '#A8841F';

/** Every Season 2 player's badge: a navy shield, a gold rim, a big "2", the "SEASON" ribbon. */
export function Season2Badge({ className, size = 64 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 64 72" width={size} height={(size * 72) / 64} className={className} role="img" aria-label="Season 2 badge" data-s2-badge>
      <path d="M32 3 L58 11 V34 C58 51 46 62 32 69 C18 62 6 51 6 34 V11 Z" fill={GOLD_DARK} />
      <path d="M32 6 L55 13 V34 C55 49 44 59 32 65.5 C20 59 9 49 9 34 V13 Z" fill={GOLD} />
      <path d="M32 10 L51 16 V34 C51 47 42 55.5 32 61 C22 55.5 13 47 13 34 V16 Z" fill={NAVY} />
      <path d="M32 13.5 l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill={GOLD_LIGHT} />
      <text x="32" y="47" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="900" fontSize="25" fill={GOLD_LIGHT}>2</text>
      <rect x="4" y="48" width="56" height="11" rx="2" fill={GOLD} />
      <path d="M4 48 L0 53.5 L4 59 Z M60 48 L64 53.5 L60 59 Z" fill={GOLD_DARK} />
      <text x="32" y="56.3" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="6.4" letterSpacing="1.2" fill={NAVY}>SEASON</text>
    </svg>
  );
}

export type SeasonFrameLook = 'member' | 'regular' | 'champion' | 'tots';

const SILVER = '#C9D1DC';
const SILVER_DARK = '#8C97A6';
const PITCH = '#1C7A45';
const PITCH_DARK = '#145C34';

/**
 * A season award's card frame (200 × 320, the earned frames' layout: figure 33–168, name plate from 165, medallion at
 * 284). Four looks, each told apart at a glance:
 * - member (5+ days): navy, a silver rim — the plain one;
 * - regular (20+ days): navy, a gold rim with a light running round it;
 * - champion: solid gold, three stars on the tab, a laurel under the plate;
 * - tots: a pitch (stripes, halfway line, centre circle) inside a gold rim.
 */
export function Season2Frame({ layout = "classic", live, look, tab, medallion = 'S2', season = 2, still = false }: { layout?: "classic" | "player" | "row"; live?: boolean; look?: SeasonFrameLook; tab?: string; medallion?: string; season?: number; /** No motion (static previews, rows). */ still?: boolean }) {
  const kind: SeasonFrameLook = look ?? (live ? 'regular' : 'member');
  const reduce = useReducedMotion();
  const moving = !still && !reduce;
  const rim = kind === 'member' ? SILVER : GOLD;
  const rimDark = kind === 'member' ? SILVER_DARK : GOLD_DARK;
  const body = kind === 'champion' ? GOLD : kind === 'tots' ? PITCH : NAVY;
  const digit = kind === 'champion' ? GOLD_DARK : kind === 'tots' ? PITCH_DARK : NAVY_2;
  const plate = kind === 'champion' ? GOLD_DARK : kind === 'tots' ? PITCH_DARK : NAVY_2;
  const words = tab ?? (kind === 'champion' ? `S${season} CHAMPION` : kind === 'tots' ? `TEAM OF THE SEASON S${season}` : `SEASON ${season}`);
  const wide = words.length > 10;
  const clip = useId();
  return (
    <svg viewBox="0 0 200 320" className="absolute inset-0 size-full" aria-hidden data-s2-frame={kind}>
      <defs>
        <clipPath id={clip}><path d={CARD_PATH} transform={insetTransform(7)} /></clipPath>
      </defs>
      <path d={CARD_PATH} fill={rimDark} />
      <path d={CARD_PATH} fill={body} transform={insetTransform(7)} />
      {kind === 'tots' && (
        <g clipPath={`url(#${clip})`} opacity="0.9">
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="0" y={20 + i * 50} width="200" height="25" fill={PITCH_DARK} opacity="0.55" />)}
          <line x1="16" y1="160" x2="184" y2="160" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" />
          <circle cx="100" cy="160" r="28" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" />
          <rect x="60" y="22" width="80" height="34" fill="none" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" />
        </g>
      )}
      {kind === 'champion' && (
        <path d={CARD_PATH} fill="none" stroke={GOLD_LIGHT} strokeOpacity="0.55" strokeWidth="2" transform={insetTransform(14)} />
      )}
      {/* The big season number behind the figure. */}
      {kind !== 'tots' && (
        <text x="100" y="168" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="900" fontSize="190" fill={digit} opacity={kind === 'champion' ? 0.45 : 1}>{season}</text>
      )}
      <path d={CARD_PATH} fill="none" stroke={rim} strokeWidth="5" transform={insetTransform(2.5)} />
      {kind === 'regular' && (
        <path d={CARD_PATH} fill="none" stroke={GOLD_LIGHT} strokeWidth="5" strokeLinecap="round" pathLength={100} strokeDasharray="9 91" transform={insetTransform(2.5)}>
          {moving && <animate attributeName="stroke-dashoffset" from="0" to="-100" dur="4.5s" repeatCount="indefinite" />}
        </path>
      )}
      {/* The tab at the top (stars on the Champion's). */}
      <path d={wide ? 'M40 3 H160 L154 21 H46 Z' : 'M62 3 H138 L132 21 H68 Z'} fill={kind === 'champion' ? NAVY : rim} />
      <text x="100" y="15.6" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize={words.length > 14 ? 7 : 8.4} letterSpacing={words.length > 14 ? 1 : 2} fill={kind === 'champion' ? GOLD_LIGHT : NAVY}>{words}</text>
      {kind === 'champion' && (layout === 'classic' ? [84, 100, 116] : [60, 100, 140]).map((x) => (
        <path key={x} transform={`translate(${x - 6} ${layout === 'classic' ? 26 : 20}) scale(0.75)`} d="M8 0 l2.35 4.76 5.25.77-3.8 3.7.9 5.23L8 11.99l-4.7 2.47.9-5.23-3.8-3.7 5.25-.77z" fill={GOLD_LIGHT} stroke={GOLD_DARK} strokeWidth="1" />
      ))}
      {/* Player cards reserve the top 64% for the avatar. Tiny rows need no empty plate. */}
      {layout !== 'row' && <g transform={layout === 'player' ? 'translate(0 37)' : undefined}>
      <rect x="16" y="165" width="168" height="54" rx="7" fill={plate} />
      <rect x="16" y="165" width="168" height="2.4" fill={kind === 'champion' ? NAVY : rim} />
      <rect x="16" y="216.6" width="168" height="2.4" fill={kind === 'champion' ? NAVY : rim} />
      </g>}
      {layout !== 'row' && <g transform={layout === 'player' ? 'translate(0 184) scale(1 .32)' : undefined}>
      {kind === 'champion' ? (
        // A laurel instead of the chevrons.
        <g fill="none" stroke={NAVY} strokeWidth="3" strokeLinecap="round">
          <path d="M100 272 C80 266 66 252 62 234" />
          <path d="M100 272 C120 266 134 252 138 234" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <path d={`M${70 + i * 7} ${246 + i * 6} l-9 -4`} />
              <path d={`M${130 - i * 7} ${246 + i * 6} l9 -4`} />
            </g>
          ))}
        </g>
      ) : (
        [0, 1, 2].map((i) => (
          <path key={i} d={`M${54 + i * 10} ${250 + i * 6} L100 ${272 + i * 6} L${146 - i * 10} ${250 + i * 6}`} fill="none" stroke={i === 1 ? rim : rimDark} strokeWidth="3" strokeLinejoin="round" />
        ))
      )}
      </g>}
      <circle cx="100" cy="284" r="17" fill={kind === 'champion' ? NAVY : rimDark} />
      <circle cx="100" cy="284" r="14" fill={kind === 'champion' ? GOLD_LIGHT : rim} />
      <text x="100" y="289.2" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="900" fontSize="13" fill={NAVY}>{medallion}</text>
    </svg>
  );
}


/** A special medal: a two-tail ribbon in the award's colour, a gold disc, the enamel centre and its emblem. */
export function Medal({ icon, enamel, size = 72, country, className, label }: { icon: MedalIcon; enamel: string; size?: number; country?: string; className?: string; label?: string }) {
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: (size * 84) / 64 }} role="img" aria-label={label} data-s2-medal={icon}>
      <svg viewBox="0 0 64 84" className="absolute inset-0 size-full" aria-hidden>
        <path d="M14 0 H30 L36 34 H22 Z" fill={enamel} />
        <path d="M34 0 H50 L42 34 H28 Z" fill={enamel} />
        <path d="M21 0 H24 L31 34 H28 Z M40 0 H43 L36 34 H33 Z" fill="#FFFFFF" opacity="0.85" />
        <circle cx="32" cy="56" r="25" fill={GOLD_DARK} />
        <circle cx="32" cy="56" r="22" fill={GOLD} />
        <circle cx="32" cy="56" r="17" fill={enamel} />
        {icon === 'armband' && (
          <>
            <rect x="17" y="49" width="30" height="14" rx="3" fill="#FFFFFF" />
            <text x="32" y="60.5" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="900" fontSize="12" fill={enamel}>C</text>
          </>
        )}
      </svg>
      {icon !== 'armband' && icon !== 'flag' && !country && (
        <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: `${(56 / 84) * 100}%`, width: size * 0.42, height: size * 0.42 }}>
          <Emblem id={icon} className="size-full" />
        </span>
      )}
      {country && (
        <span className="absolute left-1/2 block -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full" style={{ top: `${(56 / 84) * 100}%`, width: size * 0.46, height: size * 0.46 }}>
          <CountryFlag code={country.toLowerCase()} shape="1x1" className="!block !size-full" style={{ backgroundSize: 'cover' }} />
        </span>
      )}
    </div>
  );
}

/** Each game's emblem and colour, on its champion's cup (so 18 cups don't look alike). */
export const GAME_COLOR: Record<string, string> = {
  'tic-tac-toe': '#1645FF',
  auction: '#D93A3A',
  tenable: '#0E9A97',
  'football-draft': '#1F9D55',
  'played-for-both': '#7A4CD9',
  minesweeper: '#E0457B',
  'what-minute': '#F07B2E',
  'darts-501': '#C2410C',
  'name-chain': '#0B7A75',
  'closest-wins': '#2563EB',
  clues: '#9333EA',
  codenames: '#334155',
  'dato-falso': '#B91C1C',
  connections: '#0891B2',
  horserace: '#65A30D',
  ultimo: '#A16207',
  'guess-the-goal': '#15803D',
  'daily-classics': '#4F46E5',
  peoples: '#1645FF',
};

/** A cup with a game's (or the people's) own emblem on a disc in its colour over the bowl. */
function EmblemCup({ cup, id }: { cup: ReactNode; id: string }) {
  return (
    <span className="relative inline-flex h-full items-end">
      {cup}
      <span className="absolute left-1/2 top-[11%] flex aspect-square w-[40%] -translate-x-1/2 items-center justify-center rounded-full" style={{ background: GAME_COLOR[id] ?? NAVY, border: `2px solid ${GOLD_LIGHT}` }}>
        <Emblem id={id} className="size-[78%]" />
      </span>
    </span>
  );
}

/** Any Season 2 award, drawn: its trophy (with the S2 or game plate), its medal, or the badge / frame everyone gets. */
export function AwardArt({ award, size = 72, country, frameCard }: { award: S2Award; size?: number; country?: string; frameCard?: (live: boolean) => ReactNode }) {
  if (award.trophy) {
    const T = TROPHIES[award.trophy as keyof typeof TROPHIES].Component;
    const cup = <T metal={award.metal ?? 'gold'} plate={award.plate} spot={award.trophy === 'team-of-season' ? 9 : undefined} className="h-full w-auto" title={award.name} />;
    const emblem = award.s2 === 'game' ? award.id.replace('s2-cup-', '') : award.id === 's2-peoples' ? 'peoples' : null;
    return emblem ? <EmblemCup cup={cup} id={emblem} /> : cup;
  }
  if (award.icon && award.enamel) return <Medal icon={award.icon} enamel={award.enamel} size={size} country={country} label={award.name} />;
  if (award.id === 's2-badge') return <Season2Badge size={size} />;
  if ((award.id === 's2-frame' || award.id === 's2-frame-live') && frameCard) return <>{frameCard(award.id === 's2-frame-live')}</>;
  return null;
}
