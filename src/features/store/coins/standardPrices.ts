/** Set after a card from a standard-price country was refused at the lower price: show standard prices this session. */
const STANDARD_KEY = "qb.store.rm.standard";

// Storage can be blocked: this page view still remembers.
let standardNow = false;

export function markStandard(): void {
  standardNow = true;
  try {
    window.sessionStorage.setItem(STANDARD_KEY, "1");
  } catch {
    // Kept above.
  }
}

export function readStandard(): boolean {
  if (standardNow) return true;
  try {
    return window.sessionStorage.getItem(STANDARD_KEY) === "1";
  } catch {
    return false;
  }
}
