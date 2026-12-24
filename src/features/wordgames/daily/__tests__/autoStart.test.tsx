import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { WordDailyScreen, type WordDailyGame } from "../WordDailyShell";
import { useAutoStart } from "../useAutoStart";
import { addDays, releaseDay } from "../wordDaily.logic";

vi.mock("@/features/online-kit/PlayRankedLink", () => ({ PlayRankedLink: () => null }));

const game: WordDailyGame = { modeId: "test", route: "/test", roomGame: null, brand: ["Test", "Game"], art: "tenable", calendar: { contentStart: "2030-01-01", contentEnd: null } as never, tag: "tag", lines: ["rule one"] };
const DAY = "2030-01-05";

function Harness({ onStart, ready = true, notice = null, missing = false, day = DAY, listDay = null }: { onStart: () => void; ready?: boolean; notice?: "actionError" | null; missing?: boolean; day?: string; listDay?: string | null }) {
  const [view, setView] = useState<"intro" | "play" | "end" | "archive">("intro");
  const [chosen, setChosen] = useState<string | null>(null);
  const shown = chosen ?? day;
  const auto = useAutoStart(shown, { onFirstScreen: view === "intro" });
  return (
    <>
      <button onClick={() => { auto.arm("2030-01-03"); setChosen("2030-01-03"); setView("intro"); }}>pick</button>
      <button onClick={() => setView("intro")}>leave</button>
      <button onClick={() => setView("end")}>result</button>
      <button onClick={() => { setChosen("2030-01-06"); setView("intro"); }}>midnight</button>
      <WordDailyScreen game={game} locale="en" status="new" onStart={() => { onStart(); setView("play"); }} play={<p>board {shown}</p>} end={null}
        banner={missing ? <p>note</p> : undefined}
        daily={{ versions: { [DAY]: 1 }, authReady: true, day: shown, days: [DAY], today: DAY, view, setView, pending: null, notice, guestLockedOut: false, guestOnPastBoard: false, openDay: () => {}, reload: () => {},
          autoStart: { due: auto.due && view === "intro" && !notice, ready, chosen: auto.chosen, listDay: auto.chosen ? null : listDay, spend: auto.spend } }} />
    </>
  );
}
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 5)); });
const click = (name: string) => act(async () => { screen.getByText(name).click(); });
const visibility = (value: DocumentVisibilityState) => Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value });
afterEach(() => visibility("visible"));

describe("a game opens on its board, not on a start screen", () => {
  it("starts by itself once, and never shows the rules on the way", async () => {
    const start = vi.fn();
    render(<Harness onStart={start} />);
    expect(screen.queryByText("rule one")).toBeNull();
    await settle();
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.getByText(`board ${DAY}`)).toBeTruthy();
  });

  it("waits until the server's copy of the run is known", async () => {
    const start = vi.fn();
    const { rerender } = render(<Harness onStart={start} ready={false} />);
    await settle();
    expect(start).not.toHaveBeenCalled();
    expect(screen.queryByText("rule one")).toBeNull();
    rerender(<Harness onStart={start} ready />);
    await settle();
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("does not start again after the player leaves the board", async () => {
    const start = vi.fn();
    render(<Harness onStart={start} />);
    await settle();
    await click("leave");
    await settle();
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.getByText("rule one")).toBeTruthy();
  });

  it("starts a day picked from the calendar, also while today's board is missing", async () => {
    const start = vi.fn();
    render(<Harness onStart={start} missing />);
    await settle();
    // An older board would open in place of today's: the note is read first.
    expect(start).not.toHaveBeenCalled();
    expect(screen.getByText("note")).toBeTruthy();
    await click("pick");
    await settle();
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.getByText("board 2030-01-03")).toBeTruthy();
  });

  it("shows the problem instead of trying again and again", async () => {
    const start = vi.fn();
    render(<Harness onStart={start} notice="actionError" />);
    await settle();
    expect(start).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("holds the start in a background tab until the player looks at it", async () => {
    const start = vi.fn();
    visibility("hidden");
    render(<Harness onStart={start} />);
    await settle();
    expect(start).not.toHaveBeenCalled();
    visibility("visible");
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("never starts from yesterday's list of boards: a tab first looked at after midnight waits for the new one", async () => {
    const start = vi.fn();
    const { rerender } = render(<Harness onStart={start} listDay={addDays(releaseDay(), -1)} />);
    await settle();
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(start).not.toHaveBeenCalled();
    rerender(<Harness onStart={start} listDay={releaseDay()} />);
    await settle();
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("a day the player picked starts whatever day the list is from", async () => {
    const start = vi.fn();
    render(<Harness onStart={start} listDay={addDays(releaseDay(), -1)} />);
    await click("pick");
    await settle();
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("reading a finished day's result uses up the start: the new day waits for a tap", async () => {
    const start = vi.fn();
    render(<Harness onStart={start} ready={false} />);
    await click("result");
    await click("midnight");
    await settle();
    expect(start).not.toHaveBeenCalled();
    expect(screen.getByText("rule one")).toBeTruthy();
  });
});
