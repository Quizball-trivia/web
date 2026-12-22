import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const load = vi.hoisted(() => ({ tries: 0 }));
vi.mock("@/lib/recovery/keepLoading", async (original) => {
  const { keepLoading } = await original<typeof import("@/lib/recovery/keepLoading")>();
  return { keepLoading: (run: () => Promise<unknown>) => keepLoading(async () => {
    load.tries += 1;
    if (load.tries === 1) throw Object.assign(new Error("Loading chunk 7 failed."), { name: "ChunkLoadError" });
    return run();
  }) };
});
vi.mock("../art/RoadBall3D", () => ({ RoadBall3D: () => <i data-ball-3d /> }));

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("a failed 3D ball download keeps the picture and tries again", async () => {
  const { RoadRewardArt } = await import("../RoadRewardArt");
  const { container } = render(<RoadRewardArt reward={{ kind: "item", item: { id: "road-ball" } } as never} hero />);
  await act(async () => {});
  expect(container.querySelector("img")).not.toBeNull();
  await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
  expect(container.querySelector("[data-ball-3d]")).not.toBeNull();
});
