import type { FinishKey } from "./rewards.api";

/**
 * Finishes whose reward has not been seen yet, kept for this tab so a reload before the player leaves the result does
 * not lose them. `owner`: the account's id, or "guest".
 */
export interface WaitingReward extends FinishKey { owner: string }

const KEY = "quizball:rewards:waiting";
const MAX = 20;

export function waitingRewards(): WaitingReward[] {
  try {
    const list: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(list)) return [];
    return list.filter((e): e is WaitingReward => typeof e?.owner === "string" && typeof e?.source === "string" && typeof e?.ref === "string");
  } catch {
    return [];
  }
}

function write(list: WaitingReward[]): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch { /* storage blocked: the rewards still show in this page */ }
}

const same = (a: WaitingReward, b: WaitingReward) => a.owner === b.owner && a.source === b.source && a.ref === b.ref;

export function keepWaiting(entry: WaitingReward): void {
  const list = waitingRewards();
  if (!list.some((e) => same(e, entry))) write([...list, { owner: entry.owner, source: entry.source, ref: entry.ref }]);
}

export function doneWaiting(entry: WaitingReward): void {
  write(waitingRewards().filter((e) => !same(e, entry)));
}

/** Another account (or a sign-out): the last owner's are dropped. */
export function dropWaitingOf(owner: string): void {
  write(waitingRewards().filter((e) => e.owner !== owner));
}
