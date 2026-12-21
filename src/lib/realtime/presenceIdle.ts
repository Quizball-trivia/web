import type { Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from './socket.types';

export const IDLE_AFTER_MS = 5 * 60_000;
const CHECK_MS = 30_000;
// The server forgets a report after 10 minutes, so an open tab repeats its state well before that.
const REPEAT_MS = 4 * 60_000;
const INPUTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;

/** Tells friends this tab is idle after five minutes without input (a hidden tab gets none). */
export function installIdleReporter(socket: Socket<ServerToClientEvents, ClientToServerEvents>): () => void {
  if (typeof window === 'undefined') return () => {};
  let lastInput = Date.now();
  let reported: boolean | null = null;
  let reportedAt = 0;

  const report = (force: boolean) => {
    if (!socket.connected) return;
    const idle = Date.now() - lastInput >= IDLE_AFTER_MS;
    if (!force && idle === reported && Date.now() - reportedAt < REPEAT_MS) return;
    reported = idle;
    reportedAt = Date.now();
    socket.emit('presence:idle', { idle });
  };
  const input = () => {
    lastInput = Date.now();
    if (reported) report(false);
  };
  const visible = () => {
    if (!document.hidden) input();
  };

  for (const name of INPUTS) window.addEventListener(name, input, { passive: true, capture: true });
  document.addEventListener('visibilitychange', visible);
  let timer: number | undefined;
  const stop = () => {
    window.clearInterval(timer);
    timer = undefined;
  };
  socket.on('connect', () => {
    report(true);
    timer ??= window.setInterval(() => report(false), CHECK_MS);
  });
  socket.on('disconnect', stop);
  // The socket's own listeners go with the socket (its owner removes them all); these outlive it.
  return () => {
    for (const name of INPUTS) window.removeEventListener(name, input, { capture: true });
    document.removeEventListener('visibilitychange', visible);
    stop();
  };
}
