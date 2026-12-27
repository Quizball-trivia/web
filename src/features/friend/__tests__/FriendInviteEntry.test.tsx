import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
const state = vi.hoisted(() => ({ code: 'AB1234', status: 'anonymous', locale: 'en', search: 'source=share', setLocale: vi.fn() }));
vi.mock('next/navigation', () => ({ useParams: () => ({ code: state.code }), useSearchParams: () => new URLSearchParams(state.search) }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: state.locale, setLocale: state.setLocale, t: (s: string) => s }) }));
vi.mock('@/stores/auth.store', () => ({ useAuthStore: (select: (s: unknown) => unknown) => select({ status: state.status }) }));
vi.mock('@/components/auth/AppAuthGate', () => ({ default: ({ children }: { children: React.ReactNode }) => <div data-testid="auth-gate">{children}</div> }));
vi.mock('@/components/layout/AppShell', () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../components/FriendLobbyScreen', () => ({ FriendLobbyScreen: ({ roomCode, isHost, newRoomDuelGame }: { roomCode: string; isHost: boolean; newRoomDuelGame?: string | null }) => <div data-testid="lobby">{roomCode}:{String(isHost)}{newRoomDuelGame ? `:${newRoomDuelGame}` : ''}</div> }));
vi.mock('@/lib/config', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/config')>()), DUEL_GAMES_ENABLED: ['buscaminas'] }));
vi.mock('../hooks/useFriendLobbyLogic', () => ({ parseFriendLobbyInviteSource: (s: string) => s, newRoomPathFor: (room: { gameMode: string }) => `/friend/room/new?game=${room.gameMode}` }));
const inviteRoom = vi.hoisted(() => vi.fn());
vi.mock('@/lib/repositories/lobbies.repo', () => ({ lobbiesRepo: { inviteRoom } }));
import { FriendInviteEntry } from '../components/FriendInviteEntry';
import { inviteLandingCopy } from '../inviteLandingCopy';
import { mobileInviteUrl } from '@/lib/friend/mobileInvite';
import { GET } from '@/app/.well-known/apple-app-site-association/route';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/140 Mobile';
const on = (userAgent: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
afterEach(() => vi.restoreAllMocks());

beforeEach(() => {
  state.code = 'ab1234'; state.status = 'anonymous'; state.search = 'source=share'; state.locale = 'en';
  inviteRoom.mockReset().mockResolvedValue(null);
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api-staging.quizball.io');
});
describe('public invite handoff', () => {
  it('shows an anonymous visitor their code and app handoff without redirecting to login', () => {
    on(IPHONE);
    render(<FriendInviteEntry />);
    expect(screen.getByText('AB1234')).toBeVisible();
    expect(screen.queryByTestId('auth-gate')).toBeNull();
    expect(screen.getByRole('link', { name: 'Open in Quizball' })).toHaveAttribute('href', 'quizball:///friend/room/AB1234?environment=staging');
    expect(screen.queryByRole('link', { name: 'View on the App Store' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Play in browser' }));
    expect(screen.getByTestId('auth-gate')).toBeVisible();
    expect(screen.getByTestId('lobby')).toHaveTextContent('AB1234:false');
  });
  it('puts the browser first, and offers the app only where it can be installed', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.quizball.io');
    const actions = () => [...screen.queryAllByRole('button', { name: 'Play in browser' }), ...screen.queryAllByRole('link')].map((el) => el.textContent);
    const computer = render(<FriendInviteEntry />);
    expect(actions()).toEqual(['Play in browser', 'Quizball']);
    computer.unmount();
    on(ANDROID);
    const android = render(<FriendInviteEntry />);
    expect(actions()).toEqual(['Play in browser', 'Open in Quizball', 'Quizball']);
    android.unmount();
    on(IPHONE);
    render(<FriendInviteEntry />);
    expect(actions()).toEqual(['Play in browser', 'Open in Quizball', 'View on the App Store', 'Quizball']);
    const [web, app] = [screen.getByRole('button', { name: 'Play in browser' }), screen.getByRole('link', { name: 'Open in Quizball' })];
    expect(web.compareDocumentPosition(app) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  const room = (over: object) => ({ roomState: 'open', gameMode: 'room_game', duelGame: null, roomGame: 'tenable', hostNickname: 'Nino $& Vale', ...over });
  it('names who invites and the game, and keeps the plain text when the server cannot say', async () => {
    inviteRoom.mockResolvedValue(room({}));
    const known = render(<FriendInviteEntry />);
    expect(screen.getByRole('heading')).toHaveTextContent('Your friend is waiting.');
    await waitFor(() => expect(screen.getByRole('heading')).toHaveTextContent('Nino $& Vale'));
    expect(screen.getByText('Game: friend.roomTenable')).toBeVisible();
    expect(inviteRoom).toHaveBeenCalledWith('AB1234');
    known.unmount();
    // A game this page does not know, and a host without a name.
    inviteRoom.mockResolvedValue(room({ roomGame: 'from_the_future', hostNickname: null }));
    render(<FriendInviteEntry />);
    await act(async () => {});
    expect(screen.getByRole('heading')).toHaveTextContent('Your friend is waiting.');
    expect(screen.getByText('Join their Quizball lobby.')).toBeVisible();
  });
  it('says a room has ended and offers a new one, without its code', async () => {
    inviteRoom.mockResolvedValue(room({ roomState: 'ended', gameMode: 'auction', roomGame: null }));
    render(<FriendInviteEntry />);
    expect(await screen.findByText('friend.inviteEndedTitle')).toBeVisible();
    expect(screen.getByRole('link', { name: 'friend.inviteNewRoom' })).toHaveAttribute('href', '/friend/room/new?game=auction');
    expect(screen.queryByText('AB1234')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Play in browser' })).toBeNull();
  });
  it('says a game is on, keeps the way back in for its players and offers a room of your own', async () => {
    inviteRoom.mockResolvedValue(room({ roomState: 'in_progress', gameMode: 'auction', roomGame: null }));
    render(<FriendInviteEntry />);
    expect(await screen.findByText('friend.inviteInProgressTitle')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Play in browser' })).toBeEnabled();
    expect(screen.getByRole('link', { name: 'friend.inviteOwnRoom' })).toHaveAttribute('href', '/friend/room/new?game=auction');
  });
  it('asks nothing for a member or a bad code', () => {
    state.status = 'authenticated';
    render(<FriendInviteEntry />).unmount();
    state.status = 'anonymous'; state.code = 'bad/code';
    render(<FriendInviteEntry />);
    expect(inviteRoom).not.toHaveBeenCalled();
  });
  it('has the new texts in every language', () => {
    for (const copy of Object.values(inviteLandingCopy)) {
      expect(copy.host).toContain('{host}');
      expect(copy.game).toContain('{game}');
    }
  });
  it('offers the App Store only for production invitations', () => {
    on(IPHONE);
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.quizball.io');
    render(<FriendInviteEntry />);
    expect(screen.getByRole('link', { name: 'View on the App Store' })).toHaveAttribute('href', 'https://apps.apple.com/app/id6817809479');
    expect(mobileInviteUrl('ab1234')).toContain('environment=production');
  });
  it('a public game page link (/friend/room/new?duel=<game>) opens a duel room for an enabled game only', () => {
    state.code = 'new'; state.search = 'duel=buscaminas';
    const { unmount } = render(<FriendInviteEntry />);
    expect(screen.getByTestId('lobby')).toHaveTextContent('new:true:buscaminas');
    unmount();
    state.search = 'duel=pistas';
    const second = render(<FriendInviteEntry />);
    expect(screen.getByTestId('lobby')).toHaveTextContent(/^new:true$/);
    second.unmount();
    state.code = 'ab1234'; state.status = 'authenticated'; state.search = 'duel=buscaminas';
    render(<FriendInviteEntry />);
    expect(screen.getByTestId('lobby')).toHaveTextContent(/^AB1234:false$/);
  });
  it('rejects malformed codes and does not create an app link', () => {
    state.code = 'bad/code'; render(<FriendInviteEntry />);
    expect(screen.getByRole('alert')).toHaveTextContent('inviteCode.invalid');
    expect(mobileInviteUrl('bad/code')).toBeNull();
  });
  it('serves public JSON for the exact signed bundle and invite paths', async () => {
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect((await response.json()).applinks.details).toEqual([
      { appID: 'D52VX5574L.io.quizball.mobile', paths: ['NOT /friend/room/new', '/friend/room/*', '/play'] },
      { appID: 'N9TWV36HUN.io.quizball.app', paths: ['NOT /friend/room/new', '/friend/room/*', '/play'] },
    ]);
  });
});
