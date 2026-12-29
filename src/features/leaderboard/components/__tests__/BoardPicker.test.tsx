import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BoardPicker } from "../BoardPicker";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key, locale: "ka" }) }));

describe("BoardPicker", () => {
  it("shows club names in the player's language and finds them in any", async () => {
    const onSelect = vi.fn();
    render(
      <BoardPicker kind="club" standings={[]} selected={null} mine={null} catalogue={["arsenal", "chelsea"]} pointsUnit="RP" onSelect={onSelect} onClose={() => {}} />,
    );
    expect(await screen.findByText("არსენალი", {}, { timeout: 10_000 })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "تشيلسي" } });
    await waitFor(() => expect(screen.queryByText("არსენალი")).not.toBeInTheDocument());
    fireEvent.click(screen.getByText("ჩელსი"));
    expect(onSelect).toHaveBeenCalledWith("club", "chelsea");
  });
});
