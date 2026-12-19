/** The shared look of Football Treble. Change a class here and every part that uses it follows. */

export const poppins = { fontFamily: "'Poppins', sans-serif" } as const;

/** One colour per seat, in seat order: tokens, avatars, owner dots, the turn banner. */
export const SEAT_TONES = ["bg-brand-blue", "bg-brand-orange", "bg-brand-purple", "bg-brand-cyan", "bg-brand-red-soft", "bg-brand-gold-deep"];
export const seatTone = (seat: number) => SEAT_TONES[seat % SEAT_TONES.length];

/** Each square kind wears a brand colour, like a board game's colour groups: a strip on top. */
export const SQUARE_TONE: Record<string, { strip: string }> = {
  start: { strip: "bg-brand-green" },
  league: { strip: "bg-brand-blue" },
  legend: { strip: "bg-brand-purple" },
  challenge: { strip: "bg-brand-yellow" },
  luck: { strip: "bg-brand-green-light" },
  market: { strip: "bg-brand-orange" },
  badLuck: { strip: "bg-brand-red-soft" },
  jail: { strip: "bg-brand-red" },
  toJail: { strip: "bg-brand-red" },
};

export const primaryButton = "rounded-xl bg-brand-green px-4 py-3 text-sm font-black uppercase text-black transition active:scale-[0.98] disabled:opacity-40";
export const secondaryButton = "rounded-xl border-2 border-white/25 bg-transparent px-4 py-3 text-sm font-bold text-white transition hover:bg-white/5 active:scale-[0.98] disabled:opacity-40";

/** The ranked match's question look: blue pills, a solid brand-blue prompt box, transparent answers with a yellow border. */
export const ranked = {
  pill: "flex items-center justify-center rounded-[16px] bg-brand-blue text-white",
  prompt: "flex items-center rounded-[24px] bg-brand-blue px-5 py-5 text-white",
  answer: "relative flex min-h-[64px] items-center justify-center overflow-hidden rounded-[16px] border-2 border-brand-yellow bg-transparent px-3.5 py-2.5 text-center uppercase text-white shadow-[0_0_6px_1px_hsl(var(--brand-yellow)/0.25)] transition active:scale-[0.98]",
  answerPicked: "border-white shadow-[0_0_10px_2px_hsl(var(--brand-yellow)/0.45)]",
  answerRight: "border-transparent bg-brand-green shadow-[0_2px_6px_1px_hsl(var(--brand-green)/0.25)]",
  answerWrong: "border-brand-red text-brand-red shadow-[0_2px_6px_1px_hsl(var(--brand-red)/0.25)]",
  input: "rounded-[16px] border-2 border-brand-yellow bg-transparent px-3 py-3 font-black text-white outline-none placeholder:text-white/40 focus:shadow-[0_0_10px_2px_hsl(var(--brand-yellow)/0.45)]",
};

export type Tone = "good" | "bad" | "gold" | "info";
/** Event lines (recent events, the log). */
export const TONE_TEXT: Record<Tone, string> = { good: "text-brand-green-light", bad: "text-brand-red-light", gold: "text-brand-gold", info: "text-white/80" };
/** Event bubbles over the pitch. */
export const TONE_BUBBLE: Record<Tone, string> = { good: "bg-brand-green text-black", bad: "bg-brand-red text-white", gold: "bg-brand-yellow text-black", info: "bg-surface-page text-white" };
