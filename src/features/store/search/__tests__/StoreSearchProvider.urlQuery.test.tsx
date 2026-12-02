import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, waitFor } from "@testing-library/react";

let q = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(q ? { q } : {}) }));
vi.mock("../../earn/api", async (original) => ({ ...(await original<object>()), useEarnItems: () => [] }));

import { StoreSearchProvider, useStoreSearchQuery } from "../StoreSearchProvider";
import { StoreSearchHeader } from "../StoreSearchParts";
import { SEARCH_DEBOUNCE_MS } from "../StoreSearchBar";

function Applied() {
  return <output data-testid="applied">{useStoreSearchQuery()?.applied ?? ""}</output>;
}
function Store() {
  return (
    <StoreSearchProvider enabled parts={{}} kitIds="">
      <StoreSearchHeader root={null} />
      <Applied />
    </StoreSearchProvider>
  );
}
const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

describe("store search and an outside change to ?q=", () => {
  it("follows the new query, shows it in the field and drops the old query's pending address write", async () => {
    q = "jersey";
    window.history.replaceState(null, "", "/store?q=jersey");
    const view = render(<Store />);
    const input = () => view.container.querySelector("input")!;
    await waitFor(() => expect(input().value).toBe("jersey"));

    // Typed: applies after the debounce; its address write waits a second.
    fireEvent.change(input(), { target: { value: "boots" } });
    await wait(SEARCH_DEBOUNCE_MS + 50);
    expect(view.getByTestId("applied").textContent).toBe("boots");

    // A link on the mounted store changes ?q= before that write lands.
    q = "hair";
    window.history.pushState(null, "", "/store?q=hair");
    view.rerender(<Store />);
    await waitFor(() => expect(view.getByTestId("applied").textContent).toBe("hair"));
    expect(input().value).toBe("hair");

    await wait(1300);
    expect(new URLSearchParams(window.location.search).get("q")).toBe("hair");
    expect(input().value).toBe("hair");
  });

  it("an outside change while typing replaces the typed text, and its pending apply never lands", async () => {
    q = "";
    window.history.replaceState(null, "", "/store");
    const view = render(<Store />);
    fireEvent.click(view.container.querySelector("[data-store-search-toggle]")!);
    await waitFor(() => expect(view.container.querySelector("input")).not.toBeNull());
    const input = view.container.querySelector("input")!;
    fireEvent.change(input, { target: { value: "glasses" } });
    q = "frames";
    view.rerender(<Store />);
    await wait(SEARCH_DEBOUNCE_MS + 100);
    expect(view.getByTestId("applied").textContent).toBe("frames");
    expect(view.container.querySelector("input")!.value).toBe("frames");
  });

  it("a typed query's pending address write never overwrites an outside change React hasn't delivered yet", async () => {
    q = "";
    window.history.replaceState(null, "", "/store");
    const view = render(<Store />);
    fireEvent.click(view.container.querySelector("[data-store-search-toggle]")!);
    await waitFor(() => expect(view.container.querySelector("input")).not.toBeNull());
    fireEvent.change(view.container.querySelector("input")!, { target: { value: "boots" } });
    await wait(SEARCH_DEBOUNCE_MS + 50);
    // The address changes (a navigation) before the store hears about it.
    window.history.pushState(null, "", "/store?q=hair");
    await wait(1300);
    expect(new URLSearchParams(window.location.search).get("q")).toBe("hair");
  });

  it("an outside removal of ?q= clears and folds the field", async () => {
    q = "jersey";
    window.history.replaceState(null, "", "/store?q=jersey");
    const view = render(<Store />);
    await waitFor(() => expect(view.container.querySelector("input")?.value).toBe("jersey"));
    q = "";
    view.rerender(<Store />);
    await waitFor(() => expect(view.container.querySelector("input")).toBeNull());
    expect(view.getByTestId("applied").textContent).toBe("");
  });
});
