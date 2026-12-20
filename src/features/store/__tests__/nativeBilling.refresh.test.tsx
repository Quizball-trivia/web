import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { DevicePurchases } from "../nativeBilling";

afterEach(() => {
  useAuthStore.setState({ user: null } as never);
});

it("refreshes balances after a delivered purchase even when the device cannot restore", () => {
  useAuthStore.setState({ user: { id: "user-1" } } as never);
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <DevicePurchases>
        <span />
      </DevicePurchases>
    </QueryClientProvider>,
  );

  act(() => {
    window.dispatchEvent(new Event("quizball-purchase"));
  });

  expect(invalidate).toHaveBeenCalledTimes(1);
  const predicate = invalidate.mock.calls[0]![0]!.predicate!;
  expect(predicate({ queryKey: ["store", "wallet"] } as never)).toBe(true);
  expect(predicate({ queryKey: ["unrelated"] } as never)).toBe(false);
});
