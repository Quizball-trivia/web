import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Dialog } from "@/components/ui/dialog";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { STORAGE_KEYS } from "@/utils/storage";
import { InAppBrowserInstructions } from "../InAppBrowserInstructions";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key }) }));
const writeText = vi.fn(async () => undefined);
beforeEach(() => { writeText.mockClear(); localStorage.removeItem(STORAGE_KEYS.POST_AUTH_REDIRECT); Object.assign(navigator, { clipboard: { writeText } }); });
afterEach(() => { localStorage.removeItem(STORAGE_KEYS.POST_AUTH_REDIRECT); window.history.replaceState(null, "", "/"); });

const copied = async () => {
  const { unmount } = render(<Dialog open><InAppBrowserInstructions platform="ios" app="instagram" /></Dialog>);
  fireEvent.click(screen.getByRole("button", { name: "inAppBrowser.copyInviteLink" }));
  await waitFor(() => expect(writeText).toHaveBeenCalled());
  unmount();
  return (writeText.mock.lastCall as unknown as [string])[0].replace(window.location.origin, "");
};

it("the link to open in a real browser names the friend's day and country", async () => {
  window.history.replaceState(null, "", "/daily-grid?dia=2027-01-08&c=tr");
  expect(await copied()).toBe("/daily-grid?dia=2027-01-08&c=tr");
});

it("and the room or the day sign-in would return to, when the visitor was sent to the hub", async () => {
  window.history.replaceState(null, "", "/play");
  rememberPostAuthRedirect("/friend/room/ABC123");
  expect(await copied()).toBe("/friend/room/ABC123");
  rememberPostAuthRedirect("/horserace?dia=2027-01-08&c=tr");
  expect(await copied()).toBe("/horserace?dia=2027-01-08&c=tr");
});

it("the room on screen, not one remembered from an earlier visit", async () => {
  rememberPostAuthRedirect("/friend/room/OLD123");
  window.history.replaceState(null, "", "/friend/room/NEW456");
  expect(await copied()).toBe("/friend/room/NEW456");
  window.history.replaceState(null, "", "/horserace?dia=2027-01-08&c=tr");
  expect(await copied()).toBe("/horserace?dia=2027-01-08&c=tr");
});
