/**
 * Season 3 completion rewards v3: a PROPOSAL, not decided (docs/season3/COMPLETION-REWARDS-V3.md). One hero reward per
 * award, every award in a different slot. The catalogue (../catalog.ts) is unchanged and still drives the game; swap
 * this list to try another set.
 */

import type { StageOpts } from './stage';

export type HeroArt =
  | 'crest' | 'last-space' | 'no-00' | 'golden-marks' | 'three-ends' | 'all-ten' | 'badge-end' | 'roll-call'
  | 'matchday-tape' | 'kit-check' | 'finish-tape' | 'finished-ground';

export interface HeroReward {
  /** The award it belongs to ('goat': the ten GOAT awards, one mark each). */
  award: string;
  name: string;
  slot: string;
  looks: string;
  where: string;
  art: HeroArt;
  /** Shown with the hero (Page Complete's pack). */
  plus?: string;
  /** The showdown still with this reward applied. */
  preview: StageOpts;
}

export const PROPOSAL_NAME = 'Proposal v3';

export const HEROES: HeroReward[] = [
  { award: 'album-page', name: 'Page Crest', plus: '+ 1 free pack', slot: 'Pinned badge', art: 'crest', looks: 'Embroidered shield patch with the page’s flag and its 3-letter code on a woven ribbon (owner-approved)', where: 'Pinned on your card in the VS intro and on your profile', preview: { crest: true } },
  { award: 'collector', name: 'The Last Space', slot: 'Frame · the only completion frame', art: 'last-space', looks: 'Cream album mount, oversized red photo corners; the last sticker crooked across a corner, “108/108” on its edge', where: 'Your card everywhere: VS intro, profile, leaderboards, seats', preview: { frame: 'last-space' } },
  { award: 'all-extras', name: 'No. 00', slot: 'Featured sticker', art: 'no-00', looks: 'Your avatar on a big peel-corner sticker, flat colour bands, a huge “00”', where: 'Docked beside your info panel in the VS intro · top of your profile', preview: { sticker: true } },
  { award: 'goat', name: 'Golden marks ×10', slot: 'Award field, next to your name', art: 'golden-marks', looks: 'Matte ochre thread mark, one per game: pitch, diagonal, dart, board, lineup, shirts, flag, dial, two marks, letter tiles', where: 'Beside your name: VS intro, leaderboards, friends, seats', preview: { marks: ['darts-501'] } },
  { award: 'treble', name: 'Three Ends', slot: 'Stance · the only stance reward', art: 'three-ends', looks: 'Foot on the ball, both hands stretching a scarf overhead; three panels in your 3 GOAT games’ colours and marks', where: 'Your pose in the VS intro', preview: { threeEnds: true } },
  { award: 'grand-slam', name: 'All Ten', slot: 'Kit', art: 'all-ten', looks: 'Matte amber shirt crossed by two rows of five dark woven squares; up close each is a game’s mark', where: 'Wherever your figure is drawn: VS intro, profile card, seats', preview: { allTen: true } },
  { award: 'complete-cabinet', name: 'The Badge End', slot: 'Tifo', art: 'badge-end', looks: 'Your lower stand lifts one quilt of the season’s badge set, your 3 pins enlarged at the centre', where: 'Your stand in the VS intro', preview: { quilt: true } },
  { award: 'every-title', name: 'Roll Call', slot: 'Title', art: 'roll-call', looks: 'A bold woven name tape with a stack of coloured tapes stitched into its ends', where: 'Under your name everywhere · fans out into all your titles on the profile', preview: { rollCall: true } },
  { award: 'ever-present', name: 'Matchday Tape', slot: 'Armband', art: 'matchday-tape', looks: 'A broad teal band with one continuous white stitch; each stitch a day, the seam closed on the last', where: 'On your sleeve wherever your figure is drawn', preview: { tape: true } },
  { award: 'full-locker', name: 'Kit Check', slot: 'Card animation', art: 'kit-check', looks: 'A locker drawer slides out under your info panel, compartments filled (kit, ball, boots), and stays open', where: 'Under your info panel in the VS intro · on your profile', preview: { drawer: true } },
  { award: 'road-complete', name: 'Finish Tape', slot: 'Ball', art: 'finish-tape', looks: 'One broad black-and-cream checker stripe, a big “50”, running onto the turf as a short finish line', where: 'Under your boot in the VS intro · every game that shows your ball', preview: { ball: 'finish' } },
  { award: 'perfect-season', name: 'The Finished Ground', slot: 'Home stadium', art: 'finished-ground', looks: 'Cream-and-claret ground under a stepped cloth canopy, sewn panels for all seven families, “PERFECT SEASON · S3” on the fascia', where: 'Your half of the VS intro · your profile banner', preview: { ground: 'finished' } },
];

export const heroOf = (award: string) => HEROES.find((h) => h.award === award) ?? null;

/** Two stacked players: everything they earned, at once. */
export const STACKS: { id: string; title: string; line: string; o: StageOpts }[] = [
  { id: 'grand-slam', title: 'A Grand Slam player', line: 'All Ten kit · Three Ends scarf · golden mark', o: { allTen: true, threeEnds: true, marks: ['darts-501'] } },
  { id: 'perfect-season', title: 'A Perfect Season player', line: 'The Finished Ground · Badge End quilt · Finish Tape ball · The Last Space · No. 00', o: { ground: 'finished', quilt: true, ball: 'finish', frame: 'last-space', sticker: true } },
];
