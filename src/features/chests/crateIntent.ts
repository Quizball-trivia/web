import { useAuthStore } from "@/stores/auth.store";
import { CrateOpenError, createCrateIntent, fetchPendingCrates, openCrate, type CrateIntent, type OpenCrateResponse } from "./crates.api";

/**
 * Crate opens. The server owns each confirmed open (POST /intent: one pending request id per member and crate, the
 * same for every tab and device; it settles once, opened or refused). This file only keeps, per tab, the open on the
 * wire, the receipts already revealed, and a best-effort note of the ids sent, kept until the prize's card has turned
 * face up (so a paid open whose reply was lost, or whose reveal never showed, is still revealed on a later visit). The
 * note is never needed for money: losing it loses at most that reveal ("Your last opens" shows the receipt).
 */

const SENT = "qb.crate.sent.";
/** `received`: paid, its receipt seen here, its reveal not yet face up. */
type Note = CrateIntent & { received?: true };
const memory = new Map<string, Note[]>();

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readSent(account: string): Note[] {
  let stored: Note[] = [];
  try {
    const raw = storage()?.getItem(SENT + account);
    const v = raw ? (JSON.parse(raw) as unknown) : [];
    if (Array.isArray(v)) {
      stored = v.filter((i): i is Note => !!i && typeof i.requestId === "string" && typeof i.crateId === "string" && typeof i.version === "number");
    }
  } catch {
    stored = [];
  }
  const extra = (memory.get(account) ?? []).filter((m) => !stored.some((s) => s.requestId === m.requestId));
  return [...stored, ...extra];
}

function writeSent(account: string, list: Note[]): void {
  memory.set(account, list);
  try {
    storage()?.setItem(SENT + account, JSON.stringify(list.slice(-20)));
  } catch {
    // Memory only: the reveal after a reload is lost, nothing else.
  }
}

/** Ids this browser sent for this account whose outcome it has not seen. */
export const sentCrateOpens = (account: string): CrateIntent[] => readSent(account).filter((i) => !i.received);

function noteSent(account: string, intent: CrateIntent): void {
  const list = readSent(account);
  if (!list.some((i) => i.requestId === intent.requestId)) writeSent(account, [...list, intent]);
}

function noteReceived(account: string, intent: CrateIntent): void {
  const { requestId, crateId, version } = intent;
  writeSent(account, [...readSent(account).filter((i) => i.requestId !== requestId), { requestId, crateId, version, received: true }]);
}

export function forgetSent(account: string, requestId: string): void {
  const list = readSent(account);
  const next = list.filter((i) => i.requestId !== requestId);
  if (next.length !== list.length || memory.has(account)) writeSent(account, next);
}

/**
 * The reply settles the id: a receipt, a refusal the server stored for it, or an id the server does not know for this
 * crate. Anything else (no reply, 5xx, 401, account_mismatch, a flag-off 404 sent before the lookup) leaves it open.
 */
export const settlesId = (error: unknown): boolean =>
  error instanceof CrateOpenError && (error.settled || error.reason === "intent_required" || error.code === "request_id_reused");
const isPendingOnly = (error: unknown) => error instanceof CrateOpenError && error.reason === "intent_pending";

/** The open on the wire per account + crate (across every mounted copy in this tab), so a remount can wait for it. */
export const inFlightOpens = new Map<string, Promise<OpenCrateResponse>>();
export const slotOf = (account: string, crateId: string) => `${account}.${crateId}`;

/** Receipts already revealed on this page, so two mounted copies never reveal the same open twice. */
export const revealedOpens = new Set<string>();
/** Receipts a mounted copy has queued for its reveal; released by that copy when it goes without turning them. */
export const showingOpens = new Set<string>();

/** Its card turned face up: never revealed again, and nothing left to recover. */
export function markRevealed(account: string, requestId: string): void {
  revealedOpens.add(requestId);
  showingOpens.delete(requestId);
  forgetSent(account, requestId);
}

function track(account: string, crateId: string, run: () => Promise<OpenCrateResponse>): Promise<OpenCrateResponse> {
  const slot = slotOf(account, crateId);
  const flying = inFlightOpens.get(slot);
  if (flying) return flying;
  const sent = run().finally(() => {
    if (inFlightOpens.get(slot) === sent) inFlightOpens.delete(slot);
  });
  inFlightOpens.set(slot, sent);
  return sent;
}

async function send(account: string, intent: CrateIntent, replayOnly: boolean): Promise<OpenCrateResponse> {
  if (!replayOnly) noteSent(account, intent);
  try {
    const res = await openCrate(intent.crateId, intent.version, intent.requestId, account, replayOnly ? { replayOnly } : {});
    if (revealedOpens.has(intent.requestId)) forgetSent(account, intent.requestId);
    else noteReceived(account, intent);
    return res;
  } catch (error) {
    if (settlesId(error)) forgetSent(account, intent.requestId);
    throw error;
  }
}

/**
 * A confirmed open of `crateId` (or the one already on the wire in this tab). An id this browser sent earlier for the
 * crate (perhaps from another tab, still in flight) comes first: paid → that receipt is the answer; still pending → that
 * same id is opened (the server's intent lock makes it one charge); refused → forgotten. Any other failure stops here:
 * no new intent while a known id is unresolved. Only then the server's pending intent (the same id in every tab).
 */
export function confirmOpen(account: string, crateId: string, version: number): Promise<OpenCrateResponse> {
  return track(account, crateId, async () => {
    for (const earlier of sentCrateOpens(account).filter((i) => i.crateId === crateId)) {
      try {
        return await send(account, earlier, true);
      } catch (error) {
        if (isPendingOnly(error)) return send(account, earlier, false);
        if (!settlesId(error)) throw error;
      }
    }
    const intent = await createCrateIntent(crateId, version, account);
    return send(account, intent, false);
  });
}

/**
 * After a reload: the server's pending opens of this account, and the ids this browser sent. A pending one runs only
 * where the shelf is usable (`runPending`); everywhere else every id is asked for its receipt only, so an open never
 * paid is never run from here (the server would refuse it anyway). Resolves to the receipts to reveal.
 */
export async function recoverOpens(account: string, runPending: boolean): Promise<OpenCrateResponse[]> {
  // Opens on the wire from an earlier mount are joined, taken now: they may settle while the list loads.
  const flying = [...inFlightOpens].filter(([slot]) => slot.startsWith(`${account}.`)).map(([slot, p]) => ({ slot, p }));
  const pending = await fetchPendingCrates(account).catch(() => [] as CrateIntent[]);
  const out: OpenCrateResponse[] = [];
  const busy = new Set(flying.map((f) => f.slot));
  for (const { p } of flying) {
    try {
      out.push(await p);
    } catch {
      // Left for the next visit.
    }
  }
  const ids = new Map<string, { intent: CrateIntent; run: boolean }>();
  for (const intent of readSent(account)) ids.set(intent.requestId, { intent, run: false });
  for (const intent of pending) ids.set(intent.requestId, { intent, run: runPending });
  for (const { intent, run } of ids.values()) {
    if (signedInAccount() !== account) break;
    if (busy.has(slotOf(account, intent.crateId)) || out.some((r) => r.receipt.requestId === intent.requestId)) continue;
    try {
      out.push(await track(account, intent.crateId, () => send(account, intent, !run)));
    } catch {
      // Left for the next visit (or settled and forgotten).
    }
  }
  return out;
}

export const signedInAccount = (): string | null => {
  const st = useAuthStore.getState();
  return st.status === "authenticated" ? st.user?.id ?? null : null;
};
