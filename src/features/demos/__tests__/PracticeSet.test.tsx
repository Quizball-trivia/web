import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => { vi.useRealTimers(); });

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
const { PracticeSet } = await import("../PracticeSet");

it("waits, says when the questions do not come, and tries again", async () => {
  const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("offline")).mockResolvedValue("nine");
  const onExit = vi.fn();
  const { container } = render(<PracticeSet id="a" load={load} onExit={onExit}>{(set) => <p>{set}</p>}</PracticeSet>);
  expect(container.querySelector("[data-practice-loading]")).toBeInTheDocument();
  expect(await screen.findByRole("alert")).toHaveTextContent("play.toastQuestionsLoadFail");
  fireEvent.click(screen.getByRole("button", { name: "training.demoBack" }));
  expect(onExit).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "common.tryAgain" }));
  expect(await screen.findByText("nine")).toBeInTheDocument();
  expect(load).toHaveBeenCalledTimes(2);
});

it("keeps the round on screen while another language loads, and forgets a set that comes too late", async () => {
  const sets = new Map<string, (set: string) => void>();
  const view = (id: string) => <PracticeSet id={id} load={() => new Promise<string>((done) => { sets.set(id, done); })} onExit={vi.fn()}>{(set) => <p>{set}</p>}</PracticeSet>;
  const { rerender } = render(view("en"));
  await act(async () => sets.get("en")!("English"));
  rerender(view("ka"));
  expect(screen.getByText("English")).toBeInTheDocument();
  rerender(view("tr"));
  await act(async () => sets.get("tr")!("Türkçe"));
  await act(async () => sets.get("ka")!("ქართული"));
  expect(screen.getByText("Türkçe")).toBeInTheDocument();
});

it("says when another language does not come, while the round goes on where it was", async () => {
  const load = vi.fn<() => Promise<string>>().mockResolvedValueOnce("English").mockRejectedValueOnce(new Error("offline")).mockResolvedValue("ქართული");
  function Round({ set }: { set: string }) { const [n, setN] = useState(0); return <button type="button" onClick={() => setN(n + 1)}>{`${set} ${n}`}</button>; }
  const view = (id: string) => <PracticeSet id={id} load={load} onExit={vi.fn()}>{(set) => <Round set={set} />}</PracticeSet>;
  const { rerender } = render(view("en"));
  fireEvent.click(await screen.findByText("English 0"));
  rerender(view("ka"));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.getByText("English 1")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "common.tryAgain" }));
  expect(await screen.findByText("ქართული 1")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("a load that hangs gets a way out, then an end; a set that still comes is played", async () => {
  vi.useFakeTimers();
  let arrive: (set: string) => void = () => undefined;
  render(<PracticeSet id="a" load={() => new Promise<string>((done) => { arrive = done; })} onExit={vi.fn()}>{(set) => <p>{set}</p>}</PracticeSet>);
  expect(screen.queryByRole("button")).toBeNull();
  await act(async () => { vi.advanceTimersByTime(4_000); });
  expect(screen.getByRole("button", { name: "training.demoBack" })).toBeInTheDocument();
  await act(async () => { vi.advanceTimersByTime(26_000); });
  expect(screen.getByRole("alert")).toBeInTheDocument();
  await act(async () => arrive("late"));
  expect(screen.getByText("late")).toBeInTheDocument();
});
