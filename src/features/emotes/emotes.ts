import type { MessageKey } from '@/lib/i18n/messages';

/**
 * The Toxic Cards' emotes: what one player can send another during a ranked match. A line is a sentence, read by each
 * player in his own language; a face is an emoji. They have to be bought.
 * The same lists are in the backend's modules/emotes/emotes.constants.ts.
 */
export const EMOTE_LINES = [
  'robbed', 'too_broke', 'finished', 'nobody_wanted', 'all_that_money', 'pub_team', 'last_place', 'no_defence', 'wake_keeper', 'my_bench',
  'google', 'guessing', 'time_wont_help', 'fetch_ball', 'too_easy', 'legs_shaking', 'bottle_it', 'under_your_nose',
  'free_points', 'one_handed', 'delete_game', 'lucky', 'who_let_you', 'basketball',
] as const;
export const EMOTE_FACES = ['yawn', 'popcorn', 'violin', 'fake_tears', 'clown'] as const;
export const EMOTES = [...EMOTE_LINES, ...EMOTE_FACES] as const;
export type EmoteLine = (typeof EMOTE_LINES)[number];
export type EmoteFace = (typeof EMOTE_FACES)[number];
export type Emote = (typeof EMOTES)[number];

export const isEmoteLine = (kind: string): kind is EmoteLine => (EMOTE_LINES as readonly string[]).includes(kind);
export const isEmoteFace = (kind: string): kind is EmoteFace => (EMOTE_FACES as readonly string[]).includes(kind);
export const isEmote = (kind: string): kind is Emote => isEmoteLine(kind) || isEmoteFace(kind);

/** The two words everybody has in a ranked game (the Auction's are "Overpaid!" and "Steal!", in its own row). */
export const FREE_WORDS = { room: ['great_save', 'too_slow'], grid: ['my_square', 'so_close'] } as const;
export type FreeWord = (typeof FREE_WORDS)[keyof typeof FREE_WORDS][number];
/** Everything that can be sent in a Kickoff or Tic Tac Toe match. */
export type MatchEmote = Emote | FreeWord;
export const isFreeWord = (kind: string): kind is FreeWord => ([...FREE_WORDS.room, ...FREE_WORDS.grid] as readonly string[]).includes(kind);
export const isMatchEmote = (kind: string): kind is MatchEmote => isEmote(kind) || isFreeWord(kind);

/** How the Store sells them: a set at a time (the item id of the product `toxic_emotes_<id>`). */
export const EMOTE_SETS = {
  auction: EMOTE_LINES.slice(0, 10),
  match: EMOTE_LINES.slice(10, 18),
  whistle: EMOTE_LINES.slice(18),
  faces: EMOTE_FACES,
} as const satisfies Record<string, readonly Emote[]>;
export type EmoteSetId = keyof typeof EMOTE_SETS;
export const isEmoteSetId = (id: string): id is EmoteSetId => Object.hasOwn(EMOTE_SETS, id);

export const EMOTE_TEXT: Record<MatchEmote, MessageKey> = {
  great_save: 'emotes.greatSave', too_slow: 'emotes.tooSlow', my_square: 'emotes.mySquare', so_close: 'emotes.soClose',
  robbed: 'emotes.robbed', too_broke: 'emotes.tooBroke', finished: 'emotes.finished', basketball: 'emotes.basketball',
  google: 'emotes.google', who_let_you: 'emotes.whoLetYou', free_points: 'emotes.freePoints', one_handed: 'emotes.oneHanded',
  nobody_wanted: 'emotes.nobodyWanted', all_that_money: 'emotes.allThatMoney', pub_team: 'emotes.pubTeam', last_place: 'emotes.lastPlace', no_defence: 'emotes.noDefence', wake_keeper: 'emotes.wakeKeeper',
  my_bench: 'emotes.myBench', guessing: 'emotes.guessing', time_wont_help: 'emotes.timeWontHelp', fetch_ball: 'emotes.fetchBall', too_easy: 'emotes.tooEasy',
  legs_shaking: 'emotes.legsShaking', bottle_it: 'emotes.bottleIt', under_your_nose: 'emotes.underYourNose', delete_game: 'emotes.deleteGame', lucky: 'emotes.lucky',
  yawn: 'emotes.yawn', popcorn: 'emotes.popcorn', violin: 'emotes.violin', fake_tears: 'emotes.fakeTears', clown: 'emotes.clown',
};

/** One emote per player in this long (the server's own limit), and how long one stays up. */
export const EMOTE_EVERY_MS = 2_000;
export const EMOTE_SHOWN_MS = 3_000;

export const EMOTE_FACE: Record<EmoteFace, string> = { yawn: '🥱', popcorn: '🍿', violin: '🎻', fake_tears: '😭', clown: '🤡' };
