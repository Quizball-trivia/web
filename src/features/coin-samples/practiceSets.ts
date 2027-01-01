import type { SampleQuestion, SampleSquadSpinCombo } from "./types";

/** The sets of the practice rounds, each in a file of its own: import them only through here, never by themselves. */
export const loadPracticeQuestions = (): Promise<SampleQuestion[]> => import("./data/sampleQuestions").then((m) => m.SAMPLE_QUESTIONS);
export const loadPracticeSpins = (): Promise<SampleSquadSpinCombo[]> => import("./data/sampleSquadSpin").then((m) => m.SAMPLE_SQUAD_SPIN_COMBOS);
