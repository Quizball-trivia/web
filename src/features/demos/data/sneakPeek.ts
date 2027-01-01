import type { DailyChallengeSession } from "@/lib/domain/dailyChallenge";

/**
 * Sneak-peek lengths for the public game pages: one complete unit of the
 * mechanic (a squad, a puzzle, a round) or a handful of questions — enough to
 * understand the format, short enough to finish in a minute. Count fields are
 * kept consistent with the sliced content so every engine's progress UI is right.
 */
const PEEK_QUESTIONS = 5;
// The page copy promises ten numbers a day; the bundled bank holds exactly ten.
const PEEK_SNIPER_QUESTIONS = 10;
const PEEK_CLUES = 2;
const PEEK_CAREER_PATHS = 3;
const PEEK_CARDS = 2;

export function toSneakPeekSession(session: DailyChallengeSession): DailyChallengeSession {
  switch (session.challengeType) {
    case "moneyDrop":
    case "trueFalse":
    case "imposter":
    case "footballLogic": {
      const questions = session.questions.slice(0, PEEK_QUESTIONS);
      return { ...session, questions, questionCount: questions.length } as DailyChallengeSession;
    }
    case "statSniper": {
      const questions = session.questions.slice(0, PEEK_SNIPER_QUESTIONS);
      return { ...session, questions, questionCount: questions.length } as DailyChallengeSession;
    }
    case "clues": {
      const questions = session.questions.slice(0, PEEK_CLUES);
      return { ...session, questions, questionCount: questions.length };
    }
    case "careerPath": {
      const questions = session.questions.slice(0, PEEK_CAREER_PATHS);
      return { ...session, questions, questionCount: questions.length };
    }
    case "countdown":
    case "highLow": {
      const rounds = session.rounds.slice(0, 1);
      return { ...session, rounds, roundCount: rounds.length } as DailyChallengeSession;
    }
    case "putInOrder": {
      const rounds = session.rounds.slice(0, 1);
      return { ...session, rounds, roundCount: rounds.length };
    }
    case "missingXi": {
      const squads = session.squads.slice(0, 1);
      return { ...session, squads, squadCount: squads.length };
    }
    case "passChain": {
      const puzzles = session.puzzles.slice(0, 1);
      return { ...session, puzzles, puzzleCount: puzzles.length };
    }
    case "cardDetective": {
      const cards = session.cards.slice(0, PEEK_CARDS);
      return { ...session, cards, cardCount: cards.length };
    }
    case "fifaCards":
      return session;
  }
}
