/** Titles and descriptions of the games by slug, in one language. A text left out is shown in English (demoModes.ts). */
export type GameTexts = Readonly<Record<string, { title?: string; description?: string } | undefined>>;
