import type { Emote } from './emotes';

/**
 * Where a player is when he opens his emotes. A line about a price means nothing in front of a penalty: every place has
 * its own, the four best first (those are the ones on offer), and the general ones can be sent from anywhere.
 */
export const EMOTE_PLACES = {
  /** Auction: a player is under the hammer. */
  auctionBid: ['too_broke', 'robbed', 'nobody_wanted', 'finished', 'clown'],
  /** Auction: the squads, the market report, the table, the team talk. */
  auctionTable: ['all_that_money', 'last_place', 'pub_team', 'popcorn', 'robbed'],
  /** Auction: the simulated league matches, the semi-finals and the final. */
  auctionMatch: ['wake_keeper', 'no_defence', 'my_bench', 'popcorn', 'pub_team', 'yawn'],
  /** Kickoff: the draft and the coin toss. */
  kickoffStart: ['who_let_you', 'basketball', 'yawn', 'popcorn'],
  /** Kickoff: a question, or picking its category. */
  kickoffQuestion: ['google', 'guessing', 'time_wont_help', 'yawn'],
  /** Kickoff: he has just scored. */
  kickoffGoal: ['fetch_ball', 'too_easy', 'fake_tears', 'clown'],
  /** Kickoff: penalties. */
  kickoffPenalties: ['legs_shaking', 'bottle_it', 'google', 'popcorn', 'guessing'],
  /** Tic Tac Toe: the rival is thinking. */
  gridTheirTurn: ['time_wont_help', 'google', 'guessing', 'yawn'],
  /** Tic Tac Toe: the rival has just played, or a board is over. */
  gridMyTurn: ['under_your_nose', 'too_easy', 'clown', 'violin', 'guessing'],
  /** The result of a match, won; and lost or drawn. */
  won: ['free_points', 'one_handed', 'delete_game', 'violin', 'too_easy'],
  lost: ['lucky', 'clown', 'yawn', 'popcorn'],
} as const satisfies Record<string, readonly Emote[]>;
export type EmotePlace = keyof typeof EMOTE_PLACES;

/** At home on every screen. */
export const GENERAL_EMOTES: readonly Emote[] = ['who_let_you', 'basketball', 'popcorn', 'yawn', 'violin', 'fake_tears', 'clown'];

export const SUGGESTED = 4;

/**
 * What a player can send from a place: the four on offer, then the rest that fit there. A line already said in this
 * match gives its spot to the next one and goes to the end.
 */
export function emotesAt(place: EmotePlace, owned: readonly Emote[], said: readonly Emote[] = []): { top: Emote[]; more: Emote[] } {
  const here = [...new Set<Emote>([...EMOTE_PLACES[place], ...GENERAL_EMOTES])].filter((kind) => owned.includes(kind));
  const fresh = here.filter((kind) => !said.includes(kind));
  return { top: fresh.slice(0, SUGGESTED), more: [...fresh.slice(SUGGESTED), ...here.filter((kind) => said.includes(kind))] };
}
