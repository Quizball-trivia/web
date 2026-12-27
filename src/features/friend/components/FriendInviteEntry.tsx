'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import AppAuthGate from '@/components/auth/AppAuthGate';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/stores/auth.store';
import { useLocale } from '@/contexts/LocaleContext';
import { normalizeFriendInviteCode } from '@/lib/friend/inviteCode';
import { inviteEnvironment, mobileInviteUrl, QUIZBALL_APP_STORE_URL } from '@/lib/friend/mobileInvite';
import { FriendLobbyScreen } from './FriendLobbyScreen';
import { newRoomPathFor, parseFriendLobbyInviteSource } from '../hooks/useFriendLobbyLogic';
import { InPlaceLanguageSwitcher } from '@/components/i18n/LanguageSwitcher';
import { inviteLandingCopy } from '../inviteLandingCopy';
import { gameNames, isDuelGameEnabled, isRoomGameEnabled } from '@/lib/lobby/lobbyModes';
import type { LobbyJoinRoomInfo } from '@/lib/realtime/socket.types';
import { lobbiesRepo } from '@/lib/repositories/lobbies.repo';

type InviteDevice = 'apple' | 'android' | 'computer';

/** An iPad asks for the desktop site and calls itself a Mac; only its touch screen tells them apart. */
function inviteDevice(): InviteDevice {
  const { userAgent, maxTouchPoints } = navigator;
  if (/Android/i.test(userAgent)) return 'android';
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1) ? 'apple' : 'computer';
}
const noSubscribe = () => () => {};

/** The room behind the link; null until the server answers, or when it cannot say. */
function useInviteRoom(code: string | null): LobbyJoinRoomInfo | null {
  const [found, setFound] = useState<{ code: string; room: LobbyJoinRoomInfo | null } | null>(null);
  useEffect(() => {
    if (!code) return;
    let current = true;
    void lobbiesRepo.inviteRoom(code).then((room) => { if (current) setFound({ code, room }); });
    return () => { current = false; };
  }, [code]);
  return found?.code === code ? found.room : null;
}

export function FriendInviteEntry() {
  const params = useParams<{ code: string }>();
  const search = useSearchParams();
  const { locale, setLocale, t } = useLocale();
  const status = useAuthStore(state => state.status);
  const [playOnWeb, setPlayOnWeb] = useState(false);
  // The app is offered only where it can be installed; the first paint has no device yet and shows the browser alone.
  const device = useSyncExternalStore<InviteDevice>(noSubscribe, inviteDevice, () => 'computer');
  const raw = params.code?.trim() ?? '';
  const isHost = raw.toLowerCase() === 'new';
  const code = isHost ? 'new' : normalizeFriendInviteCode(raw);
  // Public game pages have no socket: their "Jugar con un amigo" links here with ?duel=<game>.
  const duelParam = search.get('duel');
  const newRoomDuelGame = isHost && isDuelGameEnabled(duelParam) ? duelParam : null;
  // ...and the 2–6 player room games with ?room=<game>.
  const roomParam = search.get('room');
  const newRoomRoomGame = isHost && !newRoomDuelGame && isRoomGameEnabled(roomParam) ? roomParam : null;
  // ...and "start a new room" after a finished friend game, in that game: ?game=auction|football_grid.
  const gameParam = search.get('game');
  const newRoomGameMode = isHost && !newRoomDuelGame && !newRoomRoomGame && (gameParam === 'auction' || gameParam === 'football_grid') ? gameParam : null;
  const copy = inviteLandingCopy[locale] ?? inviteLandingCopy.en;

  // Someone coming back to their own room (after a duel, a rematch) already chose the browser: no chooser again.
  const returning = ['rematch', 'current_lobby', 'create'].includes(search.get('source') ?? '');
  // ...nor someone reloading an open room page (?web=1: an older page told to reload).
  const reloadedOnWeb = search.get('web') === '1';
  const inRoom = process.env.NEXT_PUBLIC_NATIVE_APP === '1' || isHost || playOnWeb || returning || reloadedOnWeb || status === 'authenticated' || status === 'banned';
  const room = useInviteRoom(!inRoom && status === 'anonymous' ? code : null);

  if (!code) return <main className="min-h-dvh grid place-items-center p-6"><p role="alert">{t('inviteCode.invalid')}</p></main>;
  if (inRoom) {
    return <AppAuthGate><AppShell><FriendLobbyScreen key={code} roomCode={code} isHost={isHost}
      inviteSource={parseFriendLobbyInviteSource(search.get('source'))} newRoomDuelGame={newRoomDuelGame} newRoomRoomGame={newRoomRoomGame} newRoomGameMode={newRoomGameMode} /></AppShell></AppAuthGate>;
  }

  // First-strong isolates: a name in another script must not reorder the sentence around it.
  const name = room?.hostNickname?.trim();
  const host = name ? `\u2068${name}\u2069` : null;
  const someone = host ?? t('friend.inviteHostFallback');
  const game = room && gameNames[room.roomGame ?? room.duelGame ?? room.gameMode ?? ''];
  const ended = room?.roomState === 'ended';
  const playing = room?.roomState === 'in_progress';
  const title = ended ? t('friend.inviteEndedTitle') : playing ? t('friend.inviteInProgressTitle', { host: someone })
    : host ? copy.host.replace('{host}', () => host) : copy.title;
  const subtitle = ended ? t('friend.inviteEndedDescription', { host: someone }) : playing ? t('friend.inviteInProgressDescription')
    : game ? copy.game.replace('{game}', () => t(game)) : copy.subtitle;
  const primary = 'flex min-h-14 w-full items-center justify-center rounded-2xl bg-brand-yellow px-5 py-4 text-center font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-4';

  return <main className="min-h-dvh flex items-center justify-center bg-surface-deep px-5 py-12">
    <section className="w-full max-w-lg rounded-[32px] bg-brand-blue p-7 sm:p-10 text-white shadow-2xl">
      <div className="flex items-center justify-between">
        <p className="text-sm font-black tracking-[0.18em] text-brand-yellow">QUIZBALL</p>
        <InPlaceLanguageSwitcher locale={locale} onSelect={setLocale} />
      </div>
      <h1 className="mt-8 text-4xl sm:text-5xl font-black leading-tight [overflow-wrap:anywhere]">{title}</h1>
      <p className="mt-4 text-lg text-white/80">{subtitle}</p>
      {ended ? <Link href={newRoomPathFor(room)} className={`mt-8 ${primary}`}>{t('friend.inviteNewRoom')}</Link> : <>
        <div className="my-8 rounded-2xl border border-white/25 p-5">
          <p className="text-xs font-bold tracking-widest text-white/70">{copy.code}</p>
          <p className="mt-2 break-all text-4xl font-black tracking-[0.12em] select-all">{code}</p>
        </div>
        <button type="button" onClick={() => setPlayOnWeb(true)} className={primary}>{copy.web}</button>
        {device !== 'computer' && <a href={mobileInviteUrl(code)!} className="mt-3 flex min-h-12 items-center justify-center rounded-2xl border border-white/40 px-5 py-3 text-center font-semibold focus-visible:outline-2 focus-visible:outline-offset-4">{copy.open}</a>}
        {device === 'apple' && inviteEnvironment() === 'production' && (
          <a href={QUIZBALL_APP_STORE_URL} className="mt-4 inline-block text-sm underline underline-offset-4">{copy.store}</a>
        )}
        {device !== 'computer' && inviteEnvironment() !== 'production' && <p className="mt-4 text-sm text-white/80">{copy.staging}</p>}
        {device === 'apple' && <>
          <p className="mt-6 text-sm leading-relaxed text-white/80">{copy.hint}</p>
          <p className="mt-3 text-xs leading-relaxed text-white/65">{copy.embedded}</p>
        </>}
        {playing && <Link href={newRoomPathFor(room)} className="mt-3 flex min-h-12 items-center justify-center rounded-2xl border border-white/40 px-5 py-3 text-center font-semibold">{t('friend.inviteOwnRoom')}</Link>}
      </>}
      <Link href="/" className="mt-6 block w-fit text-sm underline underline-offset-4">Quizball</Link>
    </section>
  </main>;
}
