import { expect, it } from "vitest";
import { putDayInAddress } from "../dayAddress";

it("keeps an older day in the address and leaves the newest one out", () => {
  window.history.replaceState(null, "", "/game?jugar=1");
  putDayInAddress("2030-01-04", false);
  expect(window.location.search).toBe("?jugar=1&dia=2030-01-04");
  putDayInAddress("2030-01-05", true);
  expect(window.location.search).toBe("?jugar=1");
});
