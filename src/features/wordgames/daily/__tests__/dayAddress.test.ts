import { expect, it } from "vitest";
import { dayLink, putDayInAddress } from "../dayAddress";

it("keeps an older day in the address and leaves the newest one out", () => {
  window.history.replaceState(null, "", "/game?jugar=1");
  putDayInAddress("2030-01-04", false);
  expect(window.location.search).toBe("?jugar=1&dia=2030-01-04");
  putDayInAddress("2030-01-05", true);
  expect(window.location.search).toBe("?jugar=1");
});

it("whose day a link named stays with its day and goes with it", () => {
  window.history.replaceState(null, "", `/game?${dayLink("2030-01-04", "tr")}`);
  putDayInAddress("2030-01-04", false);
  expect(window.location.search).toBe("?dia=2030-01-04&c=tr");
  putDayInAddress("2030-01-03", false);
  expect(window.location.search).toBe("?dia=2030-01-03");
  expect(dayLink("2030-01-04")).toBe("dia=2030-01-04");
});

it("a country's day nobody has begun yet keeps its link, the newest day too; once it is begun the newest day is the plain address", () => {
  window.history.replaceState(null, "", `/game?jugar=1&${dayLink("2030-01-05", "tr")}`);
  putDayInAddress("2030-01-05", true, "tr");
  expect(window.location.search).toBe("?jugar=1&dia=2030-01-05&c=tr");
  // Another day, and back to the one the link named: still not begun.
  putDayInAddress("2030-01-04", false);
  putDayInAddress("2030-01-05", true, "tr");
  expect(window.location.search).toBe("?jugar=1&dia=2030-01-05&c=tr");
  putDayInAddress("2030-01-05", true);
  expect(window.location.search).toBe("?jugar=1");
});
