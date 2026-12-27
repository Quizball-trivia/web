import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { raceCopy } from "../race.copy";
import type { L10n } from "../race.rules";
import type { RaceView } from "../race.views";
import { RaceTrack } from "../RaceRoom";
import { LanesTrack } from "../RaceSolo";

const L = (en: string): L10n => ({ en, es: en });
const nations = ["Moonland", "Marsland", "Tideland", "Fernland"].map((id, tier) => ({ id, code: id.slice(0, 3).toUpperCase(), flag: "xx", name: L(id), tier }));
const view = {
  tournament: L("Test Cup"), phase: "pick", round: 0, target: 5, finish: "instant", suddenDeath: false, mySeat: 0, myPick: null, scopes: ["all"], stats: [], history: [], reveal: null, standings: null, winners: null, endedBy: null,
  seats: nations.map((nation, seat) => ({ seat, name: nation.id, nation, position: seat ? 2 : 1, picked: false })),
} as unknown as RaceView;

afterEach(cleanup);

/** The runner's flag: where it stands, from which side. */
const runner = () => document.querySelector<HTMLElement>("li span.absolute.top-1\\/2")!.style;

describe("Horserace in Arabic", () => {
  it("runs the day's lanes from the names, on the right, to the left", () => {
    render(<LanesTrack view={view} locale="en" rivalTarget={3} />);
    const en = runner().left;
    expect(en).not.toBe("");
    cleanup();
    render(<LanesTrack view={view} locale="ar" rivalTarget={3} />);
    expect(runner().right).toBe(en);
    expect(runner().left).toBe("");
  });

  it("runs a room's track the same way", () => {
    render(<RaceTrack view={view} copy={raceCopy("en")} locale="en" />);
    const en = runner().left;
    expect(en).not.toBe("");
    cleanup();
    render(<RaceTrack view={view} copy={raceCopy("ar")} locale="ar" />);
    expect(runner().right).toBe(en);
    expect(runner().left).toBe("");
  });
});

describe("the steps left in a lane", () => {
  it("fit beside the nation on a phone, in every language", () => {
    for (const locale of ["en", "es", "ka", "tr", "ru", "pt", "de", "fr", "it", "el", "id", "ar"]) {
      for (const n of [0, 1, 5]) expect(raceCopy(locale).toGo(n).length, locale).toBeLessThanOrEqual(12);
    }
  });
});
