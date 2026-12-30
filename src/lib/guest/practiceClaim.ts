import { API_BASE_URL, CLIENT_PLATFORM, SEASON_3_ENABLED } from '@/lib/config';
import { getSupabaseAccessToken } from '@/lib/auth/supabase';
import { timeoutSignal } from '@/lib/timeoutSignal';
import { GUEST_TOKEN_HEADER } from './guestSession';

/** Where this tab keeps the Daily Longshot's practice session (createPracticeSession's key for the game's API base). */
export const LONGSHOT_PRACTICE_KEY = 'qb_practice_token:/api/v1/sky-shot';

/** Asked already in this page, per account and practice session. */
const asked = new Set<string>();

function practiceToken(): string | null {
  try { return typeof window === 'undefined' ? null : window.sessionStorage.getItem(LONGSHOT_PRACTICE_KEY); } catch { return null; }
}

/**
 * After a sign-in: the Longshot this tab's visitor practised becomes the new account's first streak day. The server
 * decides everything (a new account only, once, never the score); this only hands it the tab's practice session. It
 * never blocks or fails the sign-in, and does nothing in a tab that practised no Longshot.
 *
 * The practice session is dropped from the tab once the server has answered, whatever it said: the account plays as
 * itself from then on. A counted run is announced like any finish, so the streak on screen follows.
 */
export function claimPracticeLongshot(userId: string): void {
  if (!SEASON_3_ENABLED) return;
  const token = practiceToken();
  if (!token) return;
  const key = `${userId}:${token}`;
  if (asked.has(key)) return;
  asked.add(key);
  void (async () => {
    try {
      const auth = await getSupabaseAccessToken();
      if (!auth) { asked.delete(key); return; }
      const res = await fetch(`${API_BASE_URL}/api/v1/guest/practice/sky-shot/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-quizball-platform': CLIENT_PLATFORM, [GUEST_TOKEN_HEADER]: token, Authorization: `Bearer ${auth}`, 'x-journey-member-id': userId },
        body: '{}',
        signal: timeoutSignal(8_000),
      });
      // A busy or briefly unreachable server may be asked again by the next session read; any other answer is final.
      if (!res.ok && (res.status >= 500 || res.status === 408 || res.status === 429)) { asked.delete(key); return; }
      try { if (window.sessionStorage.getItem(LONGSHOT_PRACTICE_KEY) === token) window.sessionStorage.removeItem(LONGSHOT_PRACTICE_KEY); } catch { /* memory only */ }
      if (!res.ok) return;
      const answer = (await res.json().catch(() => null)) as { claimed?: boolean; ref?: string | null } | null;
      if (answer?.claimed && typeof answer.ref === 'string') {
        // Loaded here: the finish events read the session store, which is what calls this.
        const { notifyFinish } = await import('@/features/rewards/finishEvents');
        notifyFinish({ source: 'sky_shot', ref: answer.ref });
      }
    } catch {
      asked.delete(key);
    }
  })();
}

/** Test hook: forget what was asked. */
export function resetPracticeClaimForTests(): void {
  asked.clear();
}
