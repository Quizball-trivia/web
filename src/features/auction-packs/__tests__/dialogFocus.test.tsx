import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ManagePlayersSheet } from "@/features/friend/components/host/HostControls";
import { PackOpening } from "../PackOpening";
import { PackSheet } from "../PackSheet";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/components/AvatarDisplay", () => ({ AvatarDisplay: () => null }));
vi.mock("@/lib/preferences/userPreferences", () => ({ useUserPreferences: () => ({ soundEnabled: false }) }));
vi.mock("@/lib/sounds/useGameSounds", async (importOriginal) => ({ ...(await importOriginal<object>()), useGameSounds: () => ({ playSfx: vi.fn() }) }));
vi.mock("motion/react", async (original) => ({ ...await original<typeof import("motion/react")>(), useReducedMotion: () => true }));

const pack = { slug: "test", title: { en: "Test" }, paid: true, productSlug: "test", priceCents: 99, cards: 60, cover: [], maxPlayers: 10 };
const members = ["host", "guest"].map((userId) => ({ userId, username: userId, isHost: userId === "host", isReady: false, avatarUrl: null }));

describe("Auction room dialogs", () => {
  it.each(["pack", "opening", "host"])("%s keeps Tab inside and restores the actual opener", async (kind) => {
    const view = (open: boolean) => <>
      <button>Show</button>
      {kind === "host" && <ManagePlayersSheet open={open} members={members} myUserId="host" initial={null} busy={false} removing={null} onConfirm={vi.fn()} onRemove={vi.fn()} onClose={vi.fn()} />}
      {kind === "pack" && <PackSheet target={open ? { kind: "pack", slug: pack.slug } : null} packs={[pack]} bundle={null} unlocked={new Set()} busy={false} onBuy={vi.fn()} onClose={vi.fn()} />}
      {kind === "opening" && <PackOpening packs={open ? [{ slug: pack.slug, title: "Test" }] : null} cards={[]} onPlay={vi.fn()} onClose={vi.fn()} />}
    </>;
    const { rerender, container } = render(view(false));
    const opener = screen.getByText("Show");
    opener.focus();
    rerender(view(true));
    const dialog = screen.getByRole("dialog");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    expect(container.hasAttribute("inert")).toBe(true);
    const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>("button:not([disabled])"));
    expect(buttons.length).toBeGreaterThan(1);
    // jsdom has no layout. Give visible controls a box for the visibility check.
    for (const button of buttons) vi.spyOn(button, "getClientRects").mockReturnValue([new DOMRect()] as unknown as DOMRectList);
    const last = buttons[buttons.length - 1];
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.keyDown(buttons[0], { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
    rerender(view(false));
    expect(container.hasAttribute("inert")).toBe(false);
    expect(document.activeElement === opener).toBe(true);
  });
});
