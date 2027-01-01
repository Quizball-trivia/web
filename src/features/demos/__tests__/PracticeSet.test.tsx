import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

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
