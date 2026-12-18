import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
export const Params = createContext({});
export const useParams = () => useContext(Params);
function subscribeSession(listener) {
  window.addEventListener('quizball-session', listener);
  return () => window.removeEventListener('quizball-session', listener);
}
export const useSignedIn = () => useSyncExternalStore(subscribeSession, () => !!window.quizball.token);

// Prefer the first literal segment over a parameter at the same depth.
export function routePriority(a, b) {
  const left = a[0].split('/'), right = b[0].split('/');
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const difference = Number(left[i].startsWith('[')) - Number(right[i].startsWith('['));
    if (difference) return difference;
  }
  return left.length - right.length;
}

export function decodePath(path) {
  try {
    return decodeURI(path);
  } catch {
    return null;
  }
}
const events = new EventTarget();
const notify = () => events.dispatchEvent(new Event('location'));
window.addEventListener('popstate', notify);
const subscribe = (listener) => {
  events.addEventListener('location', listener);
  return () => events.removeEventListener('location', listener);
};
export const usePathname = () => useSyncExternalStore(subscribe, () => location.pathname);
export function useSearchParams() {
  const query = useSyncExternalStore(subscribe, () => location.search);
  return useMemo(() => new URLSearchParams(query), [query]);
}
function move(href, replace = false, options) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin) return window.quizball.send({ type: 'external', url: url.href });
  // Signed-in apps share one Settings screen with native links and push controls.
  // Leave the previous game URL intact so Back restores the current screen.
  if (url.pathname === '/settings' && window.quizball.nativeSettings && window.quizball.token) {
    return window.quizball.send({ type: 'settings' });
  }
  if (url.href === location.href) return;
  const oldURL = location.href,
    oldHash = location.hash;
  const depth = (history.state?.depth ?? 0) + (replace ? 0 : 1);
  history[replace ? 'replaceState' : 'pushState']({ depth }, '', url.href);
  if (options?.scroll !== false) window.scrollTo(0, 0);
  notify();
  if (url.hash !== oldHash) {
    window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: url.href }));
    if (url.hash && options?.scroll !== false)
      requestAnimationFrame(() => document.getElementById(url.hash.slice(1))?.scrollIntoView());
  }
}
export const router = {
  push: (path, options) => move(path, false, options),
  replace: (path, options) => move(path, true, options),
  back: () => (history.state?.gameGuard || history.state?.depth ? history.back() : move('/play', true)),
  forward: () => history.forward(),
  refresh: () => window.quizball.send({ type: 'reload', path: location.pathname + location.search }),
  prefetch: () => {},
};
export const useRouter = () => router;
export function redirect(url) {
  queueMicrotask(() => router.replace(url));
  return null;
}
export const notFound = () => redirect('/play');
window.addEventListener('click', (event) => {
  const anchor = event.target.closest?.('a[href]');
  if (
    !anchor ||
    event.defaultPrevented ||
    anchor.hasAttribute('download') ||
    anchor.getAttribute('href').startsWith('#')
  )
    return;
  event.preventDefault();
  move(anchor.href, anchor.dataset.replace === 'true', { scroll: anchor.dataset.scroll !== 'false' });
});
