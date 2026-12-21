import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const mocks = vi.hoisted(() => ({
  auth: { status: "authenticated", user: { id: "friend" } } as { status: string; user: { id: string } | null },
  pending: [] as Array<{ viewer: string; resolve: (awards: unknown[]) => void }>,
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: typeof mocks.auth) => unknown) => selector(mocks.auth),
}));
vi.mock("@/lib/repositories/eventAwards.repo", () => ({
  getUserEventAwards: () => new Promise((resolve) => {
    mocks.pending.push({ viewer: mocks.auth.user?.id ?? "", resolve: (awards) => resolve({ data: awards, error: null }) });
  }),
}));

const { useUserEventAwards } = await import("../eventAwards.queries");

const award = { id: "a1", eventSlug: "weekend-league-2026-10-10", place: 1, awardedAt: "2026-10-11T00:00:00Z" };

describe("useUserEventAwards: cached per viewer", () => {
  it("a stranger signing in on the same browser never sees the friend's result for that profile", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = function Wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    };
    const view = renderHook(() => useUserEventAwards("target"), { wrapper });

    await waitFor(() => expect(mocks.pending).toHaveLength(1));
    act(() => mocks.pending[0]!.resolve([award]));
    await waitFor(() => expect(view.result.current.data).toEqual([award]));

    mocks.auth = { status: "authenticated", user: { id: "stranger" } };
    view.rerender();
    expect(view.result.current.data).toBeUndefined();
    await waitFor(() => expect(mocks.pending).toHaveLength(2));
    expect(mocks.pending[1]!.viewer).toBe("stranger");
    expect(view.result.current.data).toBeUndefined();

    act(() => mocks.pending[1]!.resolve([]));
    await waitFor(() => expect(view.result.current.data).toEqual([]));

    mocks.auth = { status: "anonymous", user: null };
    view.rerender();
    expect(view.result.current.data).toBeUndefined();
  });
});
