import { expect, it } from "vitest";
import { outside } from "../isolate";

const studio = "https://staging.quizball.io/dev/studio/play?game=ranked";

it("lets a studio page ask nobody but itself", () => {
  expect(outside("https://api-staging.quizball.io/api/v1/categories", studio)).toBe("backend");
  expect(outside("/api/v1/users/me", studio)).toBe("backend");
  expect(outside("/api/v1/users/me", "https://staging.quizball.io/concept")).toBe("backend");
  expect(outside("/api/v1/ads/serve", "https://adsmanager.quizball.io/live-game/kick-off")).toBe("backend");
  expect(outside("/api/v1/ads/catalogue", "https://adsmanager.quizball.io/")).toBeNull();
  expect(outside("/dev-data/conexiones.json", studio)).toBe("private");
  expect(outside("/assets/sound.mp3", studio)).toBeNull();
  expect(outside("data:audio/mp3;base64,AA==", studio)).toBeNull();
});

it("leaves the rest of the site alone", () => {
  expect(outside("/api/v1/users/me", "https://quizball.io/play")).toBeNull();
  expect(outside("https://api.quizball.io/api/v1/x", "https://quizball.io/dev/studios")).toBeNull();
});
