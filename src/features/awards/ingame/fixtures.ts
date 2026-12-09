/**
 * Invented honour holders for the in-game view (public repo: invented nicknames and clubs only, from the playground's
 * invented universe). Bots never hold honours, so every computer seat here has an empty list.
 */

import type { Tier } from '@/features/flair/catalog';
import type { AvatarCustomization } from '@/types/game';
import type { Held } from './honours';

export interface Person {
  name: string;
  look: AvatarCustomization;
  country: string;
  rp: number;
  tier: Tier;
  honours: Held[];
  bot?: boolean;
}

const look = (skin: string, jersey: string, hair: string, extra: Partial<AvatarCustomization> = {}): AvatarCustomization => ({ skin, jersey, hair, ...extra });

/** Last season's Golden Ball: also GOAT in three games and a Treble. */
export const CHAMP: Person = {
  name: 'Tano Nube',
  look: look('skin_male_dark', 'jersey_red', 'hair_short_twists', { shorts: 'shorts_navy', socks: 'socks_navy' }),
  country: 'AR',
  rp: 3480,
  tier: 'GOAT',
  honours: [{ id: 'golden-ball' }, { id: 'season-cup', games: ['Quiz Match'] }, { id: 'goat', count: 3, games: ['Tic Tac Toe', 'Darts 501', 'Tenable'] }, { id: 'treble' }],
};

/** The profile tab's demo player (you there): the season's Golden Boot, so each one-per-season award has one holder. */
export const VARELO: Person = {
  name: 'VARELO9',
  look: look('skin_male_white', 'jersey_green', 'hair_boy_basic'),
  country: 'AR',
  rp: 3410,
  tier: 'GOAT',
  honours: [{ id: 'golden-boot' }, { id: 'season-cup', games: ['Darts 501'] }, { id: 'the-wall' }, { id: 'goat', count: 3, games: ['Tic Tac Toe', 'Darts 501', 'Tenable'] }, { id: 'treble' }, { id: 'ever-present' }],
};

export const MAR: Person = {
  name: 'Mar Aurora',
  look: look('skin_male_white_alt', 'jersey_violet', 'hair_girl_basic'),
  country: 'ES',
  rp: 2910,
  tier: 'Legend',
  honours: [{ id: 'season-cup', games: ['Tic Tac Toe'] }, { id: 'team-of-season' }, { id: 'goat', count: 1, games: ['Tic Tac Toe'] }, { id: 'ever-present' }],
};

export const LOLA: Person = {
  name: 'Lola Brisa',
  look: look('skin_male_dark_alt', 'jersey_blue', 'hair_curly_crop', { shorts: 'shorts_black', socks: 'socks_black' }),
  country: 'MX',
  rp: 2655,
  tier: 'Legend',
  honours: [{ id: 'season-cup', games: ['Name Chain'] }, { id: 'goat', count: 1, games: ['Darts 501'] }, { id: 'team-of-season' }],
};

export const KEVO: Person = {
  name: 'Kevo_09',
  look: look('skin_male_white', 'jersey_yellow', 'hair_buzz'),
  country: 'GE',
  rp: 2480,
  tier: 'World-Class',
  honours: [{ id: 'golden-glove' }, { id: 'season-cup', games: ['Tenable'] }, { id: 'goat', count: 1, games: ['Tenable'] }, { id: 'team-of-season' }],
};

export const SELVA: Person = {
  name: 'Selva 10',
  look: look('skin_male_white', 'jersey_neon_training', 'hair_side_part'),
  country: 'BR',
  rp: 3105,
  tier: 'GOAT',
  honours: [{ id: 'playmaker' }, { id: 'silver-boot' }, { id: 'team-of-season' }, { id: 'grand-slam' }, { id: 'goat', count: 10 }],
};

export const PAMPA: Person = {
  name: 'Pampa_22',
  look: look('skin_male_dark', 'jersey_green', 'hair_wave'),
  country: 'AR',
  rp: 3010,
  tier: 'GOAT',
  honours: [{ id: 'silver-ball' }, { id: 'season-cup', games: ['Football Draft'] }, { id: 'team-of-season' }],
};

export const LUZ: Person = {
  name: 'Luz Sur',
  look: look('skin_male_white_alt', 'jersey_red', 'hair_girl_basic'),
  country: 'TR',
  rp: 2960,
  tier: 'Legend',
  honours: [{ id: 'bronze-ball' }, { id: 'season-cup', games: ['What Minute?'] }, { id: 'team-of-season' }],
};

export const VELA: Person = {
  name: 'Vela 31',
  look: look('skin_male_dark_alt', 'jersey_yellow', 'hair_curly_crop'),
  country: 'GR',
  rp: 2390,
  tier: 'World-Class',
  honours: [{ id: 'breakthrough' }, { id: 'team-of-season' }],
};

const plain = (name: string, l: AvatarCustomization, country: string, rp: number, tier: Tier, honours: Held[] = [{ id: 'team-of-season' }]): Person => ({ name, look: l, country, rp, tier, honours });
export const ROCA = plain('Roca 5', look('skin_male_white', 'jersey_blue', 'hair_buzz'), 'PT', 2440, 'World-Class', [{ id: 'bronze-boot' }, { id: 'team-of-season' }]);
export const DUNA = plain('Duna FC', look('skin_male_dark', 'jersey_violet', 'hair_boy_basic'), 'MX', 2420, 'World-Class', [{ id: 'challenger-cup' }, { id: 'team-of-season' }]);
export const CIELO = plain('Cielo 8', look('skin_male_white_alt', 'jersey_green', 'hair_wave'), 'GE', 2410, 'World-Class');
export const OLA = plain('Ola 4', look('skin_male_dark_alt', 'jersey_blue', 'hair_wave'), 'GR', 2210, 'Legend', [{ id: 'season-cup', games: ['Played for Both'] }]);
export const BRASA = plain('Brasa 7', look('skin_male_white', 'jersey_red', 'hair_curly_crop'), 'TR', 2190, 'Legend', [{ id: 'season-cup', games: ['Minesweeper'] }]);
export const PICO = plain('Pico_88', look('skin_male_dark', 'jersey_yellow', 'hair_side_part'), 'BR', 2170, 'World-Class', [{ id: 'season-cup', games: ['Closest Wins'] }]);

/** An ordinary rival: no honours. */
export const PLAIN: Person = { name: 'Nico_Viento', look: look('skin_male_white', 'jersey_neon_training', 'hair_boy_basic'), country: 'FR', rp: 1840, tier: 'Key Player', honours: [] };

/** A computer seat (bots never hold honours). */
export const BOT: Person = { name: 'Rival Inventado 4821', look: look('skin_male_dark_alt', 'jersey_yellow', 'hair_short_twists'), country: 'MX', rp: 1790, tier: 'Key Player', honours: [], bot: true };

/** Each game's Season Cup S3 (No. 1 in its final table), in the catalog's game order. */
export const SEASON_CUPS: { game: string; person: Person }[] = [
  { game: 'Quiz Match', person: CHAMP },
  { game: 'Tic Tac Toe', person: MAR },
  { game: 'Darts 501', person: VARELO },
  { game: 'Tenable', person: KEVO },
  { game: 'Football Draft', person: PAMPA },
  { game: 'Played for Both', person: OLA },
  { game: 'Minesweeper', person: BRASA },
  { game: 'What Minute?', person: LUZ },
  { game: 'Closest Wins', person: PICO },
  { game: 'Name Chain', person: LOLA },
];

/** Nations Globe S3: the country with the best top-20 Season Score; its best member is captain. */
export const NATIONS_GLOBE = { country: 'AR', name: 'Argentina', captain: CHAMP };

/** Team of the Season, by Season Score: 1 keeper, 4, 3, 3. */
export const TEAM_OF_SEASON: Person[] = [KEVO, ROCA, MAR, DUNA, CIELO, LOLA, PAMPA, LUZ, SELVA, CHAMP, VELA];

export const YOU_FALLBACK: AvatarCustomization = { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' };
