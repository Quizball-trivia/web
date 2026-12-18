import { peekGuestToken, retireGuestToken } from '@/lib/guest/guestSession';

const key = 'quizball_mobile_guest_owner';

// Native logout or deletion can happen while the WebView is unmounted.
// Clean up before providers can link a guest or start another game. Only a
// guest-to-member upgrade and a retry by the same member can keep the token.
export function prepareGuestHandoff(account) {
  if (account === undefined) return; // older native bridge
  const token = peekGuestToken();
  try {
    const previous = localStorage.getItem(key);
    // Before the owner marker, an anonymous WebView could leave a token
    // behind after a failed link. Continue an anonymous visit, but never
    // infer the owner of an unmarked token from whoever signs in next.
    // Production native credentials have their own SecureStore link flow.
    const canContinue = previous === null ? account === null : previous === 'guest' || previous === account;
    if (token && !canContinue) retireGuestToken(token);
    localStorage.setItem(key, account ?? 'guest');
  } catch {
    if (token) retireGuestToken(token);
  }
}
