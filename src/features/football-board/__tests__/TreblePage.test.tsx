import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.hoisted(() => vi.fn());
const principal = vi.hoisted(() => ({ kind: "user" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key, locale: "en" }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
const flags = vi.hoisted(() => ({ guests: true }));
vi.mock("@/lib/config", async (original) => ({ ...(await original<object>()), get GUEST_LOBBIES_ENABLED() { return flags.guests; } }));
vi.mock("@/lib/realtime/realtime-principal", () => ({ useRealtimePrincipal: () => principal }));

import { boardCopy } from "../board.copy";
import { TreblePage } from "../TreblePage";

const copy = boardCopy("en");

describe("Football Treble's page", () => {
  beforeEach(() => { push.mockClear(); principal.kind = "user"; flags.guests = true; });

  it("offers online and friends, and no game alone", () => {
    render(<TreblePage />);
    fireEvent.click(screen.getByText(copy.online.play));
    expect(push).toHaveBeenLastCalledWith("/online/football-treble");
    fireEvent.click(screen.getByText(copy.online.friends));
    expect(push).toHaveBeenLastCalledWith("/friend/room/new?room=football_treble");
    expect(screen.queryByText(copy.start)).toBeNull();
    expect(screen.queryByText(copy.online.guestCoins)).toBeNull();
  });

  it("tells a guest how to win coins", () => {
    principal.kind = "guest";
    render(<TreblePage />);
    expect(screen.getByText(copy.online.guestCoins)).toBeInTheDocument();
    fireEvent.click(screen.getByText(copy.online.play));
    expect(push).toHaveBeenLastCalledWith("/online/football-treble");
  });

  it("asks a guest to sign in where guests may not play in rooms", () => {
    principal.kind = "none";
    flags.guests = false;
    render(<TreblePage />);
    for (const button of [copy.online.play, copy.online.friends]) {
      fireEvent.click(screen.getByText(button));
      expect(push).toHaveBeenLastCalledWith("/play?signin=1&signup=1&next=%2Fplay");
    }
  });
});
