import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { footballText } from "../FootballText";

it.each([
  ["بعد خسارة 3-0 في موسم 2025/26", ["3-0", "2025/26"]],
  ["خطة 4-2-3-1 والنتيجة ٢ – ١", ["4-2-3-1", "٢ – ١"]],
  ["3:2", ["3:2"]],
  ["نتيجة المباراة ۱۲-۱۰", ["۱۲-۱۰"]],
] as const)("keeps numeric groups in source order for %s", (text, groups) => {
  const { container } = render(<div dir="rtl">{footballText(text)}</div>);
  expect(container.textContent).toBe(text);
  expect(
    Array.from(
      container.querySelectorAll('bdi[dir="ltr"]'),
      (n) => n.textContent,
    ),
  ).toEqual(groups);
});
it("leaves ordinary player names untouched", () => {
  expect(footballText("محمد صلاح")).toBe("محمد صلاح");
});
