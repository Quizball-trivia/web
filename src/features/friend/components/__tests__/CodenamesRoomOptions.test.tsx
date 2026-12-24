import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

const socket = vi.hoisted(() => ({ connected: true }));
vi.mock("@/lib/realtime/socket-client", () => ({ getSocket: () => socket }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));

const { CodenamesRoomOptions, readCodenamesOptions, writeCodenamesOptions } = await import("../CodenamesRoomOptions");
type Props = Parameters<typeof CodenamesRoomOptions>[0];

const WORDS = { board: "words", lang: "en" };
const wait = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });

describe("CodenamesRoomOptions", () => {
  beforeEach(() => { vi.useFakeTimers(); socket.connected = true; });
  afterEach(() => { vi.useRealTimers(); });

  function mount(first: Partial<Props> = {}) {
    const onChange = vi.fn();
    const saving: boolean[] = [];
    let props: Props = { options: null, canEdit: true, isHost: true, membersKey: "a,b", onChange, onPendingChange: (p) => saving.push(p), ...first };
    const view = render(<CodenamesRoomOptions {...props} />);
    return { onChange, saving, set: (next: Partial<Props>) => { props = { ...props, ...next }; view.rerender(<CodenamesRoomOptions {...props} />); } };
  }

  it("reads and writes the board and the timer", () => {
    expect(writeCodenamesOptions(readCodenamesOptions(null))).toBeNull();
    expect(readCodenamesOptions({ board: "words", lang: "es", timer: 90 })).toEqual({ board: "words", lang: "es", timer: 90 });
    expect(readCodenamesOptions({ timer: 45 }).timer).toBeNull();
  });

  it("the host's room is set to words, and the lobby is saving until the room holds them", async () => {
    const s = mount();
    expect(s.saving).toEqual([true]);
    await wait(0);
    expect(s.onChange.mock.calls).toEqual([[WORDS]]);
    s.set({ options: WORDS });
    expect(s.saving.at(-1)).toBe(false);
    await wait(120_000);
    expect(s.onChange).toHaveBeenCalledTimes(1);
  });

  it("a timer picked before the room answers keeps the words; refused, the room's own timer comes back", async () => {
    const s = mount();
    await wait(0);
    fireEvent.click(screen.getByRole("radio", { name: "60 s" }));
    expect(s.onChange).toHaveBeenLastCalledWith({ ...WORDS, timer: 60 });
    s.set({ options: { ...WORDS, timer: 60 } });
    fireEvent.click(screen.getByRole("radio", { name: "90 s" }));
    expect(s.saving.at(-1)).toBe(true);
    s.set({ refusedVersion: 1 });
    expect(screen.getByRole("radio", { name: "60 s" })).toHaveAttribute("aria-checked", "true");
    expect(s.saving.at(-1)).toBe(false);
  });

  it("a refused room is asked again with longer and longer waits, and at once when somebody comes or goes", async () => {
    const s = mount();
    let refusals = 0;
    const refuse = () => { refusals += 1; s.set({ refusedVersion: refusals }); };
    await wait(0); refuse();
    await wait(4_900); expect(s.onChange).toHaveBeenCalledTimes(1);
    await wait(200); expect(s.onChange).toHaveBeenCalledTimes(2); refuse();
    await wait(9_800); expect(s.onChange).toHaveBeenCalledTimes(2);
    await wait(300); expect(s.onChange).toHaveBeenCalledTimes(3); refuse();
    s.set({ membersKey: "a,c" });
    await wait(0); expect(s.onChange).toHaveBeenCalledTimes(4);
    expect(s.saving.at(-1)).toBe(true);
  });

  it("nothing is sent while the connection is down", async () => {
    socket.connected = false;
    const s = mount();
    await wait(30_000);
    expect(s.onChange).not.toHaveBeenCalled();
    socket.connected = true;
    await wait(1_000);
    expect(s.onChange).toHaveBeenCalledTimes(1);
  });

  it("also asks when everyone is already ready, and never on another member's screen", async () => {
    const ready = mount({ canEdit: false });
    await wait(0);
    expect(ready.onChange).toHaveBeenCalledTimes(1);
    const member = mount({ canEdit: false, isHost: false });
    await wait(60_000);
    expect(member.onChange).not.toHaveBeenCalled();
    expect(member.saving).toEqual([false]);
  });
});
