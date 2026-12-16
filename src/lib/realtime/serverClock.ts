/**
 * The server's clock as seen from here, from the stamp on each room update (stamped before the server read it, so
 * this runs a little behind the server: a deadline built on it errs early, never late).
 */
let offsetMs: number | null = null;

export function noteServerTime(serverMs: number): void {
  offsetMs = serverMs - Date.now();
}

/** Server time now, or null before any stamped update arrived. */
export function serverNowMs(): number | null {
  return offsetMs === null ? null : Date.now() + offsetMs;
}
