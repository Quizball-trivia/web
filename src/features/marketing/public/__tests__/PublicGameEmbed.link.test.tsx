import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";

const call = vi.hoisted(() => vi.fn());
vi.mock("@/lib/repositories/dailyGameApi", async (real) => ({ ...(await real<object>()), createDailyGameCall: () => call }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { avatarCustomization: null } }) }));
vi.mock("next/navigation", async (real) => ({ ...(await real<object>()), useRouter: () => ({ push: vi.fn() }) }));
const { PublicGameEmbed } = await import("../PublicGameEmbed");

const TODAY = "2027-01-08", BEFORE = "2027-01-07";
const SIGN_IN = "Today's game needs an account. As a guest you can play past days.";
const GAMES = [["Played for Both", "shared-player"], ["Top 10", "tenable"], ["Horserace", "football-horserace"]] as const;
const asked = (path: string) => call.mock.calls.filter(([p]) => String(p).startsWith(path));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T15:00:00Z`));
  call.mockImplementation(async (path: string) => {
    if (path.startsWith("/boards")) return { days: { [BEFORE]: 1, [TODAY]: 1 } };
    if (path.startsWith("/current")) return { run: null };
    if (path === "/practice") return { days: [] };
    return new Promise(() => {});
  });
});
afterEach(() => { vi.useRealTimers(); call.mockReset(); window.history.replaceState(null, "", "/"); });

const open = (demoSlug: string) => render(
  <QueryClientProvider client={new QueryClient()}>
    <PublicGameEmbed modeId="tenable" demoSlug={demoSlug} locale="en" pagePath="/en/x" playPath="/x" engineEmitsEvents practiceLocalised copy={{ start: "Play it", note: "", exit: "Exit", english: "", title: "Game" }} />
  </QueryClientProvider>,
);
const escape = () => act(async () => { fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" }); });

it.each(GAMES)("%s on its public page: a guest who closes the sign-in and presses Play again is still at the friend's day", async (_name, slug) => {
  useAuthStore.setState({ status: "anonymous", user: null } as never);
  window.history.replaceState(null, "", `/en/x?jugar=1&dia=${TODAY}&c=tr`);
  open(slug);
  for (let again = 0; again < 2; again += 1) {
    expect(await screen.findByText(SIGN_IN, undefined, { timeout: 5_000 })).toBeTruthy();
    await escape();
    await waitFor(() => expect(screen.queryByText(SIGN_IN)).toBeNull());
    expect(window.location.search).toBe(`?dia=${TODAY}&c=tr`);
    fireEvent.click(screen.getByRole("button", { name: "Play it" }));
  }
  expect(await screen.findByText(SIGN_IN)).toBeTruthy();
  // They choose an older day: closing that one leaves the plain page, as ever.
  fireEvent.click(screen.getByRole("button", { name: "Past days" }));
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(BEFORE) }));
  await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: BEFORE }));
  expect((asked("/start")[0]![2] as { country?: string }).country).toBeUndefined();
  await escape();
  await waitFor(() => expect(window.location.search).toBe(""));
});

it.each(GAMES)("%s on its public page: a member who closes it before the start has gone through keeps the link", async (_name, slug) => {
  useAuthStore.setState({ status: "authenticated", user: { id: "u1" } } as never);
  window.history.replaceState(null, "", `/en/x?jugar=1&dia=${TODAY}&c=tr`);
  open(slug);
  await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: TODAY, country: "tr" }), { timeout: 5_000 });
  await escape();
  expect(window.location.search).toBe(`?dia=${TODAY}&c=tr`);
});
