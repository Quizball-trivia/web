import { expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { isFestiveSeason } from "../tickets/PremiumTicket";
import { PremiumBanner, PremiumPreview } from "../PremiumPreview";

it("switches billing periods and previews a plan without charging", () => {
  render(<PremiumPreview />);
  expect(screen.getByText("Get Premium for $39.99")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Monthly/ }));
  expect(screen.getByRole("status")).toHaveTextContent("Renews every month");
  fireEvent.click(screen.getByText("Get Premium for $4.99"));
  expect(screen.getByRole("status")).toHaveTextContent("Monthly plan preview active");
  fireEvent.click(screen.getByText("End Premium preview"));
  expect(screen.getByText("Get Premium for $4.99")).toBeVisible();
});

it("opens the plan dialog and replaces it with a compact status during the preview", () => {
  render(<PremiumBanner />);
  fireEvent.click(screen.getByRole("button", { name: /View plans/ }));
  const dialog = within(screen.getByRole("dialog", { name: "Quizball Premium" }));
  expect(dialog.queryByText(/Season Pass/i)).toBeNull();
  expect(dialog.getByText("Play without breaks")).toBeVisible();
  expect(dialog.queryByText(/ticket/i)).toBeNull();
  expect(dialog.getByText("No ads, and priority in the ranked queue.")).toBeVisible();
  expect(dialog.getByRole("button", { name: /Yearly/ })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByText("Get Premium for $39.99"));
  expect(screen.getByText(/Premium preview active/)).toBeVisible();
  expect(screen.queryByText("View plans")).toBeNull();
  fireEvent.click(screen.getByText("End preview"));
  expect(screen.getByText("View plans")).toBeVisible();
});

it("shares the monthly preview between the ticket sheet and the store", () => {
  const view = render(<PremiumPreview embedded />);
  fireEvent.click(screen.getByRole("button", { name: /Monthly/ }));
  fireEvent.click(screen.getByText("Get Premium for $4.99"));
  view.rerender(<PremiumBanner />);
  expect(screen.getByText(/Premium preview active/)).toBeVisible();
  view.rerender(<PremiumPreview embedded />);
  expect(screen.getByRole("status")).toHaveTextContent("Monthly plan preview active");
  fireEvent.click(screen.getByText("End Premium preview"));
});

it("keeps the festive artwork seasonal across New Year", () => {
  expect(isFestiveSeason(new Date(2026, 10, 30))).toBe(false);
  expect(isFestiveSeason(new Date(2026, 11, 1))).toBe(true);
  expect(isFestiveSeason(new Date(2027, 0, 7))).toBe(true);
  expect(isFestiveSeason(new Date(2027, 0, 8))).toBe(false);
});

it("keeps the savings on Yearly and updates the price in place in both directions", () => {
  render(<PremiumPreview />);
  const yearly = screen.getByRole("button", { name: /Yearly/ });
  const monthly = screen.getByRole("button", { name: /Monthly/ });
  const action = screen.getByRole("button", { name: /Get Premium/ });
  expect(within(yearly).getByText("Save 33%")).toBeVisible();
  expect(within(monthly).queryByText(/Save/)).toBeNull();
  fireEvent.click(monthly);
  expect(monthly).toHaveAttribute("aria-pressed", "true");
  expect(action).toHaveTextContent("$4.99");
  fireEvent.click(yearly);
  expect(yearly).toHaveAttribute("aria-pressed", "true");
  expect(monthly).toHaveAttribute("aria-pressed", "false");
  expect(action).toHaveTextContent("$39.99");
});
