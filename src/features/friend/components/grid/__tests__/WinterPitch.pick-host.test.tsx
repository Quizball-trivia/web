import { describe, expect, it, vi, beforeAll } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { LobbyMember } from "@/lib/realtime/socket.types";
import { WinterPitch } from "../WinterPitch";

vi.mock("@/features/zone-match/AvatarFullBody", () => ({ AvatarFullBody: () => null, applyFullBodyPose: () => {} }));
vi.mock("../StreetCourt", () => ({ StreetCourt: () => null }));

beforeAll(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
});

const member = (userId: string, username: string, isHost = false) =>
  ({ userId, username, isHost, isReady: false }) as unknown as LobbyMember;
const members = [member("h", "Host Hal", true), member("a", "Ana"), member("b", "Ben")];

describe("WinterPitch make-host taps", () => {
  it("makes every non-host figure a Make host button", () => {
    const onPickHost = vi.fn();
    render(<WinterPitch members={members} paused onPickHost={onPickHost} pickLabel={(name) => `Make ${name} host`} />);
    expect(screen.queryByRole("button", { name: "Make Host Hal host" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Make Ben host" }));
    expect(onPickHost).toHaveBeenCalledWith("b");
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("has no tap targets for players who are not the host", () => {
    render(<WinterPitch members={members} paused />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
