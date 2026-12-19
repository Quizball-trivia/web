import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SuggestBox } from "../SuggestBox";
import { toSoloState } from "../tenable.adapt";
import type { TenableServerRun } from "../tenable.api";

// Invented names only: the repository is public.
const NAMES = [{ eid: "p1", label: "Milo Vantar", qualifier: "ARG · 1990" }, { eid: "p2", label: "Milo Varden", qualifier: null }];
const box = (lookup = vi.fn(async (_k: string, _r: string, q: string) => NAMES.filter((n) => n.label.toLowerCase().startsWith(q.toLowerCase()))), onSubmit = vi.fn()) => {
  render(<SuggestBox kind="player" release="rel" placeholder="Who is on the list?" say="Send" lookup={lookup} onSubmit={onSubmit} />);
  return { input: screen.getByRole("combobox"), lookup, onSubmit };
};
const type = async (input: HTMLElement, text: string) => { fireEvent.change(input, { target: { value: text } }); await waitFor(() => undefined); };

describe("SuggestBox", () => {
  it("in a room on a phone the suggestions float above the field, so the field and Send keep their place above the standings bar", async () => {
    render(<SuggestBox kind="player" release="rel" placeholder="Who is on the list?" say="Send" overlayList lookup={async () => NAMES} onSubmit={vi.fn()} />);
    await type(screen.getByRole("combobox"), "Milo");
    expect((await screen.findByRole("listbox")).className).toMatch(/max-lg:absolute\b.*max-lg:bottom-full\b/);
  });

  it("compact (1v1 on a phone): Send sits beside the field as an icon and keeps its name for a screen reader", () => {
    render(<SuggestBox kind="player" release="rel" placeholder="Who is on the list?" say="Send" compact lookup={async () => []} onSubmit={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Send" });
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button.parentElement?.className).toMatch(/max-\[899px\]:flex\b/);
    expect(button.closest("form")?.className).toMatch(/\bsticky\b/);
  });

  it("a picked suggestion is sent with its id; pointer-down alone picks nothing", async () => {
    const { input, onSubmit } = box();
    await type(input, "Milo");
    const option = await screen.findByRole("option", { name: /Milo Vantar/ });
    fireEvent.pointerDown(option);
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(option);
    expect(onSubmit).toHaveBeenCalledWith("Milo Vantar", "p1");
  });

  it("editing the text drops the highlighted pick at once: Enter sends what is typed", async () => {
    const slow = vi.fn((_k: string, _r: string, q: string) => (q === "Milo" ? Promise.resolve(NAMES) : new Promise<never>(() => undefined)));
    const { input, onSubmit } = box(slow);
    await type(input, "Milo");
    await screen.findAllByRole("option");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute("aria-activedescendant");
    await type(input, "Dago Ravin");
    expect(screen.queryByRole("option")).toBeNull();
    fireEvent.submit(input.closest("form")!);
    expect(onSubmit).toHaveBeenCalledWith("Dago Ravin", null);
  });

  it("Enter sends the one suggestion that starts like the typed text (shown highlighted); with several it sends the text", async () => {
    const { input, onSubmit } = box();
    await type(input, "milo vant");
    await screen.findByRole("option", { name: /Milo Vantar/ });
    expect(screen.getByRole("option", { name: /Milo Vantar/ })).toHaveAttribute("aria-selected", "true");
    // The button keeps the focus (pointer-down is cancelled), so it sends the highlighted name like Enter does.
    const button = screen.getByRole("button", { name: "Send" });
    expect(fireEvent.pointerDown(button)).toBe(false);
    fireEvent.submit(input.closest("form")!);
    expect(onSubmit).toHaveBeenLastCalledWith("Milo Vantar", "p1");

    await type(input, "Milo");
    await screen.findAllByRole("option");
    expect(input).not.toHaveAttribute("aria-activedescendant");
    fireEvent.submit(input.closest("form")!);
    expect(onSubmit).toHaveBeenLastCalledWith("Milo", null);
  });

  it("an answer that was not applied goes back in the box, unless something new was typed meanwhile", async () => {
    let settle: (applied: boolean) => void = () => undefined;
    const onSubmit = vi.fn(() => new Promise<boolean>((resolve) => { settle = resolve; }));
    const { input } = box(undefined, onSubmit);
    await type(input, "Dago Ravin");
    fireEvent.submit(input.closest("form")!);
    expect(input).toHaveValue("");
    await act(async () => { settle(false); });
    expect(input).toHaveValue("Dago Ravin");
    fireEvent.submit(input.closest("form")!);
    await type(input, "Milo");
    await act(async () => { settle(false); });
    expect(input).toHaveValue("Milo");
  });

  it("symbols alone are never sent (the server only reads a letter or a digit)", async () => {
    const { input, onSubmit } = box();
    await type(input, "⚽<>&\"'‮");
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    fireEvent.submit(input.closest("form")!);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("long labels are sent cut to the answer cap (the id decides)", async () => {
    const long = [{ eid: "p9", label: `Milo ${"x".repeat(80)}`, qualifier: null }];
    const { input, onSubmit } = box(vi.fn(async () => long));
    await type(input, "Milo xx");
    fireEvent.click(await screen.findByRole("option"));
    expect(onSubmit.mock.calls[0][0]).toHaveLength(60);
    expect(onSubmit.mock.calls[0][1]).toBe("p9");
  });
});

describe("toSoloState", () => {
  it("keeps the server's score when a corrected day sends no slots", () => {
    const run = {
      day: "2026-10-14", open: false, deadline: null, serverNow: "", done: true, score: 6, ranked: false,
      list: { title: { es: "L", en: "L", ka: "L", tr: "L" }, note: null, asOf: null, kind: "player", release: "r" },
      slots: [], lives: 1, maxLives: 3, misses: [], last: null, end: "lives", disclosed: true,
    } as unknown as TenableServerRun;
    expect(toSoloState(run, "en").score).toBe(6);
  });
});

describe("SuggestBox with an answer floor (Darts)", () => {
  const floor = { min: 3, known: 5 };
  // Its own release: the suggestion cache is the page's, so these never reuse another test's answers.
  let n = 0;
  const floored = (lookup = vi.fn(async (_k: string, _r: string, q: string) => NAMES.filter((n) => n.label.toLowerCase().split(" ").some((w) => w.startsWith(q.toLowerCase()))))) => {
    const onSubmit = vi.fn();
    n += 1;
    render(<SuggestBox kind="player" release={`rel-floor-${n}`} placeholder="Who is on the list?" say="Send" lookup={lookup} floor={floor} floorHint="Type more" onSubmit={onSubmit} />);
    return { input: screen.getByRole("combobox"), button: screen.getByRole("button", { name: "Send" }), onSubmit, lookup };
  };
  const submit = (input: HTMLElement) => fireEvent.submit(input.closest("form")!);

  it("never sends under three letters or digits, nor digits alone", async () => {
    const { input, button, onSubmit } = floored();
    for (const text of ["h", "Mi", "180", "12 4"]) {
      await type(input, text);
      expect(button).toBeDisabled();
      submit(input);
    }
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("a short text nobody is suggested for is held back once the suggestions are in; one with names goes as typed", async () => {
    const { input, button, onSubmit } = floored();
    expect(screen.getByRole("status")).toHaveTextContent("");
    await type(input, "Xov");
    await waitFor(() => expect(button).toBeDisabled());
    expect(screen.getByRole("status")).toHaveTextContent("Type more");
    expect(input).toHaveAccessibleDescription("Type more");
    expect(input).toHaveAttribute("aria-invalid", "true");
    submit(input);
    expect(onSubmit).not.toHaveBeenCalled();
    await type(input, "Mil");
    expect(await screen.findAllByRole("option")).toHaveLength(2);
    expect(button).toBeEnabled();
    submit(input);
    expect(onSubmit).toHaveBeenCalledWith("Mil", null);
  });

  it("five letters or more go as typed, suggested or not", async () => {
    const { input, lookup, onSubmit } = floored();
    await type(input, "Xovar");
    await waitFor(() => expect(lookup).toHaveBeenCalled());
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    submit(input);
    expect(onSubmit).toHaveBeenCalledWith("Xovar", null);
  });

  it("a short text whose suggestions failed still goes", async () => {
    const { input, onSubmit, lookup } = floored(vi.fn(async () => { throw new Error("offline"); }));
    await type(input, "Qem");
    await waitFor(() => expect(lookup).toHaveBeenCalled());
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    submit(input);
    expect(onSubmit).toHaveBeenCalledWith("Qem", null);
  });

  it("a picked suggestion always goes, even a label the floor would hold back as typed text", async () => {
    const { input, onSubmit } = floored(vi.fn(async () => [{ eid: "li", label: "Li", qualifier: null }, ...NAMES]));
    await type(input, "Mil");
    fireEvent.click(await screen.findByRole("option", { name: /^Li$/ }));
    expect(onSubmit).toHaveBeenCalledWith("Li", "li");
  });
});
