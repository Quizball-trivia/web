import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { TenableTower } from "../TenableTower";

it("keeps the party answer between the clue and the ten rows", () => {
  render(<TenableTower list={{ title: "Top scorers", asOf: null }} slots={Array.from({ length: 10 }, (_, i) => ({ rank: i + 1, name: null, detail: null, by: null }))}
    fresh={null} hiddenLabel="List" asOfLabel={date => date} answer={<input aria-label="Player" />} />);
  const input = screen.getByRole("textbox");
  expect(screen.getByRole("heading").compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(input.compareDocumentPosition(screen.getByRole("list")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
