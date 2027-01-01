import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveGame } from "../live/LiveGame";
import { toPage } from "../live/liveProtocol";

const device = vi.hoisted(() => ({ tier: "low" }));
vi.mock("@/features/studio/isolate", () => ({}));
vi.mock("@/features/studio/answerCalls", () => ({ ownStorage: () => undefined }));
vi.mock("@/lib/graphics/support3d", async (original) => ({ ...(await original<object>()), supports3D: () => true, useSupports3D: () => true }));
vi.mock("@/features/stage/stageTier", async (original) => ({ ...(await original<object>()), initialTier: () => device.tier }));
vi.mock("../live/games", () => ({ GAMES: {} }));
vi.mock("next/dynamic", () => ({ default: () => () => <i data-game /> }));
vi.mock("../live/liveProtocol", async (original) => ({ ...(await original<object>()), toPage: vi.fn() }));

describe("a live game's own page", () => {
  const { focus } = HTMLElement.prototype;
  const { scrollIntoView } = Element.prototype;
  afterEach(() => { cleanup(); HTMLElement.prototype.focus = focus; Element.prototype.scrollIntoView = scrollIntoView; vi.mocked(toPage).mockClear(); });
  it("tells the page to keep the still on a weak device, and opens no game there", () => {
    device.tier = "low";
    const { container } = render(<LiveGame id="tic-tac-toe" />);
    expect(toPage).toHaveBeenCalledWith("flat");
    expect(container.querySelector("[data-game]")).toBeNull();
  });
  it("plays on any other", () => {
    device.tier = "medium";
    const { container } = render(<LiveGame id="tic-tac-toe" />);
    expect(toPage).not.toHaveBeenCalledWith("flat");
    expect(container.querySelector("[data-game]")).not.toBeNull();
  });
});
