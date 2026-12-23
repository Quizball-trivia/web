import { act, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const place = vi.hoisted(() => ({ q: new URLSearchParams("spare=1") }));
vi.mock("next/navigation", () => ({ useSearchParams: () => place.q }));
vi.mock("../catalogue", () => ({ studioGames: () => [{ key: "g", name: "G", flows: [{ id: "play", name: "Play", kind: "play", group: "1v1", render: () => <p>The game</p> }] }] }));
vi.mock("@/contexts/PlayerContext", () => ({ PlayerProvider: ({ children }: { children: React.ReactNode }) => children }));
import { StudioStage } from "../StudioStage";

describe("a game page that HQ loads ahead", () => {
  afterEach(() => vi.restoreAllMocks());
  it("shows nothing until HQ says which screen it is, opens nothing but a Studio screen, and then the next one", async () => {
    const said: unknown[] = [];
    const hq = { postMessage: (m: unknown) => said.push(m) } as unknown as Window;
    vi.spyOn(window, "parent", "get").mockReturnValue(hq);
    const go = vi.spyOn(window.history, "replaceState").mockImplementation((_s, _t, url) => { place.q = new URL(String(url), "http://x").searchParams; });
    const page = render(<StudioStage />);
    await waitFor(() => expect(said).toEqual([{ source: "qb-studio", type: "spare" }]));
    let turn = 0;
    const ask = (open: string, from: Window = hq) => act(() => { window.dispatchEvent(new MessageEvent("message", { source: from, data: { source: "qb-hq", open, turn: ++turn } })); });
    ask("https://elsewhere.test/");
    ask("/dev/studio/play?game=g&flow=play&locale=en", window);
    expect(go).not.toHaveBeenCalled();
    ask("/dev/studio/play?game=g&flow=play&locale=en");
    page.rerender(<StudioStage />);
    await waitFor(() => expect(page.getByText("The game")).toBeTruthy());
    // With the number it was asked with: HQ knows by it that this is not about the screen before.
    const ready = () => ({ source: "qb-studio", type: "ready", game: "g", flow: "play", locale: "en", turn });
    await waitFor(() => expect(said.at(-1)).toEqual(ready()));
    act(() => { window.dispatchEvent(new ErrorEvent("error", { message: "broke" })); });
    expect(said.at(-1)).toEqual({ source: "qb-studio", type: "error", message: "broke", turn });
    // Left: it waits again. Opened again: a new game, not the one from before.
    const before = page.getByText("The game");
    ask("/dev/studio/play?spare=1");
    page.rerender(<StudioStage />);
    await waitFor(() => expect(said.at(-1)).toEqual({ source: "qb-studio", type: "spare" }));
    expect(page.queryByText("The game")).toBeNull();
    ask("/dev/studio/play?game=g&flow=play&locale=en");
    page.rerender(<StudioStage />);
    await waitFor(() => expect(said.at(-1)).toEqual(ready()));
    const again = page.getByText("The game");
    ask("/dev/studio/play?game=g&flow=play&locale=en");
    page.rerender(<StudioStage />);
    expect(again).not.toBe(before);
    expect(page.getByText("The game")).not.toBe(again);
  });
});
