import { act, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const ensureGuest = vi.hoisted(() => vi.fn(async () => null));
vi.mock("@/lib/realtime/realtime-principal", () => ({ ensureGuestPrincipal: ensureGuest }));

import { aproximadoCopy } from "@/features/aproximado/aproximado.copy";
import { RoomConnecting, type RoomConnectingProps } from "../RoomConnecting";

const copy = aproximadoCopy("en");
const props = (over: Partial<RoomConnectingProps> = {}): RoomConnectingProps => ({
  error: null, fatal: null, connected: false, resync: vi.fn(), principal: { kind: "none", userId: null }, guestStatus: "refused", locale: "en", onExit: vi.fn(), ...over,
});
const online = () => act(() => { window.dispatchEvent(new Event("online")); });

beforeEach(() => ensureGuest.mockClear());

it("says the connection failed, not that a move could not be sent", () => {
  render(<RoomConnecting {...props()} />);
  expect(screen.getByText(copy.connectFailed)).toBeTruthy();
  expect(screen.queryByText(copy.errors.default)).toBeNull();
});

it("signs a guest in again by itself once the internet is back", () => {
  render(<RoomConnecting {...props()} />);
  expect(ensureGuest).not.toHaveBeenCalled();
  online();
  expect(ensureGuest).toHaveBeenCalledWith("en");
});

it("asks a connected room again when the internet is back, and nothing for a match that is gone", () => {
  const live = props({ connected: true, guestStatus: "ready", principal: { kind: "member", userId: "u1" } });
  const { unmount } = render(<RoomConnecting {...live} />);
  online();
  expect(live.resync).toHaveBeenCalledTimes(1);
  unmount();
  const gone = props({ connected: true, fatal: "room_not_found" });
  render(<RoomConnecting {...gone} />);
  online();
  expect(gone.resync).not.toHaveBeenCalled();
  expect(screen.getByText(copy.errors.room_not_found)).toBeTruthy();
});
