import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const retire = vi.fn();
let token: string | null = "a".repeat(64);
vi.mock("@/lib/config", () => ({ SEASON_3_ENABLED: true, API_BASE_URL: "http://api.invalid" }));
vi.mock("@/lib/guest/guestSession", () => ({ GUEST_TOKEN_HEADER: "x-guest-token", peekGuestToken: () => token, retireGuestToken: (t: string) => retire(t) }));
vi.mock("@/hooks/useTierLabel", () => ({ useTierLabel: () => (tier: string) => tier }));

const { GuestProgressCard } = await import("../GuestProgressCard");

afterEach(() => { cleanup(); vi.unstubAllGlobals(); retire.mockReset(); token = "a".repeat(64); });

const json = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

describe("GuestProgressCard", () => {
  it.each(["Add your guest progress", "Not mine — skip"])("holds Social sign-in until the visitor chooses %s", async (choice) => {
    vi.stubGlobal("fetch", vi.fn((url: string) => Promise.resolve(url.endsWith("/skip") ? json(null, 204) : json({ games: [], coins: 200 }))));
    const blocked = vi.fn();
    render(<GuestProgressCard locale="en" requireConfirmation onBlocked={blocked} />);
    const button = await screen.findByRole("button", { name: choice });
    expect(blocked).not.toHaveBeenCalledWith(false);
    fireEvent.click(button);
    await waitFor(() => expect(blocked).toHaveBeenLastCalledWith(false));
    if (choice === "Not mine — skip") expect(retire).toHaveBeenCalledWith(token);
    else expect(retire).not.toHaveBeenCalled();
  });

  it("holds sign-up while the progress is being read, then shows what would be added and lets it be skipped (server first)", async () => {
    let answer: (value: unknown) => void = () => undefined;
    const fetchMock = vi.fn<(url: string, init?: { method?: string }) => Promise<unknown>>((url) => (url.endsWith("/skip") ? Promise.resolve(json(null, 204)) : new Promise((resolve) => { answer = resolve; })));
    vi.stubGlobal("fetch", fetchMock);
    const blocked = vi.fn();
    render(<GuestProgressCard locale="en" onBlocked={blocked} />);
    expect(blocked).toHaveBeenLastCalledWith(true);
    expect(screen.queryByText("Checking your guest progress")).toBeNull();
    answer(json({ games: [{ game: "tenable", placed: true, placement: { played: 3, needed: 3 }, rp: 581, tier: "Reserve" }], coins: 300 }));
    await waitFor(() => expect(blocked).toHaveBeenLastCalledWith(false));
    expect(screen.getByText(/Reserve · 581 Elo · \+300 coins/)).toBeTruthy();
    fireEvent.click(screen.getByText("Not mine — skip"));
    await waitFor(() => expect(retire).toHaveBeenCalledWith(token));
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).endsWith("/rank-progress/skip") && init?.method === "POST")).toBe(true);
    expect(screen.queryByText("Not mine — skip")).toBeNull();
  });

  it("\"Not mine\" keeps the card and the token when the server could not close the record", async () => {
    vi.stubGlobal("fetch", vi.fn((url: string) => Promise.resolve(url.endsWith("/skip") ? json(null, 503) : json({ games: [], coins: 200 }))));
    render(<GuestProgressCard locale="en" />);
    fireEvent.click(await screen.findByText("Not mine — skip"));
    await waitFor(() => expect((screen.getByText("Not mine — skip") as HTMLButtonElement).disabled).toBe(false));
    expect(retire).not.toHaveBeenCalled();
  });

  it("a preview that cannot be read keeps sign-up held until the visitor retries or continues explicitly without it", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(json(null, 500))));
    const blocked = vi.fn();
    render(<GuestProgressCard locale="en" onBlocked={blocked} />);
    const without = await screen.findByText("Continue without guest progress");
    expect(blocked).toHaveBeenLastCalledWith(true);
    expect(retire).not.toHaveBeenCalled();
    fireEvent.click(without);
    await waitFor(() => expect(retire).toHaveBeenCalledWith(token));
    await waitFor(() => expect(blocked).toHaveBeenLastCalledWith(false));
  });

  it("nothing to add, or no guest session: draws nothing and never holds sign-up", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(json(null))));
    const blocked = vi.fn();
    const { container } = render(<GuestProgressCard locale="en" onBlocked={blocked} />);
    await waitFor(() => expect(blocked).toHaveBeenLastCalledWith(false));
    expect(container.textContent).toBe("");
    cleanup();
    token = null;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const idle = vi.fn();
    render(<GuestProgressCard locale="en" onBlocked={idle} />);
    expect(idle).toHaveBeenLastCalledWith(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
