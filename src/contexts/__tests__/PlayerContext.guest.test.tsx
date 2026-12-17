import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { useGuestPrincipalStore } from "@/lib/realtime/realtime-principal";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => (key === "settings.guest" ? "Guest" : key) }) }));
vi.mock("@/lib/queries/ranked.queries", () => ({ useRankedProfile: () => ({ data: undefined }) }));

const { PlayerProvider, usePlayer } = await import("../PlayerContext");

function Name() {
  const { player } = usePlayer();
  return <p data-testid="player" data-base={player.avatarCustomization?.base ?? ""}>{player.username}</p>;
}
const shown = () => screen.getByTestId("player");
const signedOut = () => act(() => useAuthStore.setState({ status: "anonymous", user: null }));

beforeEach(() => {
  useGuestPrincipalStore.getState().clear();
  useAuthStore.setState({ status: "loading", user: null });
});
afterEach(() => { useGuestPrincipalStore.getState().clear(); useAuthStore.setState({ status: "anonymous", user: null }); });

it("a guest is shown under the guest nickname and avatar, never the sample profile's", () => {
  render(<PlayerProvider><Name /></PlayerProvider>);
  expect(shown()).toHaveTextContent("");
  signedOut();
  expect(shown()).toHaveTextContent("Guest");
  act(() => useGuestPrincipalStore.getState().setGuest({ userId: "g-1", token: "token", nickname: "SunnyKeeper", avatarCustomization: { base: "avatar-3" } as never }));
  expect(shown()).toHaveTextContent("SunnyKeeper");
  expect(shown()).toHaveAttribute("data-base", "avatar-3");
});

it("after a sign-out the member's name does not stay", () => {
  render(<PlayerProvider><Name /></PlayerProvider>);
  act(() => useAuthStore.setState({ status: "authenticated", user: { id: "m-1", nickname: "Nana" } as never }));
  expect(shown()).toHaveTextContent("Nana");
  signedOut();
  expect(shown()).toHaveTextContent("Guest");
});

it("a screen that names the player itself keeps its name", () => {
  signedOut();
  render(<PlayerProvider namedByHost><Name /></PlayerProvider>);
  expect(shown()).toHaveTextContent("");
});
