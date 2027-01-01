import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Frame } from "@/features/wordgames/ui";
import { shownQuestion, noteQuestion, questionsSeen } from "@/features/zone-match/zoneMatch.seen";
import type { MatchState } from "@/features/zone-match/zoneMatch.machine";
import { ReportFlag, ReportRow, ReportScope, numbered } from "../ReportFlag";
import { reportGameOf, roundsPlayed, type ReportTarget } from "../report.api";
import { reportCopy } from "../report.copy";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/lib/repositories/dailyGameApi", () => ({ createDailyGameCall: (base: string) => (path: string, method: string, body: unknown, locale: string) => post(base + path, method, body, locale) }));

/** A day of its own for every test: what was sent is remembered for as long as the page lives. */
let day = 0;
let DAY: ReportTarget;
const en = reportCopy("en");
const open = () => fireEvent.click(screen.getByRole("button", { name: en.open }));
const choice = (name: string) => screen.getByRole("button", { name });

beforeEach(() => { day += 1; DAY = { game: "pistas", place: "daily", context: `2031-05-${String(day).padStart(2, "0")}` }; post.mockReset().mockResolvedValue(null); });
afterEach(cleanup);

describe("the report flag", () => {
  it("sends a plain choice with one tap and says thank you", async () => {
    render(<ReportFlag target={DAY} locale="en" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    open();
    fireEvent.click(choice(en.kinds.question_wrong));
    expect(await screen.findByText(en.thanks)).toBeInTheDocument();
    expect(post).toHaveBeenCalledExactlyOnceWith("/api/v1/reports", "POST", { ...DAY, kind: "question_wrong", locale: "en" }, "en");
  });

  it("sends one report for a double tap", async () => {
    render(<ReportFlag target={DAY} locale="en" />);
    open();
    const button = choice(en.kinds.picture_or_name_wrong);
    act(() => { button.click(); button.click(); });
    await screen.findByText(en.thanks);
    expect(post).toHaveBeenCalledOnce();
  });

  it("asks which round first, and does not offer a reported one again", async () => {
    render(<ReportFlag target={DAY} locale="en" items={numbered(3)} />);
    open();
    expect(choice(en.kinds.question_wrong)).toBeDisabled();
    fireEvent.click(choice("2"));
    fireEvent.click(choice(en.kinds.question_wrong));
    await screen.findByText(en.thanks);
    expect(post.mock.calls[0][2]).toMatchObject({ round: 1, kind: "question_wrong" });
    fireEvent.click(choice(en.close));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    open();
    expect(choice("2")).toBeDisabled();
    expect(choice("1")).toBeEnabled();
  });

  it("keeps the chosen round while its report is on the way", async () => {
    let answer: (value: null) => void = () => undefined;
    post.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    render(<ReportFlag target={DAY} locale="en" items={numbered(3)} />);
    open();
    fireEvent.click(choice("1"));
    fireEvent.click(choice(en.kinds.question_wrong));
    for (const round of ["1", "2", "3"]) expect(choice(round)).toBeDisabled();
    fireEvent.click(choice("2"));
    expect(choice("1")).toHaveAttribute("aria-pressed", "true");
    await act(async () => { answer(null); });
    expect(await screen.findByText(en.thanks)).toBeInTheDocument();
    expect(post).toHaveBeenCalledOnce();
  });

  it("takes the refused answer in words, filled in when it is known", async () => {
    render(<ReportFlag target={DAY} locale="en" typed typedText="Orlo Venn" />);
    open();
    fireEvent.click(choice(en.kinds.answer_right));
    expect(post).not.toHaveBeenCalled();
    const box = screen.getByLabelText(en.typed);
    expect(box).toHaveValue("Orlo Venn");
    fireEvent.change(box, { target: { value: "  " } });
    expect(choice(en.send)).toBeDisabled();
    fireEvent.change(box, { target: { value: " Orlo Vennic " } });
    fireEvent.click(choice(en.send));
    await screen.findByText(en.thanks);
    expect(post.mock.calls[0][2]).toMatchObject({ kind: "answer_right", typed: "Orlo Vennic" });
  });

  it("offers a refused answer only where answers are typed, and a wrong translation only where there is one", () => {
    const { unmount } = render(<ReportFlag target={DAY} locale="en" />);
    open();
    expect(screen.queryByText(en.kinds.answer_right)).toBeNull();
    expect(screen.queryByText(en.kinds.translation_wrong)).toBeNull();
    unmount();
    render(<ReportFlag target={DAY} locale="ka" />);
    const ka = reportCopy("ka");
    fireEvent.click(screen.getByRole("button", { name: ka.open }));
    expect(screen.getByText(ka.kinds.translation_wrong)).toBeInTheDocument();
  });

  it("says when it was not sent, and can be sent again", async () => {
    post.mockRejectedValueOnce(new Error("offline"));
    render(<ReportFlag target={DAY} locale="en" />);
    open();
    fireEvent.click(choice(en.kinds.question_wrong));
    expect(await screen.findByRole("alert")).toHaveTextContent(en.failed);
    fireEvent.click(choice(en.kinds.question_wrong));
    expect(await screen.findByText(en.thanks)).toBeInTheDocument();
  });

  it("sends the same thing once, also when the sheet was closed and opened while it was on its way", async () => {
    let answer = () => {};
    post.mockImplementationOnce(() => new Promise((resolve) => { answer = () => resolve(null); }));
    const { unmount } = render(<ReportFlag target={DAY} locale="en" />);
    open();
    fireEvent.click(choice(en.kinds.question_wrong));
    fireEvent.click(choice(en.close));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    open();
    expect(choice(en.kinds.question_wrong)).toBeDisabled();
    expect(choice(en.kinds.picture_or_name_wrong)).toBeEnabled();
    await act(async () => { answer(); });
    unmount();
    // The same flag drawn again, as a result screen does when it is opened a second time.
    render(<ReportFlag target={{ ...DAY }} locale="en" />);
    open();
    expect(choice(en.kinds.question_wrong)).toBeDisabled();
    expect(post).toHaveBeenCalledOnce();
  });

  it("thanks for the same refused answer without a second request, and sends another one", async () => {
    render(<ReportFlag target={DAY} locale="en" typed />);
    const say = async (typed: string) => {
      open();
      fireEvent.click(choice(en.kinds.answer_right));
      fireEvent.change(screen.getByLabelText(en.typed), { target: { value: typed } });
      fireEvent.click(choice(en.send));
      await screen.findByText(en.thanks);
      fireEvent.click(choice(en.close));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    };
    await say("Orlo Venn");
    await say(" orlo venn ");
    expect(post).toHaveBeenCalledOnce();
    await say("Teo Grana");
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("keeps the chosen round when the screen reads its data again", () => {
    const { rerender } = render(<ReportFlag target={DAY} locale="en" items={numbered(3)} />);
    open();
    fireEvent.click(choice("2"));
    rerender(<ReportFlag target={{ ...DAY }} locale="en" items={numbered(3)} />);
    expect(choice("2")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(choice(en.kinds.question_wrong));
    expect(post.mock.calls[0][2]).toMatchObject({ round: 1 });
  });

  it("closes on Escape without the screen under it hearing the key, and gives the focus back", async () => {
    const under = vi.fn();
    document.addEventListener("keydown", under);
    render(<ReportFlag target={DAY} locale="en" />);
    open();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    document.removeEventListener("keydown", under);
    expect(under).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: en.open })).toHaveFocus();
  });

  it("keeps its taps from the row it sits in", async () => {
    const row = vi.fn();
    render(<div onClick={row}><ReportFlag target={DAY} locale="en" bare /></div>);
    open();
    fireEvent.click(choice(en.kinds.question_wrong));
    await screen.findByText(en.thanks);
    expect(row).not.toHaveBeenCalled();
  });
});

describe("the flag of a finished match", () => {
  const target: ReportTarget = { game: "shared-player", place: "room", context: "m1" };
  it("is at the foot of the game's own frame and on its rounds, and nowhere during play", () => {
    const { rerender } = render(<Frame lang="en"><ReportRow round={0} /></Frame>);
    expect(document.querySelectorAll("[data-report-flag]")).toHaveLength(0);
    rerender(<ReportScope target={target} locale="en" rounds={2}><Frame lang="en"><ReportRow round={0} /></Frame></ReportScope>);
    expect(document.querySelectorAll("[data-report-flag]")).toHaveLength(2);
    rerender(<ReportScope target={null} locale="en" rounds={2}><Frame lang="en"><ReportRow round={0} /></Frame></ReportScope>);
    expect(document.querySelectorAll("[data-report-flag]")).toHaveLength(0);
  });
});

describe("what a report is about", () => {
  it("knows the server's name of a room game", () => {
    expect(reportGameOf("shared_player")).toBe("shared-player");
    expect(reportGameOf("football_treble")).toBe("football-treble");
    expect(reportGameOf("partner_quiz")).toBeNull();
  });
  it("counts the rounds that were on screen", () => {
    expect(roundsPlayed({ review: [1, 2, 3], results: [1] })).toBe(3);
    expect(roundsPlayed({ results: [1, 2] })).toBe(2);
    expect(roundsPlayed({ board: 1, totalBoards: 5 })).toBe(2);
    expect(roundsPlayed({ list: 2, lists: 3 })).toBe(3);
    expect(roundsPlayed(null)).toBe(0);
  });
  it("lists a Kick Off question only once its answer has been shown", () => {
    const mcq = { question: { id: "q1", prompt: "Who wore the Marrow Bay shirt?" } };
    const asked = { battleStep: "mcq", mcq, numeric: null } as unknown as MatchState;
    const shown = { ...asked, battleStep: "outcome" } as MatchState;
    expect(shownQuestion(asked, "en")).toBeNull();
    noteQuestion("a", asked, "en");
    noteQuestion("a", shown, "en");
    noteQuestion("a", shown, "en");
    noteQuestion("a", { battleStep: "duel", mcq: null, numeric: { result: null, question: { id: "n1", prompt: { en: "How many?" } } } } as unknown as MatchState, "en");
    expect(questionsSeen("a")).toEqual([{ id: "q1", prompt: "Who wore the Marrow Bay shirt?" }]);
    expect(questionsSeen("b")).toEqual([]);
    // The tiebreak's answer is out: it is added, though the first question is still in the state.
    noteQuestion("a", { ...shown, battleStep: "numericReveal", numeric: { result: { winner: null }, question: { id: "n1", prompt: { en: "How many?" } } } } as unknown as MatchState, "en");
    expect(questionsSeen("a").map((q) => q.id)).toEqual(["q1", "n1"]);
  });
});

it("has every word in all twelve languages", () => {
  const locales = ["en", "ka", "es", "tr", "ru", "pt", "de", "fr", "el", "it", "id", "ar"];
  const flat = (locale: string) => { const { kinds, ...rest } = reportCopy(locale); return [...Object.values(rest), ...Object.values(kinds)]; };
  for (const locale of locales) expect(flat(locale).every((text) => text.trim().length > 1)).toBe(true);
  expect(new Set(locales.map((locale) => reportCopy(locale).open)).size).toBe(12);
});
