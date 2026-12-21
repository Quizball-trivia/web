import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { createZoneClock, useZoneTime, ZoneClockContext, ZoneNow } from "../zoneMatch.clock";

let time = 0;

beforeEach(() => {
  vi.useFakeTimers();
  time = 0;
});

afterEach(() => {
  vi.useRealTimers();
});

/** Advances the wall clock and the 100 ms ticks together, one render pass per tick. */
const advance = (ms: number) => {
  for (let i = 0; i < ms / 100; i += 1) {
    act(() => {
      time += 100;
      vi.advanceTimersByTime(100);
    });
  }
};

function Seconds({ deadline, onRender }: { deadline: number; onRender: () => void }) {
  onRender();
  const left = useZoneTime((now) => Math.max(0, Math.ceil((deadline - now) / 1000)));
  return <span data-testid="left">{left}</span>;
}

describe("zone match clock", () => {
  it("re-renders a subscriber only when what it reads changes, and its parent not at all", () => {
    const clock = createZoneClock(() => time);
    const parent = vi.fn();
    const child = vi.fn();
    const tenths = vi.fn();
    function Board() {
      parent();
      return (
        <ZoneClockContext.Provider value={clock}>
          <Seconds deadline={3000} onRender={child} />
          <ZoneNow>{(now) => { tenths(now); return null; }}</ZoneNow>
        </ZoneClockContext.Provider>
      );
    }
    const { getByTestId } = render(<Board />);
    expect(getByTestId("left").textContent).toBe("3");
    parent.mockClear();
    child.mockClear();
    tenths.mockClear();
    advance(1000);
    expect(parent).not.toHaveBeenCalled();
    // 3 → 2 at 1.0 s: one render for the whole second.
    expect(child).toHaveBeenCalledTimes(1);
    expect(getByTestId("left").textContent).toBe("2");
    // The tenths part follows every tick.
    expect(tenths).toHaveBeenCalledTimes(10);
    advance(5000);
    expect(getByTestId("left").textContent).toBe("0");
  });

  it("only ticks while something is subscribed", () => {
    const read = vi.fn(() => time);
    const clock = createZoneClock(read);
    read.mockClear();
    vi.advanceTimersByTime(1000);
    expect(read).not.toHaveBeenCalled();
    const stop = clock.subscribe(() => undefined);
    vi.advanceTimersByTime(1000);
    expect(read.mock.calls.length).toBeGreaterThanOrEqual(10);
    stop();
    read.mockClear();
    vi.advanceTimersByTime(1000);
    expect(read).not.toHaveBeenCalled();
  });

  it("uses a clock passed as a prop instead of the room's", () => {
    const clock = createZoneClock(() => time);
    const subscribe = vi.spyOn(clock, "subscribe");
    function Fixed({ now }: { now: number }) {
      return <span data-testid="fixed">{useZoneTime((t) => Math.ceil((5000 - t) / 1000), now)}</span>;
    }
    const { getByTestId, rerender } = render(
      <ZoneClockContext.Provider value={clock}>
        <Fixed now={1000} />
      </ZoneClockContext.Provider>,
    );
    expect(getByTestId("fixed").textContent).toBe("4");
    expect(subscribe).not.toHaveBeenCalled();
    rerender(
      <ZoneClockContext.Provider value={clock}>
        <Fixed now={3500} />
      </ZoneClockContext.Provider>,
    );
    expect(getByTestId("fixed").textContent).toBe("2");
  });
});
