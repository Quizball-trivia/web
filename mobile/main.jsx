import { DevicePurchases } from '@/features/store/nativeBilling';
import '@/styles/poppins.css';
import '@/styles/globals.css';
import '@/styles/application-utilities.css';
import { Suspense, lazy, useMemo, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Providers } from '@/app/providers';
import AppLayout from '@/app/(app)/layout';
import FullscreenLayout from '@/app/(fullscreen)/layout';
import { PlayOrderProvider } from '@/features/play/PlayOrderProvider';
import { parsePlayPopularity } from '@/features/play/playCatalog';
import { createPlayOrderLoader } from '@/features/play/playOrderLoader';
import { timeoutSignal } from '@/lib/timeoutSignal';
import { PlayPageBody } from '@/app/(app)/play/PlayPageBody';
import { LeaderboardPageScreen } from '@/features/leaderboard/LeaderboardScreen';
import { TeamOfSeasonLink } from '@/features/awards/season2/TeamOfSeasonLink';
import { Season3GamePage } from '@/features/play/season3/gamePage/GamePage';
import { FriendInviteEntry } from '@/features/friend/components/FriendInviteEntry';
import { Params, router, usePathname, useSearchParams, useParams } from './navigation';
import { isSupportedLocale } from '@/lib/i18n/locale-config';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { useLocale } from '@/contexts/LocaleContext';
import { hubLocaleOf, isPublicGamePath } from '@/lib/routes/publicHub';
import { findPublishedGame } from '@/lib/seo/public-games';
import pages from 'mobile-routes';

const Room = lazy(() => import('@/features/room/RoomScreen').then((m) => ({ default: m.RoomScreen })));
const Duel = lazy(() => import('@/features/duel/DuelScreen').then((m) => ({ default: m.DuelScreen })));
const Landing = lazy(() => import('./landing'));
const routes = Object.entries(pages).map(([key, [group, load]]) => [key, group, lazy(load)]);
routes.push(
  ['/play', 'app', PlayPageBody],
  ['/play/game/[slug]', 'app', () => <Season3GamePage slug={useParams().slug} />],
  [
    '/leaderboard',
    'app',
    () => (
      <>
        <TeamOfSeasonLink />
        <LeaderboardPageScreen />
      </>
    ),
  ],
  ['/sala/[matchId]', 'fullscreen', () => <Room matchId={useParams().matchId} />],
  ['/duelo/[matchId]', 'fullscreen', () => <Duel matchId={useParams().matchId} />],
  ['/friend/room/[code]', 'invite', FriendInviteEntry],
);
function resolvePage(path) {
  const parts = decodeURI(path).split('/').filter(Boolean);
  for (const [key, group, Page] of routes) {
    const pattern = key.split('/').filter(Boolean);
    const params = {};
    if (
      pattern.length !== parts.length ||
      !pattern.every((part, i) => {
        if (!part.startsWith('[')) return part === parts[i];
        params[part.slice(1, -1)] = parts[i];
        return true;
      })
    )
      continue;
    return { group, Page, params, promised: Promise.resolve(params) };
  }
  if (hubLocaleOf(path)) return { group: 'app', Page: PlayPageBody, params: {} };
  if (isPublicGamePath(decodeURI(path))) {
    const game = findPublishedGame(...parts);
    if (game) return { group: 'app', Page: Landing, params: { game, locale: parts[0] } };
  }
  return { group: 'app', Page: Fallback, params: {} };
}
function Fallback() {
  useEffect(() => router.replace('/play'), []);
  return null;
}
function Screens() {
  const path = usePathname(),
    query = useSearchParams();
  const { locale } = useLocale();
  const { Page, group, params, promised } = useMemo(() => resolvePage(path), [path]);
  const search = useMemo(() => Promise.resolve(Object.fromEntries(query)), [query]);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    window.quizball.send({ type: 'locale', locale });
  }, [locale]);
  useEffect(() => {
    window.quizball.send({ type: 'route', path: path + location.search, canGoBack: !!(history.state?.gameGuard || history.state?.depth) });
  }, [path, query]);
  const content = (
    <Suspense
      fallback={
        <div className="m-auto size-8 animate-spin rounded-full border-4 border-white/20 border-t-white" />
      }
    >
      <Page key={path} params={promised} searchParams={search} />
    </Suspense>
  );
  return (
    <Params.Provider value={params}>
      {group === 'invite' ? (
        content
      ) : group === 'app' ? (
        <AppLayout>{content}</AppLayout>
      ) : (
        <FullscreenLayout>{content}</FullscreenLayout>
      )}
    </Params.Provider>
  );
}
const loadOrder = createPlayOrderLoader(async () => {
  const response = await fetch(window.quizball.api + '/api/v1/guest/play-popularity', {
    signal: timeoutSignal(2500),
  });
  return response.ok ? parsePlayPopularity(await response.json()) : null;
});
export async function mount(locale) {
  const order = await loadOrder();
  if (isSupportedLocale(locale)) storage.set(STORAGE_KEYS.LOCALE, locale);
  window.quizball.router = router;
  createRoot(document.getElementById('root'), {
    onUncaughtError(err) {
      console.error(err);
      window.quizball.send({ type: 'failed' });
    },
  }).render(
    <Providers initialLocale={locale}>
      <PlayOrderProvider value={order}>
        <DevicePurchases>
          <Screens />
        </DevicePurchases>
      </PlayOrderProvider>
    </Providers>,
  );
}
