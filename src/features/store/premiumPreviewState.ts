import { create } from "zustand";
import { useAuthStore } from "@/stores/auth.store";

// In-memory design preview only. Never grants an entitlement or changes checkout.
type Period = "year" | "month";
const usePreview = create<{ owner: string | null; period: Period | null }>(() => ({
  owner: null,
  period: null,
}));

export function usePremiumPreview() {
  const viewer = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : "guest"));
  const period = usePreview((s) => (viewer && s.owner === viewer ? s.period : null));
  return {
    active: period !== null,
    period,
    setActive: (on: boolean, plan: Period = "year") =>
      usePreview.setState({ owner: on && viewer ? viewer : null, period: on ? plan : null }),
  };
}
