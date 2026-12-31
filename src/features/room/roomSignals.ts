import type { RoomSignal, RoomSignalSent } from '@/lib/realtime/socket.types';

/**
 * What the other player of a 1v1 match is doing right now, told ahead of the state (backend room-signals.service).
 * Only ever a hint: the snapshot that follows is what counts, and an older server sends none.
 */
export interface RivalNow {
  /** The category under their finger in this round (null: none right now). */
  touch: { key: number; categoryId: string } | null;
  /** The number question they have begun to type an answer to. */
  typing: number | null;
  /** The question they have answered, and the number question they have locked. */
  answered: number | null;
  guessed: number | null;
}

export const NO_SIGNALS: RivalNow = { touch: null, typing: null, answered: null, guessed: null };

export function withSignal(now: RivalNow, signal: RoomSignal): RivalNow {
  switch (signal.kind) {
    case 'touch':
      return { ...now, touch: signal.categoryId === null ? null : { key: signal.key, categoryId: signal.categoryId } };
    case 'typing':
    case 'answered':
    case 'guessed':
      return now[signal.kind] === signal.key ? now : { ...now, [signal.kind]: signal.key };
    default:
      // A newer server's signal.
      return now;
  }
}

/** The category under a pointer changes faster than anybody can follow: one every so often, and always the last. */
export const TOUCH_GAP_MS = 150;

export function signalSender(emit: (signal: RoomSignalSent) => void) {
  let sentAt = -Infinity;
  let last = '';
  let timer = 0;
  const go = (signal: RoomSignalSent, key: string) => {
    if (key === last) return;
    sentAt = performance.now();
    last = key;
    emit(signal);
  };
  return {
    send(signal: RoomSignalSent) {
      const key = JSON.stringify(signal);
      window.clearTimeout(timer);
      const wait = signal.kind === 'touch' ? sentAt + TOUCH_GAP_MS - performance.now() : 0;
      if (wait > 0) timer = window.setTimeout(() => go(signal, key), wait);
      else go(signal, key);
    },
    stop() {
      window.clearTimeout(timer);
      last = '';
    },
  };
}
