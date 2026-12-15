import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ push: vi.fn(), error: vi.fn(), accepted: vi.fn(), auth: vi.fn(), remember: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));
vi.mock("@/lib/analytics/game-events", () => ({ trackFriendInviteAccepted: mocks.accepted }));
vi.mock("@/lib/auth/postAuthRedirect", () => ({ rememberPostAuthRedirect: mocks.remember }));
vi.mock("@/stores/authPrompt.store", () => ({ useAuthPromptStore: () => mocks.auth }));
vi.mock("@/lib/config", async (load) => ({ ...await load<typeof import("@/lib/config")>(), GUEST_LOBBIES_ENABLED: false }));
vi.mock("../BigTypeIndex", () => ({}));
import { FriendsBand } from "../BandsPlay";

beforeEach(() => vi.clearAllMocks());

function submit(code: string) {
  fireEvent.change(screen.getByRole("textbox"), { target: { value: code } });
  fireEvent.click(screen.getByRole("button", { name: "friendPlay.join" }));
}

describe("Friends on Play", () => {
  it("goes straight to the host route with one press", () => {
    render(<FriendsBand isGuest={false} />);
    fireEvent.click(screen.getByRole("button", { name: "playSeason3.createRoom" }));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/friend/room/new");
  });
  it.each([" abc123 ", "https://quizball.io/friend/room/abc123?source=share"])("joins %s directly on web", (code) => {
    render(<FriendsBand isGuest={false} />);
    submit(code);
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/friend/room/ABC123?source=manual_code&web=1");
  });
  it.each(["new", "???", "/friend/room/new"])("rejects %s without creating a room", (code) => {
    render(<FriendsBand isGuest={false} />);
    submit(code);
    expect(mocks.error).toHaveBeenCalledWith("friend.enterValidCode");
    expect(mocks.push).not.toHaveBeenCalled();
  });
  it("keeps the invite through required sign-in", () => {
    render(<FriendsBand isGuest />);
    submit("abc123");
    expect(mocks.remember).toHaveBeenCalledWith("/friend/room/ABC123");
    expect(mocks.auth).toHaveBeenCalledOnce();
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
