/* eslint-disable @next/next/no-html-link-for-pages -- plain anchors on purpose: the header's coin pill is one */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";

import { SEARCH_DEBOUNCE_MS, StoreSearchBar, useStoreSections } from "../StoreSearchBar";

/** Viewport tops (px) the fake layout gives each element, by id or data attribute. */
let tops: Record<string, number> = {};
const rect = (top: number) => ({ top, bottom: top + 100, left: 0, right: 400, width: 400, height: 100, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;

function Harness({ applied = "", onApply = () => {}, hideHair = true }: { applied?: string; onApply?: (q: string) => void; hideHair?: boolean }) {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const sections = useStoreSections(root, 0);
  return (
    <div ref={setRoot}>
      <StoreSearchBar root={root} sections={sections} applied={applied} onApply={onApply} />
      <section id="jerseys" />
      <section id="card-animations" />
      <section id="hair" hidden={hideHair} />
      <section id="not-a-store-section" />
    </div>
  );
}

const chips = () => screen.getAllByRole("link").map((a) => a.textContent);
const current = () => screen.getAllByRole("link").find((a) => a.getAttribute("aria-current") === "location")?.textContent;

beforeEach(() => {
  tops = { slot: 100, jerseys: 300, "card-animations": 1500, hair: 2500 };
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const key = this.id || (this.hasAttribute("data-store-search-slot") ? "slot" : "");
    return rect(tops[key] ?? 0);
  });
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.history.replaceState(null, "", "/store");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("StoreSearchBar", () => {
  it("has a chip for each store section in the page, in page order, skipping hidden ones", async () => {
    const { rerender } = render(<Harness />);
    await waitFor(() => expect(chips()).toEqual(["All", "Jerseys", "Card animations"]));
    expect(current()).toBe("All");
    rerender(<Harness hideHair={false} />);
    await waitFor(() => expect(chips()).toEqual(["All", "Jerseys", "Card animations", "Hair"]));
    expect(screen.getByRole("navigation", { name: "Store sections" })).toBeInTheDocument();
  });

  it("scrolls a tapped chip's section under the bar, lights the chip and puts it in the address", async () => {
    render(<Harness />);
    await waitFor(() => expect(chips()).toContain("Card animations"));
    fireEvent.click(screen.getByRole("link", { name: "Card animations" }));
    expect(window.scrollBy).toHaveBeenCalledWith({ top: 1500 - 12, behavior: "smooth" });
    expect(current()).toBe("Card animations");
    expect(window.location.hash).toBe("#card-animations");

    fireEvent.click(screen.getByRole("link", { name: "All" }));
    expect(window.scrollBy).toHaveBeenLastCalledWith({ top: 100, behavior: "smooth" });
    expect(window.location.hash).toBe("");
  });

  it("scrolls to a section a link elsewhere on the page points at (the header's coin pill), and leaves other links alone", async () => {
    render(
      <>
        <a href="/store#card-animations">pill</a>
        <a href="/store#not-a-store-section">other</a>
        <a href="/profile#card-animations">elsewhere</a>
        <Harness />
      </>,
    );
    await waitFor(() => expect(chips()).toContain("Card animations"));
    const click = (name: string) => fireEvent.click(screen.getByRole("link", { name }));
    click("pill");
    expect(window.scrollBy).toHaveBeenCalledWith({ top: 1500 - 12, behavior: "smooth" });
    expect(current()).toBe("Card animations");
    expect(window.location.hash).toBe("#card-animations");
    vi.mocked(window.scrollBy).mockClear();
    click("other");
    click("elsewhere");
    expect(window.scrollBy).not.toHaveBeenCalled();
  });

  it("lands exactly once a chip's smooth scroll stops, when the cards on the way turned out taller or shorter", async () => {
    render(<Harness />);
    await waitFor(() => expect(chips()).toContain("Card animations"));
    fireEvent.click(screen.getByRole("link", { name: "Card animations" }));
    expect(window.scrollBy).toHaveBeenCalledWith({ top: 1500 - 12, behavior: "smooth" });
    // The scroll ends with the section 148 px lower than planned (cards above it laid out at their real size).
    tops["card-animations"] = 160;
    fireEvent.scroll(document);
    fireEvent(document, new Event("scrollend"));
    await waitFor(() => expect(window.scrollBy).toHaveBeenLastCalledWith({ top: 148, behavior: "auto" }));
  });

  it("doesn't correct a chip's scroll the viewer has taken over", async () => {
    render(<Harness />);
    await waitFor(() => expect(chips()).toContain("Card animations"));
    fireEvent.click(screen.getByRole("link", { name: "Card animations" }));
    tops["card-animations"] = 160;
    fireEvent.wheel(window);
    fireEvent.scroll(document);
    fireEvent(document, new Event("scrollend"));
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(window.scrollBy).toHaveBeenCalledTimes(1);
  });

  it("lights the chip of the section scrolled under the bar, and pins the bar once its place scrolls away", async () => {
    render(<Harness />);
    await waitFor(() => expect(chips()).toContain("Card animations"));
    tops = { slot: -400, jerseys: -100, "card-animations": 600, hair: 2000 };
    act(() => {
      document.dispatchEvent(new Event("scroll"));
    });
    await waitFor(() => expect(current()).toBe("Jerseys"));
    expect(document.querySelector("[data-store-search-bar]")).toHaveAttribute("data-stuck");

    tops = { slot: -1600, jerseys: -1300, "card-animations": 10, hair: 900 };
    act(() => {
      document.dispatchEvent(new Event("scroll"));
    });
    await waitFor(() => expect(current()).toBe("Card animations"));

    tops = { slot: 100, jerseys: 300, "card-animations": 1500, hair: 2500 };
    act(() => {
      document.dispatchEvent(new Event("scroll"));
    });
    await waitFor(() => expect(current()).toBe("All"));
    expect(document.querySelector("[data-store-search-bar]")).not.toHaveAttribute("data-stuck");
  });

  it("opens at a deep-linked section once it is in the page (#hash or ?cat=)", async () => {
    window.history.replaceState(null, "", "/store#card-animations");
    render(<Harness />);
    await waitFor(() => expect(window.scrollBy).toHaveBeenCalledWith({ top: 1500 - 12, behavior: "auto" }));
    expect(current()).toBe("Card animations");
  });

  it("follows ?cat= too", async () => {
    window.history.replaceState(null, "", "/store?cat=jerseys");
    render(<Harness />);
    await waitFor(() => expect(window.scrollBy).toHaveBeenCalledWith({ top: 300 - 12, behavior: "auto" }));
  });

  it("keeps modified clicks (new tab) as plain links, and sends keyboard focus into the section", async () => {
    render(<Harness />);
    await waitFor(() => expect(chips()).toContain("Card animations"));
    const chip = screen.getByRole("link", { name: "Card animations" });
    expect(fireEvent.click(chip, { metaKey: true })).toBe(true);
    expect(window.scrollBy).not.toHaveBeenCalled();
    fireEvent.click(chip, { detail: 0 });
    expect(document.getElementById("card-animations")).toHaveFocus();
  });

  it("ignores a malformed fragment and still follows ?cat=", async () => {
    window.history.replaceState(null, "", "/store?cat=jerseys#%");
    render(<Harness />);
    await waitFor(() => expect(window.scrollBy).toHaveBeenCalledWith({ top: 300 - 12, behavior: "auto" }));
  });

  it("stops following a deep link once the viewer scrolls", async () => {
    window.history.replaceState(null, "", "/store#card-animations");
    render(<Harness />);
    await waitFor(() => expect(window.scrollBy).toHaveBeenCalled());
    const calls = vi.mocked(window.scrollBy).mock.calls.length;
    fireEvent.wheel(window);
    tops = { ...tops, "card-animations": 2000 };
    await new Promise((r) => setTimeout(r, 80));
    expect(vi.mocked(window.scrollBy).mock.calls.length).toBe(calls);
  });

  it("has a search field in a search landmark; the phone's search button opens it; typing applies after a pause", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const onApply = vi.fn();
      render(<Harness onApply={onApply} />);
      expect(screen.getByRole("search", { name: "Search the store" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Search the store" }));
      const input = screen.getByRole("searchbox", { name: "Search the store" });
      fireEvent.change(input, { target: { value: "go" } });
      fireEvent.change(input, { target: { value: "gold " } });
      expect(onApply).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
      expect(onApply).toHaveBeenCalledTimes(1);
      expect(onApply).toHaveBeenCalledWith("gold");
    } finally {
      vi.useRealTimers();
    }
  });

  it("clears at once (the yellow close button and Escape), and a quick new search doesn't bring the old one back", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const onApply = vi.fn();
      render(<Harness applied="gold" onApply={onApply} />);
      expect(screen.getByRole("searchbox")).toHaveValue("gold");
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(onApply).toHaveBeenLastCalledWith("");
      fireEvent.click(screen.getByRole("button", { name: "Search the store" }));
      const input = screen.getByRole("searchbox");
      expect(input).toHaveValue("");
      fireEvent.change(input, { target: { value: "h" } });
      act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
      expect(onApply.mock.calls.map(([q]) => q)).toEqual(["", "h"]);
      fireEvent.keyDown(input, { key: "Escape" });
      expect(onApply).toHaveBeenLastCalledWith("");
      expect(input).toHaveValue("");
    } finally {
      vi.useRealTimers();
    }
  });
});
