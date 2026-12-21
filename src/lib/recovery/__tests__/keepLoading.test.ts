import { afterEach, describe, expect, it, vi } from "vitest";
import { keepLoading } from "../keepLoading";

afterEach(() => vi.useRealTimers());

const lost = () => Object.assign(new Error("Loading chunk 1 failed."), { name: "ChunkLoadError" });

describe("keepLoading", () => {
  it("tries a failed download again until it is there", async () => {
    vi.useFakeTimers();
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(lost()).mockRejectedValueOnce(lost()).mockResolvedValue("part");
    const part = keepLoading(load);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(load).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(2_000);
    await expect(part).resolves.toBe("part");
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("does not hide the part's own error", async () => {
    const load = vi.fn<() => Promise<string>>().mockRejectedValue(new TypeError("x is not a function"));
    await expect(keepLoading(load)).rejects.toThrow("x is not a function");
    expect(load).toHaveBeenCalledTimes(1);
  });
});
