import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({ ROOM_GAMES_ENABLED: ["aproximado"] as string[], GUEST_LOBBIES_ENABLED: true }));
const auth = vi.hoisted(() => ({ status: "anonymous" }));
vi.mock("@/lib/config", () => config);
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (pick: (s: { status: string }) => unknown) => pick(auth) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "es", t: (k: string) => k }) }));
vi.mock("@/features/demos/DemoModeArt", () => ({ DemoModeArt: () => <span /> }));
vi.mock("@/utils/storage", () => ({ storage: { set: vi.fn() }, STORAGE_KEYS: { LOCALE: "quizball_locale" } }));

import { PlayRoomWithFriendsButton } from "../PlayRoomWithFriendsButton";
import { StatSniperModeModal } from "../StatSniperModeModal";

describe("Stat Sniper: play with friends entry points", () => {
  it("PR review (W2): inside a daily's results it goes through the completion (which retries a failed save), not straight to the room", () => {
    const onNavigate = vi.fn();
    render(<PlayRoomWithFriendsButton locale="es" onNavigate={onNavigate} />);
    const link = screen.getByRole("link", { name: /jugar con amigos/i });
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(onNavigate).toHaveBeenCalledWith("/friend/room/new?room=aproximado");
    expect(click.defaultPrevented).toBe(true);
  });

  it("carousel dialog after today's daily: no solo button, when it unlocks, friends still open", async () => {
    const onPlayWithFriends = vi.fn();
    const { unmount } = render(<StatSniperModeModal isOpen onOpenChange={vi.fn()} completed unlockLabel="12h 50m" onPlaySolo={vi.fn()} onPlayWithFriends={onPlayWithFriends} />);
    expect(screen.queryByRole("button", { name: /jugar el reto de hoy/i })).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("12h 50m");
    fireEvent.click(screen.getByRole("button", { name: /jugar con amigos/i }));
    expect(onPlayWithFriends).toHaveBeenCalledOnce();
    // Radix restores focus on the next tick. Let it dispatch inside this jsdom instance.
    unmount();
    await new Promise(resolve => setTimeout(resolve, 0));
  });
});
