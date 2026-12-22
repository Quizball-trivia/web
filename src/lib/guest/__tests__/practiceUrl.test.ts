import { afterEach, expect, it } from 'vitest';
import { markPracticeSearchInUrl } from '../practiceUrl';

afterEach(() => window.history.replaceState(null, '', '/'));

it('keeps the rest of the address (the pack played)', () => {
  window.history.replaceState(null, '', '/tic-tac-toe?source=rejoin&pack=italy');
  markPracticeSearchInUrl();
  expect(window.location.pathname + window.location.search).toBe('/tic-tac-toe?source=practice_bot&pack=italy');
});
