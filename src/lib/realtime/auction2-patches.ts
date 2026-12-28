import type { Auction2PatchPayload, Auction2State, Auction2StatePayload } from '@/features/auction2/types';

type Listener = (payload: Auction2StatePayload) => void;
interface PatchSocket {
  connected: boolean;
  on(event: 'auction2:state', listener: Listener): unknown;
  on(event: 'auction2:patch', listener: (patch: Auction2PatchPayload) => void): unknown;
  emit(event: 'auction2:sync', payload: { matchId: string; patches: true }): unknown;
  listeners(event: 'auction2:state'): Listener[];
}

/** Two servers can send one table's changes in the wrong order: the missing one gets this long before the whole table is asked for. */
const GAP_WAIT_MS = 400;
const ASK_AGAIN_MS = 2_000;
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
 */
export function relayAuction2Patches(socket: PatchSocket): void {
  const held = new Map<string, Auction2StatePayload>();
  const waiting = new Map<string, Map<number, Auction2PatchPayload>>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const askedAt = new Map<string, number>();

  const forget = (matchId: string) => {
    held.delete(matchId);
    waiting.delete(matchId);
    askedAt.delete(matchId);
    clearTimeout(timers.get(matchId));
    timers.delete(matchId);
  };
  const hold = (payload: Auction2StatePayload) => {
    held.delete(payload.matchId);
    held.set(payload.matchId, payload);
    for (const matchId of held.keys()) if (held.size > MATCHES_HELD) forget(matchId);
  };

  const ask = (matchId: string) => {
    if (timers.has(matchId)) return;
    const again = (askedAt.get(matchId) ?? -Infinity) + ASK_AGAIN_MS - Date.now();
    timers.set(matchId, setTimeout(() => {
      timers.delete(matchId);
      if (!waiting.get(matchId)?.size) return;
      askedAt.set(matchId, Date.now());
      // (Offline, the reconnect asks.)
      if (socket.connected) socket.emit('auction2:sync', { matchId, patches: true });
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
        held.delete(matchId);
        patches.set(patch.fromVersion, patch);
        break;
      }
      const payload: Auction2StatePayload = { matchId, state, stateVersion: patch.stateVersion, serverNow: patch.serverNow, event: patch.event };
      hold(payload);
      for (const listener of socket.listeners('auction2:state')) listener(payload);
    }
    if (patches?.size) {
      ask(matchId);
      return;
    }
    waiting.delete(matchId);
    clearTimeout(timers.get(matchId));
    timers.delete(matchId);
  };

  socket.on('auction2:state', (payload) => {
    const current = held.get(payload.matchId);
    if (current === payload || (current && payload.stateVersion < current.stateVersion)) return;
    hold(payload);
    // After the other listeners have seen this one.
    if (waiting.has(payload.matchId)) queueMicrotask(() => drain(payload.matchId));
  });
  socket.on('auction2:patch', (patch) => {
    const current = held.get(patch.matchId);
    if (current && patch.fromVersion < current.stateVersion) return;
    const patches = waiting.get(patch.matchId) ?? new Map<number, Auction2PatchPayload>();
    patches.set(patch.fromVersion, patch);
    if (patches.size > PATCHES_HELD) patches.delete(patches.keys().next().value!);
    waiting.set(patch.matchId, patches);
    drain(patch.matchId);
  });
}
