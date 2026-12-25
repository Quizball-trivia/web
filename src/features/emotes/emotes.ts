import type { MessageKey } from '@/lib/i18n/messages';

/**
 * The Dark Arts emotes: what one player can say or do to another during a ranked match. A line is a sentence, read by
 * each player in his own language; a move is acted out by the sender's own avatar (moves.ts). They have to be bought.
 * The same list is in the backend's modules/emotes/emotes.constants.ts.
 */
export const EMOTE_LINES = ['robbed', 'too_broke', 'finished', 'basketball', 'google', 'who_let_you', 'free_points', 'one_handed'] as const;
export const EMOTE_MOVES = ['yawn', 'popcorn', 'violin', 'fake_tears', 'slow_clap'] as const;
export const EMOTES = [...EMOTE_LINES, ...EMOTE_MOVES] as const;
export type EmoteLine = (typeof EMOTE_LINES)[number];
export type EmoteMove = (typeof EMOTE_MOVES)[number];
export type Emote = (typeof EMOTES)[number];

export const isEmoteLine = (kind: string): kind is EmoteLine => (EMOTE_LINES as readonly string[]).includes(kind);
export const isEmoteMove = (kind: string): kind is EmoteMove => (EMOTE_MOVES as readonly string[]).includes(kind);
export const isEmote = (kind: string): kind is Emote => isEmoteLine(kind) || isEmoteMove(kind);

export const EMOTE_TEXT: Record<Emote, MessageKey> = {
  robbed: 'emotes.robbed', too_broke: 'emotes.tooBroke', finished: 'emotes.finished', basketball: 'emotes.basketball',
  google: 'emotes.google', who_let_you: 'emotes.whoLetYou', free_points: 'emotes.freePoints', one_handed: 'emotes.oneHanded',
  yawn: 'emotes.yawn', popcorn: 'emotes.popcorn', violin: 'emotes.violin', fake_tears: 'emotes.fakeTears', slow_clap: 'emotes.slowClap',
};

/** One emote per player in this long (the server's own limit), and how long one stays up. */
export const EMOTE_EVERY_MS = 2_000;
export const EMOTE_SHOWN_MS = 3_000;
