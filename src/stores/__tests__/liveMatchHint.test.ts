import { beforeEach, expect, it } from 'vitest';
import { forgetLiveMatch, rememberLiveMatch, remembersLiveMatch } from '../liveMatchHint';

beforeEach(() => window.localStorage.clear());

it('a tab whose old match ended leaves the newer match of another tab remembered', () => {
  rememberLiveMatch('auction', 'old');
  rememberLiveMatch('auction', 'new');
  forgetLiveMatch('auction', 'old');
  expect(remembersLiveMatch()).toBe(true);
  forgetLiveMatch('auction', 'new');
  expect(remembersLiveMatch()).toBe(false);
});
