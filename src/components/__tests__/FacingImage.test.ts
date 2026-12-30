import { expect, it } from "vitest";
import { mirrors } from "../FacingImage";

it.each([
  ["scaleX(-1)", true],
  ["translate(4.0%, -12.5%) rotate(-210.0deg) rotateY(0deg)", false],
  ["scaleX(-1) translateX(-50%) scale(1.20)", true],
  ["scaleX(-1) perspective(900px) rotateY(18deg)", true],
  ["rotateY(180deg)", true],
  ["rotateY(3.14159rad)", true],
  ["rotateY(360deg)", false],
  ["rotateY(-300deg)", false],
  ["scaleX(-1) rotateY(200deg)", false],
  ["scale(-1, 1)", true],
  ["scale(-1)", false],
  ["matrix(-1, 0, 0, 1, 20, 0)", true],
  ["matrix(-1, 0, 0, -1, 0, 0)", false],
  ["matrix3d(-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1)", true],
  ["none", false],
  ["", false],
])("%s", (transform, expected) => expect(mirrors(transform)).toBe(expected));
