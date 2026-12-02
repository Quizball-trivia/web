/**
 * Invented seats and lots for the stage gallery (/dev/stage-games). The repository is public: no real player, club,
 * list or answer appears here — names are recombined from the playground's invented universe.
 */

import type { Footballer, PositionGroup, SeasonSnapshot } from '@/features/auction/types';
import { SNAPSHOT_STAT_STEPS } from '@/features/auction/data';
import { CLUB, NO_PORTRAIT, PLAYERS } from '@/features/playground/fixtures/universe';
import type { StoreFrameId } from '@/features/flair/catalog';
import type { CardAnimationId } from '@/features/card-animations/catalog';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import type { StageSeat } from '@/features/stage/MatchStage';
import type { AvatarCustomization } from '@/types/game';

/** The rivals, each wearing store items (bots wear store items only, as a person would). */
export const RIVAL_SEATS: StageSeat[] = [
  {
    name: 'Rival Inventado',
    look: { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_short_twists', shorts: 'shorts_navy', socks: 'socks_navy' },
    items: { celebration: 'samba', ball: 'classicred' as BallStyle, tifo: 'torch-wave', cardAnimation: 'big-wave', frame: { kind: 'store', id: 'frame_club_hoops' }, title: { kind: 'prestige', text: 'Never Over' } },
  },
  {
    name: 'Lola Brisa',
    look: { skin: 'skin_male_dark_alt', jersey: 'jersey_blue', hair: 'hair_boy_basic', shorts: 'shorts_black', socks: 'socks_black' },
    items: { celebration: 'heart', ball: 'classic' as BallStyle, tifo: 'scarf-wall', cardAnimation: 'groove', frame: { kind: 'store', id: 'frame_chalk' }, title: { kind: 'prestige', text: 'On Fire' } },
  },
  {
    name: 'Nube 77',
    look: { skin: 'skin_male_white', jersey: 'jersey_violet', hair: 'hair_cornrows' },
    items: { celebration: 'aeroplane', ball: 'classic' as BallStyle, tifo: 'paper-rain', cardAnimation: 'nod', frame: null, title: null },
  },
  {
    name: 'Trueno FC',
    look: { skin: 'skin_male_dark', jersey: 'jersey_yellow', hair: 'hair_boy_basic' },
    items: { celebration: 'dab', ball: 'classic' as BallStyle, tifo: 'flag-wave', cardAnimation: null, frame: { kind: 'store', id: 'frame_kickabout' }, title: null },
  },
  {
    name: 'Selva 10',
    look: { skin: 'skin_male_white', jersey: 'jersey_neon_training', hair: 'hair_short_twists' },
    items: { celebration: 'shush', ball: 'classic' as BallStyle, tifo: 'big-clap', cardAnimation: 'flex', frame: null, title: { kind: 'prestige', text: 'Party Starter' } },
  },
];

export interface YouPreset {
  look: AvatarCustomization;
  frame: StoreFrameId | null;
  cardAnimation: CardAnimationId | null;
  title: string | null;
}

/** Your kit, frame, card animation and title in the gallery (celebration, ball and tifo come from your locker). */
export const YOU_PRESET: YouPreset = {
  look: { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' },
  frame: 'frame_club_stripes',
  cardAnimation: 'keepy-ups',
  title: 'Hat-Trick Hero',
};

/* ── Auction: invented lots ──────────────────────────────────────────── */

const FIRST = PLAYERS.map((n) => n.split(' ')[0]);
const LAST = PLAYERS.map((n) => n.split(' ').slice(1).join(' '));
const CLUBS = Object.values(CLUB);
const SPLIT: [PositionGroup, number][] = [['GK', 8], ['DEF', 18], ['MID', 18], ['FWD', 16]];

function snapshots(i: number, pos: PositionGroup): SeasonSnapshot[] {
  return [0, 1, 2].map((k) => {
    const apps = 18 + ((i * 7 + k * 5) % 19);
    const attack = pos === 'FWD' ? 3 : pos === 'MID' ? 1.5 : 0.3;
    return {
      season: `20${18 + k}/${19 + k}`,
      league: 'Liga Aurora',
      age: 21 + ((i + k) % 11),
      apps,
      goals: pos === 'GK' ? 0 : Math.round((apps / 10) * attack + (i % 4)),
      assists: pos === 'GK' ? 0 : Math.round((apps / 12) * attack + ((i + k) % 3)),
      ...(pos === 'GK' ? { cleanSheets: 4 + ((i + k) % 9), conceded: 20 + ((i * 3) % 17) } : {}),
      valueEur: (8 + ((i * 13 + k * 9) % 52)) * 1_000_000,
    };
  });
}

/** Sixty invented lots across the four position groups, each with three invented seasons (the snapshot clues). */
export const INVENTED_LOTS: Footballer[] = (() => {
  const lots: Footballer[] = [];
  let i = 0;
  for (const [pos, count] of SPLIT) {
    for (let k = 0; k < count; k += 1, i += 1) {
      const snaps = snapshots(i, pos);
      lots.push({
        id: `inv-lot-${i}`,
        name: `${FIRST[i % FIRST.length]} ${LAST[(i * 5 + 3) % LAST.length]}`,
        positionGroup: pos,
        value: snaps[2].valueEur + (6 + (i % 9)) * 1_000_000,
        startingPrice: snaps[0].valueEur,
        clues: [...SNAPSHOT_STAT_STEPS],
        snapshots: snaps,
        nationality: 'Aurora',
        club: CLUBS[i % CLUBS.length],
        league: 'Liga Aurora',
        imageUrl: NO_PORTRAIT,
      });
    }
  }
  return lots;
})();
