import { act, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeferredCardArt } from "../public/DeferredCardArt";

vi.mock("../public/PublicGameArt", () => ({
  PublicGameArt: (props: Record<string, unknown>) => <div data-testid="art" data-props={JSON.stringify(props)} />,
}));

afterEach(() => { vi.unstubAllGlobals(); });

describe("DeferredCardArt", () => {
  it("shows no artwork until intersection, then the art with the latest props", () => {
    let notify!: IntersectionObserverCallback;
    let options: IntersectionObserverInit | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback, init?: IntersectionObserverInit) { notify = callback; options = init; }
      observe = observe;
      disconnect = disconnect;
    });
    const view = render(<DeferredCardArt slug="pistas" sizes="200px" className="size-full" />);
    expect(view.container.firstChild).toHaveClass("size-full");
    expect(options).toEqual({ rootMargin: "200px" });
    expect(observe).toHaveBeenCalledOnce();
    expect(screen.queryByTestId("art")).not.toBeInTheDocument();
    view.rerender(<DeferredCardArt slug="name-chain" sizes="300px" className="size-full" />);
    act(() => notify([{ isIntersecting: false }] as IntersectionObserverEntry[], {} as IntersectionObserver));
    expect(screen.queryByTestId("art")).not.toBeInTheDocument();
    view.rerender(<DeferredCardArt slug="shared-player" sizes="400px" className="size-full" />);
    act(() => notify([{ isIntersecting: true }] as IntersectionObserverEntry[], {} as IntersectionObserver));
    expect(JSON.parse(screen.getByTestId("art").dataset.props!)).toEqual({ slug: "shared-player", sizes: "400px", className: "size-full" });
    expect(disconnect).toHaveBeenCalledOnce();
    view.unmount();
    expect(disconnect).toHaveBeenCalledTimes(2);
  });

  it("still shows artwork when IntersectionObserver is unavailable", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<DeferredCardArt slug="pistas" sizes="200px" />);
    await waitFor(() => expect(screen.getByTestId("art")).toBeInTheDocument());
  });

  // A lazily loaded art chunk brings its own stylesheet, and that stylesheet arriving as the page comes alive kills the
  // page for a first-time visitor (production, 21 to 25 December 2026).
  it("does not load the art as a separate chunk", () => {
    expect(readFileSync("src/features/marketing/public/DeferredCardArt.tsx", "utf8")).not.toMatch(/next\/dynamic|import\(/);
  });
});

// The same for the page's leaderboard: its lazy chunk was what killed the Auction, Tic Tac Toe and Kick Off pages.
it("does not load the page boards as separate chunks", () => {
  expect(readFileSync("src/features/marketing/public/PublicPageBoard.tsx", "utf8")).not.toMatch(/next\/dynamic|import\(/);
});
