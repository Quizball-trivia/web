import { fireEvent, screen } from "@testing-library/react";

export function gameButton(name: string) {
  const change = screen.queryByRole("button", { name: "friend.changeGame" });
  if (change) fireEvent.click(change);
  return screen.getByRole("button", { name });
}
