/**
 * A concept: one game shared at its own address, playing against bots, with no login and no backend (Game Studio's
 * "Share a concept"). Set at build time; a normal build has none. The value is the game's key in features/studio.
 */
export const CONCEPT_GAME: string | null = process.env.NEXT_PUBLIC_CONCEPT_GAME || null;
