/**
 * A hint, before measuring anything, that this is a weak device (≤ 2 GB of memory or ≤ 2 cores, where the browser
 * says): animations start in their cheaper mode instead of waiting for slow frames to show it.
 */
export function lowEndDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (memory !== undefined && memory <= 2) || (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2);
}
