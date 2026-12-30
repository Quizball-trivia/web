import { act, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ user: null as Record<string, unknown> | null, loaded: 0, removed: 0, early: null as unknown }));
const socket = vi.hoisted(() => ({
  listeners: new Set<(...args: unknown[]) => void>(),
  onAny(listener: (...args: unknown[]) => void) { this.listeners.add(listener); },
  offAny(listener: (...args: unknown[]) => void) { this.listeners.delete(listener); },
}));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (pick: (state: unknown) => unknown) => pick(auth) }));
vi.mock("../marks", () => ({ installMarks: (_client: unknown, _id: string, early: unknown) => { auth.loaded += 1; auth.early = early; return () => { auth.removed += 1; }; } }));

const { AccountKinds } = await import("../AccountKinds");
const view = () => <QueryClientProvider client={new QueryClient()}><AccountKinds /></QueryClientProvider>;

describe("AccountKinds", () => {
  beforeEach(() => { auth.loaded = 0; auth.removed = 0; });

  it("loads nothing for a visitor or an ordinary account", async () => {
    for (const user of [null, { id: "u1" }, { id: "u1", account_kinds: false }]) {
      auth.user = user;
      const page = render(view());
      await act(() => new Promise((done) => setTimeout(done, 20)));
      page.unmount();
    }
    expect(auth.loaded).toBe(0);
    expect(socket.listeners.size).toBe(0);
  });

  it("loads the marks for an account that may have them, and takes them off with it", async () => {
    auth.user = { id: "u1", account_kinds: true };
    const page = render(view());
    await waitFor(() => expect(auth.loaded).toBe(1));
    page.unmount();
    expect(auth.removed).toBe(1);
  });

  it("hands over what the socket said while the marks were loading, then stops listening", async () => {
    auth.user = { id: "u1", account_kinds: true };
    const page = render(view());
    const state = { players: [{ id: "u2", username: "Ann" }] };
    socket.listeners.forEach((listener) => listener("match:rejoined", state));
    await waitFor(() => expect(auth.loaded).toBe(1));
    expect(auth.early).toEqual([[state]]);
    await waitFor(() => expect(socket.listeners.size).toBe(0));
    page.unmount();
  });
});
