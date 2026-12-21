import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";

vi.mock("next/navigation", () => ({ usePathname: () => "/play" }));

const { resetRewardOpening, useRewardOpening } = await import("../useRewardOpening");

function Host({ id }: { id: string | null }) {
  const open = useRewardOpening(id);
  return open ? <div data-open={id} /> : null;
}
const opened = () => [...document.querySelectorAll("[data-open]")].map((e) => e.getAttribute("data-open"));

beforeEach(() => {
  vi.useFakeTimers();
  resetRewardOpening();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useRewardOpening", () => {
  it("two hosts that find the screen free in the same tick open one after the other", async () => {
    const view = render(<><Host id="streak:a" /><Host id="saved:b" /></>);
    await act(async () => { await vi.advanceTimersByTimeAsync(450); });
    expect(opened()).toEqual(["streak:a"]);
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000); });
    expect(opened()).toEqual(["streak:a"]);
    view.rerender(<><Host id={null} /><Host id="saved:b" /></>);
    await act(async () => { await vi.advanceTimersByTimeAsync(1_100); });
    expect(opened()).toEqual(["saved:b"]);
  });

  it("waits while a Radix menu is open", async () => {
    const menu = document.createElement("div");
    menu.setAttribute("role", "menu");
    menu.setAttribute("data-state", "open");
    document.body.appendChild(menu);
    render(<Host id="saved:c" />);
    await act(async () => { await vi.advanceTimersByTimeAsync(2_500); });
    expect(opened()).toEqual([]);
    menu.remove();
    await act(async () => { await vi.advanceTimersByTimeAsync(1_100); });
    expect(opened()).toEqual(["saved:c"]);
  });
});
