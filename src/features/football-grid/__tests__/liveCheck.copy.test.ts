import { describe, expect, it } from 'vitest';
import { LOCALES } from '@/lib/i18n/locale';
import { liveCheckCopy } from '../liveCheck.copy';

describe('Tic Tac Toe live check copy', () => {
  it('tells the mover only "Looking it up…" in both phases, never that the answer is missing from a list', () => {
    for (const locale of LOCALES) {
      const own = liveCheckCopy(locale, true);
      expect(own.sending).toBeTruthy();
      expect(own.clockPaused).toBeTruthy();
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
});
