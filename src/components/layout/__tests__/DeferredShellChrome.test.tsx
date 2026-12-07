import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pathname: "/en/football-games/football-name-chain", logout: { load: vi.fn(), peek: vi.fn() },
}));
vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("../app-shell/shellChromeLoader", () => ({ logoutChrome: mocks.logout }));
import { AppShellLogoutDialog } from "../app-shell/DeferredShellChrome";
import { AppShellLogoutDialog as OriginalLogout } from "../app-shell/AppShellLogoutDialog";

beforeEach(() => {
  vi.resetAllMocks(); mocks.pathname = "/en/football-games/football-name-chain";
  mocks.logout.load.mockResolvedValue({ AppShellLogoutDialog: OriginalLogout });
});
afterEach(() => { document.body.style.pointerEvents = ""; document.body.style.overflow = ""; });

describe("deferred shell, same existing widgets", () => {
  it("a failed logout import can retry, but only the real confirmation executes logout", async () => {
    const confirm = vi.fn(); mocks.logout.load.mockRejectedValueOnce(new Error("offline")); const user = userEvent.setup();
    render(<AppShellLogoutDialog open onOpenChange={vi.fn()} onConfirm={confirm} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Service temporarily unavailable"); expect(confirm).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    const action = await screen.findByRole("button", { name: "Log out" }); expect(confirm).not.toHaveBeenCalled(); await user.click(action); expect(confirm).toHaveBeenCalledTimes(1);
  });
});
