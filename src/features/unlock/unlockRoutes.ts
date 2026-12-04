/**
 * Where the unlock moment may play on its own (UNLOCK-MOMENT.md "idle screens only"): Play, Profile, Store and the
 * Collection / badge pages. Game routes get it only right after their result sheet closes (the host decides that).
 */
const IDLE_PREFIXES = ["/profile", "/store", "/collection", "/badges"] as const;

export function isIdleRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.split(/[?#]/)[0]!.replace(/\/+$/, "") || "/";
  if (path === "/play") return true;
  return IDLE_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}
