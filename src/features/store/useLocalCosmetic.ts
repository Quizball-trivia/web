import { useSyncExternalStore, useMemo } from "react";
import { useAuthStore } from "@/stores/auth.store";
const change = "quizball:cosmetic-preview";
const subscribe = (notify: () => void) => {
  window.addEventListener(change, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(change, notify);
    window.removeEventListener("storage", notify);
  };
};
const serverSnapshot = () => null;

/** Keep preview selections per account in this browser while the API's item switch is off. */
export function useLocalCosmetic(slot: string, disabled: boolean) {
  const owner = useAuthStore(s => s.status === "authenticated" ? s.user?.id : undefined);
  const key = process.env.NODE_ENV === "development" && disabled && owner ? `qb.${slot}.preview.${owner}` : null;
  const selected = useSyncExternalStore(key ? subscribe : () => () => {}, () => {
    if (!key) return null;
    try { return localStorage.getItem(key); } catch { return null; }
  }, serverSnapshot);
  return useMemo(() => key ? {
    selected,
    choose(id: string | null) {
      try {
        localStorage.setItem(key, id ?? "none");
        window.dispatchEvent(new Event(change));
        return true;
      } catch {
        return false;
      }
    },
  } : null, [key, selected]);
}
