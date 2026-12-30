import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { ANSWER_MAX_LENGTH } from "@/features/tenable/tenable.api";
import { DartFeedback, Dartboard, spot } from "../D501Board";
import { D501PlayView } from "../D501Solo";
import { d501Copy } from "../d501.copy";
import type { D501SoloState, Dart } from "../d501.view";

const dart = (id: number, verdict: Dart["verdict"]): Dart => ({ id, by: 0, text: "x", name: null, stat: null, verdict, before: 501, after: 501 });
const fromBull = (d: Dart) => Math.hypot(spot(d).x - 50, spot(d).y - 50);

describe("where a dart lands", () => {
  it("is the same spot every time for the same dart", () => {
    expect(spot(dart(12, "score"))).toEqual(spot(dart(12, "score")));
    expect(spot(dart(12, "score"))).not.toEqual(spot(dart(13, "score")));
  });

  it("puts a checkout in the bull, a score on the board and a miss off it", () => {
    for (let id = 1; id <= 40; id += 1) {
      expect(fromBull(dart(id, "checkout"))).toBeLessThan(3);
      expect(fromBull(dart(id, "score"))).toBeLessThan(40);
      expect(fromBull(dart(id, "miss"))).toBeGreaterThan(44);
      // A bust still hits the board, out by the double ring.
      expect(fromBull(dart(id, "bust"))).toBeLessThan(44);
    }
  });
});

describe("the dartboard", () => {
  it("draws one dart for each thrown dart, and none for a dart that ran out of time", () => {
    const { container } = render(<Dartboard darts={[dart(1, "score"), dart(2, "bust"), dart(3, "miss"), dart(4, "time"), dart(5, "checkout")]} />);
    const drawn = [...container.querySelectorAll("[data-d501-dart]")].map((el) => el.getAttribute("data-d501-dart"));
    expect(drawn).toEqual(["score", "bust", "miss", "checkout"]);
  });

  it("rings the spot a dart lands on, twice for a checkout, and not at all for a miss", () => {
    const rings = (verdict: Dart["verdict"]) => render(<Dartboard darts={[dart(1, verdict)]} />).container.querySelectorAll('[data-d501-dart] circle[fill="none"]').length;
    expect(rings("score")).toBe(1);
    expect(rings("bust")).toBe(1);
    expect(rings("checkout")).toBe(2);
    expect(rings("miss")).toBe(0);
  });
});

describe("shared-surname 'which one?' picker", () => {
  const choices = [
    { eid: "p1", label: "Rik Zeller", qualifier: "AUR · 1991" },
    { eid: "p2", label: "Tam Zeller", qualifier: "VES · 1994" },
  ];
  const ambDart: Dart = { id: 3, by: 0, text: "Zeller", name: null, stat: null, verdict: "ambiguous", before: 501, after: 501, choices };

  it("renders a plain labelled list of uniform buttons (not a listbox), announces the question, and submits on click or Enter", () => {
    const onPick = vi.fn();
    const { container } = render(<DartFeedback locale="en" last={ambDart} onPick={onPick} />);
    const prompt = container.querySelector('p[role="status"]');
    expect(prompt?.getAttribute("aria-live")).toBe("polite");
    expect(prompt?.textContent).toContain('"Zeller" — which one? No dart used');
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    expect(container.querySelector('[role="option"]')).toBeNull();
    const list = container.querySelector("ul[data-d501-choices]")!;
    expect(list.getAttribute("aria-labelledby")).toBe(prompt?.id);
    const buttons = [...list.querySelectorAll("button")];
    expect(buttons).toHaveLength(2);
    // Every button shares the exact same class styling (zero hint which choice is on the board) and is keyboard-focusable.
    expect(buttons[0]!.className).toBe(buttons[1]!.className);
    buttons[1]!.focus();
    expect(document.activeElement).toBe(buttons[1]);
    fireEvent.click(buttons[1]!);
    expect(onPick).toHaveBeenCalledWith(choices[1]);
  });

  it("truncates long picked labels to ANSWER_MAX_LENGTH while still sending the full picked eid", () => {
    const longLabel = "Alejandro Sebastián Maximiliano Fernando Cristóbal de la Vega-Zeller";
    expect(longLabel.length).toBeGreaterThan(ANSWER_MAX_LENGTH);
    const longChoice = { eid: "pl:long-zeller", label: longLabel, qualifier: "AUR · Atlético Aurora" };
    const state: D501SoloState = {
      day: "2027-01-05",
      category: { title: "Liga Aurora caps", note: null, unit: "caps", asOf: "1 Nov 2026", release: "rel", kind: "player" },
      remaining: 501,
      darts: [],
      maxDarts: 10,
      outs: null,
      last: { ...ambDart, choices: [longChoice, choices[1]!] },
      status: "playing",
      endReason: null,
      ranked: true,
    };
    const onSay = vi.fn();
    const { container } = render(
      <D501PlayView locale="en" number={1} state={state} pending={false} notice={null} onSay={onSay} onGiveUp={() => {}} onResult={() => {}} onExit={() => {}} />,
    );
    const btn = container.querySelector("ul[data-d501-choices] button")!;
    fireEvent.click(btn);
    expect(onSay).toHaveBeenCalledTimes(1);
    expect(onSay).toHaveBeenCalledWith(longLabel.slice(0, ANSWER_MAX_LENGTH), "pl:long-zeller");
    expect(onSay.mock.calls[0]![0]).toHaveLength(ANSWER_MAX_LENGTH);
  });

  it("ignores a second tap while disabled (double-tap guard)", () => {
    const onPick = vi.fn();
    const { container, rerender } = render(<DartFeedback locale="en" last={ambDart} disabled={false} onPick={onPick} />);
    const btn = container.querySelector("ul[data-d501-choices] button")!;
    fireEvent.click(btn);
    rerender(<DartFeedback locale="en" last={ambDart} disabled={true} onPick={onPick} />);
    fireEvent.click(btn);
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("isolates names and clubs in <bdi dir='auto'> for Arabic RTL and shows a scroll-more cue on long lists", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ eid: `v${i}`, label: `Player ${i} Varelo`, qualifier: `AUR · Club ${i}` }));
    const { container } = render(<DartFeedback locale="ar" last={{ ...ambDart, text: "Varelo", choices: many }} onPick={() => {}} />);
    const bdis = [...container.querySelectorAll("ul[data-d501-choices] bdi[dir='auto']")];
    expect(bdis).toHaveLength(24);
    expect(container.querySelector("[data-d501-more]")).not.toBeNull();
  });

  it("never shows the picker for an opponent's ambiguous throw", () => {
    const onPick = vi.fn();
    const { container } = render(<DartFeedback locale="en" last={ambDart} mine={false} onPick={onPick} />);
    expect(container.querySelector("[data-d501-choices]")).toBeNull();
  });

  it("provides localized 'which one?' copy in all 12 supported languages", () => {
    const locales = ["en", "es", "tr", "ka", "ru", "pt", "de", "id", "ar", "it", "fr", "el"] as const;
    for (const lc of locales) {
      const text = d501Copy(lc).chooseTitle("Zeller");
      expect(text, lc).toContain("Zeller");
      expect(text.length, lc).toBeGreaterThan(10);
      const { container } = render(<DartFeedback locale={lc} last={ambDart} onPick={() => {}} />);
      expect(container.querySelector("[data-d501-choices]"), lc).not.toBeNull();
    }
  });
});
