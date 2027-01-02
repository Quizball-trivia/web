import type { CaptureResult } from 'posthog-js';

// Mirrors the sanitised posthog-js stream into our own events table (CMS Analytics) through the same-origin
// relay /api/e, which forwards to the backend's /api/v1/e. The backend re-checks every rule below.

const ALLOWED_EVENTS: ReadonlySet<string> = new Set([
  '$pageview', '$web_vitals', '$identify', 'api_error', 'auth_panel_shown', 'auth_started',
  'campaign_quiz_hub_click', 'campaign_quiz_hub_view', 'campaign_quiz_page_view', 'daily_challenge_completed',
  'daily_challenge_quit', 'daily_challenge_started', 'friend_lobby_invite_accepted', 'friend_lobby_invite_sent',
  'game_complete', 'game_start', 'game_view', 'guest_converted', 'guest_member_play_started', 'guest_play_started',
  'guest_returning_member_linked', 'item_purchased', 'graphics_view', 'kickoff_answer_trace', 'match_disconnected', 'match_forfeit', 'match_started',
  'matchmaking_human_found',
  'matchmaking_started', 'mobile_verification_failed', 'mode_selected', 'onboarding_completed', 'purchase_cancelled',
  'purchase_modal_opened', 'quiz_complete', 'quiz_start', 'signup_click', 'signup_page_view', 'signup_started',
  'socket_connection_failed', 'socket_reconnected', 'store_viewed', 'wl_checkin_completed', 'wl_entry_completed',
  'lobby_invite_copied',
  'customise_opened', 'coin_offer_shown', 'coin_offer_clicked',
  'checkout_opened', 'checkout_closed', 'checkout_started', 'checkout_returned',
  'store_test_seen', 'shirt_tried', 'shirt_goal_set', 'shirt_goal_shown',
  'season3_trailer_impression', 'season3_trailer_click', 'season3_trailer_started', 'season3_trailer_progress',
  'season3_trailer_completed', 'season3_trailer_skip', 'season3_trailer_close', 'season3_trailer_error',
]);
// Server-only events (account_created, match_completed, lobby_created, lobby_joined,
// ranked_queue_join_ignored, partner_*) are left out above: the server copy is the truth.

const MAX_PROPS = 40;
const MAX_PROPS_BYTES = 4 * 1024;
const MAX_STRING = 300;
const FLUSH_DELAY_MS = 15_000;
const FLUSH_AT = 30;
const MAX_BATCH_EVENTS = 50;
const MAX_BODY_BYTES = 60_000;
// Browsers cap the total of in-flight keepalive bodies per page at 64 KB; beyond that fetch rejects.
const KEEPALIVE_BUDGET_BYTES = 60_000;
const MAX_QUEUE = 500;
const RETRY_DELAY_MS = 3_000;
const ENDPOINT = '/api/e';

const DROPPED_KEYS: ReadonlySet<string> = new Set([
  '$set', '$set_once', '$active_feature_flags', 'token', '$sent_at', '$lib_version', '$insert_id', '$window_id',
  '$pageview_id', '$time', 'distinct_id', '$session_id',
]);
const SENSITIVE_KEY = /email|phone|password|token/i;
const PERSON_NAME_KEY = /^\$?(name|nickname|username|display_name|first_name|last_name|full_name)$/i;

// Column-backed and spec-listed properties win when an event has more than MAX_PROPS keys.
const PRIORITY_KEYS: ReadonlySet<string> = new Set([
  '$pathname', '$host', '$referring_domain', '$browser', '$os', '$device_type', '$current_url', '$referrer',
  '$search_engine', '$lib', '$anon_distinct_id', '$raw_user_agent',
]);
const PRIORITY_PREFIXES = ['$initial_', 'utm_', '$web_vitals_', '$session_entry_'];

export type MirroredEvent = {
  id: string;
  event: string;
  ts: string;
  distinct_id: string;
  session_id?: string;
  props: Record<string, string | number | boolean>;
};

function isDroppedKey(key: string): boolean {
  if (DROPPED_KEYS.has(key) || key.startsWith('$feature/') || key.startsWith('$elements')) return true;
  if (SENSITIVE_KEY.test(key)) return true;
  return PERSON_NAME_KEY.test(key);
}

function keyRank(key: string): number {
  if (PRIORITY_KEYS.has(key) || PRIORITY_PREFIXES.some((prefix) => key.startsWith(prefix))) return 0;
  return key.startsWith('$') ? 2 : 1;
}

function primitive(value: unknown): string | number | boolean | undefined {
  if (typeof value === 'string') return value.length > MAX_STRING ? value.slice(0, MAX_STRING) : value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'boolean') return value;
  return undefined;
}

let encoder: TextEncoder | null = null;
function byteLength(text: string): number {
  encoder ??= new TextEncoder();
  return encoder.encode(text).length;
}

export function buildMirrorProps(properties: Record<string, unknown> | undefined): MirroredEvent['props'] {
  const entries: Array<[string, string | number | boolean, number]> = [];
  for (const [key, raw] of Object.entries(properties ?? {})) {
    if (isDroppedKey(key)) continue;
    const value = primitive(raw);
    if (value !== undefined) entries.push([key, value, keyRank(key)]);
  }
  entries.sort((a, b) => a[2] - b[2]);
  const kept = entries.slice(0, MAX_PROPS);
  let props = Object.fromEntries(kept.map(([key, value]) => [key, value]));
  while (kept.length > 0 && byteLength(JSON.stringify(props)) > MAX_PROPS_BYTES) {
    kept.pop();
    props = Object.fromEntries(kept.map(([key, value]) => [key, value]));
  }
  return props;
}

export function buildMirroredEvent(result: CaptureResult): MirroredEvent | null {
  if (!ALLOWED_EVENTS.has(result.event)) return null;
  const properties = result.properties ?? {};
  const distinctId = properties.distinct_id;
  if ((typeof distinctId !== 'string' && typeof distinctId !== 'number') || distinctId === '') return null;
  if (typeof result.uuid !== 'string' || result.uuid === '') return null;
  const timestamp = result.timestamp instanceof Date && !Number.isNaN(result.timestamp.getTime())
    ? result.timestamp
    : new Date();
  const sessionId = properties.$session_id;
  return {
    id: result.uuid,
    event: result.event,
    ts: timestamp.toISOString(),
    distinct_id: String(distinctId),
    ...(typeof sessionId === 'string' && sessionId ? { session_id: sessionId } : {}),
    props: buildMirrorProps(properties),
  };
}

let queue: string[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let listening = false;
let keepaliveInFlight = 0;
let requestsInFlight = 0;
// On a stalled connection batches would otherwise pile up as pending fetches while the queue looks empty.
const MAX_IN_FLIGHT = 4;
const REQUEST_TIMEOUT_MS = 10_000;

// Batches waiting for a free request slot; bounded so a dead connection can't grow memory.
const MAX_WAITING = 16;
let waiting: Array<{ body: string; size: number; retried: boolean }> = [];

function drainWaiting(): void {
  while (requestsInFlight < MAX_IN_FLIGHT && waiting.length > 0) {
    const next = waiting.shift()!;
    send(next.body, next.size, next.retried);
  }
}

function send(body: string, size: number, retried: boolean): void {
  if (requestsInFlight >= MAX_IN_FLIGHT) {
    if (waiting.length < MAX_WAITING) waiting.push({ body, size, retried });
    return;
  }
  const keepalive = keepaliveInFlight + size <= KEEPALIVE_BUDGET_BYTES;
  if (keepalive) keepaliveInFlight += size;
  requestsInFlight += 1;
  // AbortController + timer rather than AbortSignal.timeout, which older browsers lack.
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const deadline = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;
  const settle = () => {
    if (deadline !== null) clearTimeout(deadline);
    if (keepalive) keepaliveInFlight -= size;
    requestsInFlight -= 1;
    drainWaiting();
  };
  try {
    fetch(ENDPOINT, { method: 'POST', keepalive, headers: { 'content-type': 'application/json' }, body, signal: controller?.signal })
      .then(settle, () => {
        settle();
        if (!retried) setTimeout(() => send(body, size, true), RETRY_DELAY_MS);
      });
  } catch {
    settle();
  }
}

export function flushMirror(): void {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (queue.length === 0) return;
  const pending = queue;
  queue = [];
  let batch: string[] = [];
  let batchBytes = 0;
  const emit = () => {
    if (batch.length === 0) return;
    const body = `{"events":[${batch.join(',')}]}`;
    send(body, byteLength(body), false);
    batch = [];
    batchBytes = 0;
  };
  for (const serialized of pending) {
    const size = byteLength(serialized) + 1;
    if (batch.length >= MAX_BATCH_EVENTS || batchBytes + size + 16 > MAX_BODY_BYTES) emit();
    batch.push(serialized);
    batchBytes += size;
  }
  emit();
}

function onPageHidden(): void {
  try {
    if (document.visibilityState === 'hidden') flushMirror();
  } catch { /* analytics never interrupts the page */ }
}

function listen(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('pagehide', () => { try { flushMirror(); } catch { /* see onPageHidden */ } });
  document.addEventListener('visibilitychange', onPageHidden);
}

export function mirrorCapture(result: CaptureResult | null): void {
  try {
    if (!result || !ALLOWED_EVENTS.has(result.event)) return;
    const event = buildMirroredEvent(result);
    if (!event || queue.length >= MAX_QUEUE) return;
    queue.push(JSON.stringify(event));
    listen();
    if (queue.length >= FLUSH_AT) flushMirror();
    else flushTimer ??= setTimeout(flushMirror, FLUSH_DELAY_MS);
  } catch { /* analytics never interrupts the page */ }
}

export function resetMirrorForTests(): void {
  waiting = [];
  requestsInFlight = 0;
  if (flushTimer !== null) clearTimeout(flushTimer);
  flushTimer = null;
  queue = [];
  keepaliveInFlight = 0;
}
