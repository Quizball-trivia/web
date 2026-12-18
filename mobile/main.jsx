import { prepareGuestHandoff } from './guestHandoff';
import { connectDevicePreferences } from '@/lib/preferences/devicePreferences';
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
import { decodePath, routePriority, useSignedIn, Params, router, usePathname, useSearchParams, useParams } from './navigation';
import { isSupportedLocale } from '@/lib/i18n/locale-config';
import { storage, STORAGE_KEYS } from '@/utils/storage';
import { useLocale } from '@/contexts/LocaleContext';
import { isDuelGameEnabled, isRoomGameEnabled } from '@/lib/lobby/lobbyModes';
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
routes.sort(routePriority);
function resolvePage(path) {
  const decoded = decodePath(path);
  if (decoded === null) return { group: 'app', Page: Fallback, params: {} };
  const parts = decoded.split('/').filter(Boolean);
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
  if (isPublicGamePath(decoded)) {
    const game = findPublishedGame(...parts);
    if (game) return { group: 'app', Page: Landing, params: { game, locale: parts[0] } };
  }
  return { group: 'app', Page: Fallback, params: {} };
}
function Fallback() {
  useEffect(() => router.replace('/play'), []);
  return null;
}
// Never silently create the default Auction room for an expired game link.
// A guest already in a room may still use its code during a provisioning drain.
function RoomNotice({ message, login }) {
  const { t } = useLocale();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface-page p-6 text-center text-white">
      <p role="alert" className="text-lg font-bold">{t(message)}</p>
      {login && (
        <button className="min-h-12 rounded-xl bg-brand-blue px-6 font-bold" onClick={() => window.quizball.send({ type: 'login' })}>
          {t('welcome.signInTab')}
        </button>
      )}
      <button className="min-h-12 px-4 font-bold text-brand-yellow" onClick={() => router.replace(login ? '/play' : '/play/friend')}>
        {t(login ? 'navigation.home' : 'friend.backToFriendHub')}
      </button>
    </main>
  );
}
function BackToPlay() {
  const { t } = useLocale();
  return (
    <button type="button" className="min-h-12 text-brand-yellow" onClick={() => router.replace('/play')}>
      {t('navigation.home')}
    </button>
  );
}
function RetryGames() {
  const { t } = useLocale();
  return (
    <div role="status" data-games-unavailable className="mx-4 my-2 flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-brand-yellow px-3 font-poppins text-sm text-black">
      <span className="py-2">{t('common.connectionBad')}</span>
      <button type="button" className="min-h-11 font-bold underline" onClick={router.refresh}>
        {t('common.tryAgain')}
      </button>
    </div>
  );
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
  const creating = group === 'invite' && params.code?.toLowerCase() === 'new';
  const hub = path === '/play/friend';
  const signedIn = useSignedIn();
  const { guestRooms, capabilitiesUnavailable } = window.quizball;
  const retryGames = capabilitiesUnavailable && (path === '/play' || path.startsWith('/play/game/') || hub);
  if (creating && capabilitiesUnavailable && (query.has('duel') || query.has('room'))) {
    return (
      <div className="flex min-h-dvh flex-col justify-center">
        <RetryGames />
        <BackToPlay />
      </div>
    );
  }
  if (!signedIn && ((guestRooms === 'closed' && (hub || group === 'invite')) ||
      (guestRooms === 'rejoin' && (hub || creating)))) {
    return <RoomNotice message="welcome.loginTitle" login />;
  }
  if (creating && query.has('duel') && !isDuelGameEnabled(query.get('duel'))) {
    return <RoomNotice message="friend.errorDuelUnavailable" />;
  }
  if (creating && query.has('room') && !isRoomGameEnabled(query.get('room'))) {
    return <RoomNotice message="friend.errorRoomGameUnavailable" />;
  }
  const content = (
    <Suspense
      fallback={
        <div className="m-auto size-8 animate-spin rounded-full border-4 border-white/20 border-t-white" />
      }
    >
      {retryGames && <RetryGames />}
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
export async function mount(locale, preferences, account) {
  prepareGuestHandoff(account);
  connectDevicePreferences(preferences, window.quizball.send);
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
