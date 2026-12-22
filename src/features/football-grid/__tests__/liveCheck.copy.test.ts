import { describe, expect, it } from 'vitest';
import { LOCALES } from '@/lib/i18n/locale';
import { liveCheckCopy, undecidedAnswerNotice } from '../liveCheck.copy';

describe('Tic Tac Toe live check copy', () => {
  it('tells the mover only "Looking it up…" in both phases, never that the answer is missing from a list', () => {
    for (const locale of LOCALES) {
      const own = liveCheckCopy(locale, true);
      expect(own.sending).toBeTruthy();
      expect(own.lookingUp).toBe(own.sending);
    }
    expect(liveCheckCopy('en', true)).toMatchObject({ sending: 'Looking it up…', lookingUp: 'Looking it up…' });
    expect(liveCheckCopy('en', true).lookingUp).not.toMatch(/list/i);
  });

  it('shows the rival one line in both phases, in every language', () => {
    for (const locale of LOCALES) {
      const rival = liveCheckCopy(locale, false);
      expect(rival.sending).toBeTruthy();
      expect(rival.lookingUp).toBe(rival.sending);
      expect(rival.sending).not.toBe(liveCheckCopy(locale, true).sending);
    }
  });

  it('says why a typed name came back undecided, in the player\'s language, and stays silent for other errors', () => {
    const error = (gridCode: string) => ({ code: 'X', message: 'from the server', meta: { gridCode } });
    expect(new Set(LOCALES.map((locale) => undecidedAnswerNotice(error('GRID_JUDGE_UNAVAILABLE'), locale))).size).toBe(LOCALES.length);
    expect(undecidedAnswerNotice(error('GRID_CHECK_SPELLING'), 'ka')).toBe('from the server');
    expect(undecidedAnswerNotice(error('STALE_STATE'), 'en')).toBeNull();
    expect(undecidedAnswerNotice(null, 'en')).toBeNull();
  });
});
