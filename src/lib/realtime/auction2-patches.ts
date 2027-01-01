import type { Auction2FinishedPayload, Auction2PatchPayload, Auction2State, Auction2StatePayload } from '@/features/auction2/types';

type Listener = (payload: Auction2StatePayload) => void;
interface PatchSocket {
  on(event: 'auction2:state', listener: Listener): unknown;
  on(event: 'auction2:patch', listener: (patch: Auction2PatchPayload) => void): unknown;
  on(event: 'auction2:finished', listener: (result: Auction2FinishedPayload) => void): unknown;
  on(event: 'auction2:error', listener: (error: { code: string; meta?: Record<string, unknown> }) => void): unknown;
  on(event: 'disconnect', listener: () => void): unknown;
  emit(event: 'auction2:sync', payload: { matchId: string; patches: true }): unknown;
  listeners(event: 'auction2:state'): Listener[];
}

/** Two servers can send one table's changes in the wrong order: the missing one gets this long before the whole table is asked for. */
const GAP_WAIT_MS = 400;
const ASK_AGAIN_MS = 2_000;
/** Unanswered this often, it asks more slowly: the change it misses can be the last one, so it never stops. */
const ASKS = 15;
const ASK_SLOWLY_MS = 10_000;
const MATCHES_HELD = 3;
const PATCHES_HELD = 40;

type Node = Record<string | number, unknown>;

/** The state after `ops`; what they do not touch keeps its identity. Throws when they are about another state. */
export function applyStatePatch<T>(state: T, ops: Auction2PatchPayload['ops']): T {
  const copies = new Set<unknown>();
  const own = (value: unknown): Node => {
    if (typeof value !== 'object' || value === null) throw new Error('auction2_patch_mismatch');
    if (copies.has(value)) return value as Node;
    const copy = (Array.isArray(value) ? value.slice() : { ...value }) as Node;
    copies.add(copy);
    return copy;
  };
  let root: unknown = state;
  for (const op of ops) {
    if (op.path.length === 0) {
      root = op.value;
      continue;
    }
    root = own(root);
    let node = root as Node;
    for (const key of op.path.slice(0, -1)) node = (node[key] = own(node[key])) as Node;
    const last = op.path[op.path.length - 1];
    if ('value' in op) node[last] = op.value;
    else delete node[last];
  }
  return root as T;
}

/**
 * After a change the server sends only what changed (`auction2:patch`) to a page that asked for it in its sync.
 * This turns each back into the `auction2:state` everything else here listens to.
 * The answer tells a state older than one already seen: a sync can be answered late.
 */
export function relayAuction2Patches(socket: PatchSocket): (payload: Pick<Auction2StatePayload, 'matchId' | 'stateVersion'>) => boolean {
  const held = new Map<string, Auction2StatePayload>();
  const waiting = new Map<string, Map<number, Auction2PatchPayload & { receivedAt: number }>>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const asked = new Map<string, { at: number; times: number }>();
  /** Its result came: the state that shows it must follow. */
  const over = new Set<string>();
  /** Being played when the connection dropped, and not seen since: the screen still shows it. */
  const dropped = new Set<string>();

  const forget = (matchId: string) => {
    held.delete(matchId);
    waiting.delete(matchId);
    asked.delete(matchId);
    over.delete(matchId);
    dropped.delete(matchId);
    clearTimeout(timers.get(matchId));
    timers.delete(matchId);
  };
  const hold = (payload: Auction2StatePayload) => {
    dropped.delete(payload.matchId);
    held.delete(payload.matchId);
    held.set(payload.matchId, payload);
    for (const matchId of held.keys()) if (held.size > MATCHES_HELD) forget(matchId);
  };

  const isOld = (payload: Pick<Auction2StatePayload, 'matchId' | 'stateVersion'>) => payload.stateVersion < (held.get(payload.matchId)?.stateVersion ?? -Infinity);
  const isBehind = (matchId: string) => Boolean(waiting.get(matchId)?.size)
    || (over.has(matchId) && (held.has(matchId) ? held.get(matchId)!.state.phase !== 'finished' : dropped.has(matchId)));

  const ask = (matchId: string) => {
    if (timers.has(matchId)) return;
    const last = asked.get(matchId);
    const again = (last?.at ?? -Infinity) + (last && last.times >= ASKS ? ASK_SLOWLY_MS : ASK_AGAIN_MS) - Date.now();
    timers.set(matchId, setTimeout(() => {
      timers.delete(matchId);
      if (!isBehind(matchId)) return;
      asked.set(matchId, { at: Date.now(), times: (last?.times ?? 0) + 1 });
      socket.emit('auction2:sync', { matchId, patches: true });
      // Asked until answered: a lost answer must not leave the table behind.
      ask(matchId);
    }, Math.max(GAP_WAIT_MS, again)));
  };

  const drain = (matchId: string) => {
    const patches = waiting.get(matchId);
    for (let current = held.get(matchId); patches && current; current = held.get(matchId)) {
      for (const from of patches.keys()) if (from < current.stateVersion) patches.delete(from);
      const patch = patches.get(current.stateVersion);
      if (!patch) break;
      patches.delete(patch.fromVersion);
      let state: Auction2State;
      try {
        state = applyStatePatch(current.state, patch.ops);
      } catch {
        // What is held stays: it tells an older state that comes late. The change waits for the whole table.
        patches.set(patch.fromVersion, patch);
        break;
      }
      // The clocks on screen are set by when this is handed on, not by when it came.
      const waited = Date.now() - patch.receivedAt;
      const now = Date.parse(patch.serverNow) + waited;
      const serverNow = waited > 0 && Number.isFinite(now) ? new Date(now).toISOString() : patch.serverNow;
      const payload: Auction2StatePayload = { matchId, state, stateVersion: patch.stateVersion, serverNow, event: patch.event };
      hold(payload);
      for (const listener of socket.listeners('auction2:state')) listener(payload);
    }
    if (isBehind(matchId)) {
      ask(matchId);
      return;
    }
    waiting.delete(matchId);
    asked.delete(matchId);
    clearTimeout(timers.get(matchId));
    timers.delete(matchId);
  };

  socket.on('auction2:state', (payload) => {
    if (held.get(payload.matchId) === payload || isOld(payload)) return;
    hold(payload);
    // After the other listeners have seen this one.
    if (waiting.has(payload.matchId) || over.has(payload.matchId)) queueMicrotask(() => drain(payload.matchId));
  });
  socket.on('auction2:patch', (patch) => {
    const current = held.get(patch.matchId);
    if (current && patch.fromVersion < current.stateVersion) return;
    const patches = waiting.get(patch.matchId) ?? new Map<number, Auction2PatchPayload & { receivedAt: number }>();
    patches.set(patch.fromVersion, { ...patch, receivedAt: Date.now() });
    if (patches.size > PATCHES_HELD) patches.delete(patches.keys().next().value!);
    waiting.set(patch.matchId, patches);
    for (const matchId of waiting.keys()) if (waiting.size > MATCHES_HELD && matchId !== patch.matchId) forget(matchId);
    drain(patch.matchId);
  });
  socket.on('auction2:finished', ({ matchId }) => {
    // Kept also when nothing is held: after a reconnect the state from before the end can still be on its way.
    over.delete(matchId);
    over.add(matchId);
    for (const old of over) if (over.size > MATCHES_HELD) over.delete(old);
    drain(matchId);
  });
  socket.on('auction2:error', ({ code, meta }) => {
    if ((code === 'auction2_match_not_found' || code === 'auction2_not_in_match') && typeof meta?.matchId === 'string') forget(meta.matchId);
  });
  // The next connection may be another user's, and is sent the whole state anyway.
  socket.on('disconnect', () => {
    const playing = [...dropped, ...[...held.values()].filter(({ state }) => state.phase !== 'finished').map(({ matchId }) => matchId)].slice(-MATCHES_HELD);
    for (const matchId of new Set([...held.keys(), ...waiting.keys(), ...timers.keys(), ...over])) forget(matchId);
    dropped.clear();
    for (const matchId of playing) dropped.add(matchId);
  });
  return isOld;
}
