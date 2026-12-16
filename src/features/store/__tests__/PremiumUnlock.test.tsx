import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PremiumUnlock } from "../PremiumUnlock";
import { PremiumBanner } from "../PremiumPreview";
import type { Membership } from "../premiumBilling";

const sound = vi.hoisted(() => ({ isMuted: vi.fn(() => false), subscribeMuted: vi.fn(() => () => {}) }));
vi.mock("@/lib/sounds/gameSounds", () => sound);
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: Object.assign(() => "viewer", { getState: () => ({ user: { id: "viewer" } }) }),
}));

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
  sound.isMuted.mockReturnValue(false);
});

it("plays once even in strict mode, replays from a tap when autoplay is blocked and stops on close", async () => {
  const play = vi.mocked(HTMLMediaElement.prototype.play);
  play.mockRejectedValueOnce(new DOMException("Tap required", "NotAllowedError"));
  const view = render(
    <StrictMode>
      <PremiumUnlock plan="month" onClose={vi.fn()} />
    </StrictMode>,
  );
  const replay = await screen.findByRole("button", { name: "Replay with sound" });
  expect(play).toHaveBeenCalledTimes(1);
  fireEvent.click(replay);
  expect(play).toHaveBeenCalledTimes(2);
  expect(screen.getByText(/Monthly plan/)).toBeVisible();
  vi.mocked(HTMLMediaElement.prototype.pause).mockClear();
  view.unmount();
  expect(HTMLMediaElement.prototype.pause).toHaveBeenCalledOnce();
});

it("honors mute on launch and replay", async () => {
  sound.isMuted.mockReturnValue(true);
  render(<PremiumUnlock plan="year" onClose={vi.fn()} />);
  await waitFor(() => expect(sound.isMuted).toHaveBeenCalled());
  fireEvent.click(screen.getByText("Replay"));
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
});

const active: Membership = {
  plan: "year",
  active: true,
  state: "active",
  cancelAtEnd: false,
  paidUntil: "2030-01-01",
};
it("waits for the paid wallet and consumes the return only once", async () => {
  const client = new QueryClient();
  const page = (membership: Membership) => (
    <QueryClientProvider client={client}>
      <PremiumBanner membership={membership} />
    </QueryClientProvider>
  );
  sessionStorage.setItem("qb:premium-return:viewer", "year:" + Date.now());
  const view = render(page({ ...active, active: false, state: "pending" }));
  expect(screen.queryByText("Premium unlocked!")).toBeNull();
  view.rerender(page(active));
  expect(await screen.findByText("Premium unlocked!")).toBeVisible();
  expect(screen.getByText(/Yearly plan/)).toBeVisible();
  fireEvent.click(screen.getByText("Continue"));
  view.unmount();
  render(page(active));
  expect(screen.queryByText("Premium unlocked!")).toBeNull();
});

it.each([
  ["other", "year", 0],
  ["viewer", "month", 0],
  ["viewer", "year", 86400001],
] as const)("skips an unrelated or expired checkout (%s, %s, %i)", (owner, plan, age) => {
  sessionStorage.setItem("qb:premium-return:" + owner, plan + ":" + (Date.now() - age));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PremiumBanner membership={active} />
    </QueryClientProvider>,
  );
  expect(screen.queryByText("Premium unlocked!")).toBeNull();
});
