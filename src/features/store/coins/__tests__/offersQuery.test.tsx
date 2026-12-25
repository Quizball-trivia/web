import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const apiFetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/client", async (orig) => ({ ...(await orig<object>()), apiFetch }));

import { useAuthStore } from "@/stores/auth.store";
import { useRealMoneyOffers } from "../realMoney";

type User = NonNullable<ReturnType<typeof useAuthStore.getState>["user"]>;
const user = (favorite_club: string) => ({ id: "u1", favorite_club, country: "GE" }) as unknown as User;

beforeEach(() => apiFetch.mockReset().mockResolvedValue({ offers: [] }));

it("asks for the offers again when the player changes their favourite club: the Fan Kit is another one", async () => {
  useAuthStore.setState({ status: "authenticated", user: user("Arsenal") });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  renderHook(() => useRealMoneyOffers(true), { wrapper });
  await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(1));
  act(() => useAuthStore.setState({ user: user("Celtic") }));
  await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(2));
});
