/** The shared look of Football Treble. Change a class here and every part that uses it follows. */

export const poppins = { fontFamily: "'Poppins', sans-serif" } as const;

/** One colour per seat, in seat order: tokens, avatars, owner dots, the turn banner. */
export const SEAT_TONES = ["bg-brand-blue", "bg-brand-orange text-play-ink", "bg-brand-purple text-play-ink", "bg-brand-cyan text-play-ink", "bg-tictactoe", "bg-brand-gold-deep text-play-ink"];
export const seatTone = (seat: number) => SEAT_TONES[seat % SEAT_TONES.length];

/** Each square kind wears a brand colour, like a board game's colour groups: a strip on top. */
export const SQUARE_TONE: Record<string, { strip: string }> = {
  start: { strip: "bg-brand-green" },
  league: { strip: "bg-brand-blue" },
  legend: { strip: "bg-brand-purple" },
  challenge: { strip: "bg-brand-yellow" },
  luck: { strip: "bg-brand-green-light" },
  market: { strip: "bg-brand-orange" },
  badLuck: { strip: "bg-tictactoe" },
  jail: { strip: "bg-tictactoe" },
  toJail: { strip: "bg-tictactoe" },
};

export const primaryButton = "rounded-xl bg-brand-yellow px-4 py-3 text-sm font-black text-play-ink transition active:scale-[0.98] disabled:opacity-40";
export const secondaryButton = "rounded-xl border-2 border-line bg-transparent px-4 py-3 text-sm font-bold text-white transition hover:bg-line/30 active:scale-[0.98] disabled:opacity-40";

/** The ranked match's question look: blue pills, a solid brand-blue prompt box, transparent answers with a yellow border. */
export const ranked = {
  pill: "flex items-center justify-center rounded-xl bg-raised text-white",
  prompt: "flex items-center rounded-xl bg-surface px-5 py-5 text-white",
  answer: "relative flex min-h-[64px] items-center justify-center overflow-hidden rounded-xl border-2 border-brand-yellow bg-transparent px-3.5 py-2.5 text-center text-white transition active:scale-[0.98]",
  answerPicked: "border-white",
  answerRight: "border-transparent bg-brand-green",
  answerWrong: "border-brand-red text-brand-red",
  input: "rounded-xl border-2 border-brand-yellow bg-transparent px-3 py-3 font-black text-white outline-none placeholder:text-white/50",
};

export type Tone = "good" | "bad" | "gold" | "info";
/** Event lines (recent events, the log). */
export const TONE_TEXT: Record<Tone, string> = { good: "text-brand-green-light", bad: "text-brand-red-light", gold: "text-brand-gold", info: "text-white/70" };
/** Event bubbles over the pitch. */
export const TONE_BUBBLE: Record<Tone, string> = { good: "bg-brand-green text-black", bad: "bg-brand-red text-play-ink", gold: "bg-brand-yellow text-black", info: "bg-surface-page text-white" };
