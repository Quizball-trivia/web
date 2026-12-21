import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { installIdleReporter, IDLE_AFTER_MS } from "../presenceIdle";

const handlers = new Map<string, () => void>();
const socket = {
  connected: true,
  emit: vi.fn(),
  on: vi.fn((name: string, fn: () => void) => handlers.set(name, fn)),
};
let uninstall: () => void;
beforeEach(() => {
  vi.useFakeTimers();
  socket.emit.mockClear();
  uninstall = installIdleReporter(socket as never);
});
afterEach(() => {
  uninstall();
  vi.useRealTimers();
});

it("reports active on connect, idle after five quiet minutes, and active again on input", () => {
  handlers.get("connect")!();
  expect(socket.emit).toHaveBeenLastCalledWith("presence:idle", { idle: false });
  vi.advanceTimersByTime(IDLE_AFTER_MS + 30_000);
  expect(socket.emit).toHaveBeenLastCalledWith("presence:idle", { idle: true });
  const calls = socket.emit.mock.calls.length;
  window.dispatchEvent(new Event("keydown"));
  expect(socket.emit).toHaveBeenLastCalledWith("presence:idle", { idle: false });
  expect(socket.emit.mock.calls.length).toBe(calls + 1);
  window.dispatchEvent(new Event("pointermove"));
  expect(socket.emit.mock.calls.length).toBe(calls + 1);
});

it("repeats the current state before the server forgets it", () => {
  handlers.get("connect")!();
  for (let i = 0; i < 9; i += 1) {
    vi.advanceTimersByTime(30_000);
    window.dispatchEvent(new Event("pointerdown"));
  }
  expect(socket.emit.mock.calls.filter(([, p]) => (p as { idle: boolean }).idle === false).length).toBe(2);
});
