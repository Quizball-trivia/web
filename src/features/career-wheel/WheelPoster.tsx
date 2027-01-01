"use client";

import { AvatarFigure } from "@/components/AvatarFigure";
import { Wheel } from "./Wheel";
import { WHEEL_TR } from "./wheel.tr";
import s from "./wheelPoster.module.css";

const LOOK = { skin: "skin_male_medium", hair: "hair_side_part", jersey: "jersey_turkey" };
const nothing = () => undefined;
export function WheelPoster() {
  return (
    <span className={s.scene} aria-hidden>
      <span className={s.figure}><AvatarFigure customization={LOOK} width={190} /></span>
      <span className={s.wheel}><Wheel step={WHEEL_TR.steps[1]!} turn={null} landed={null} ms={1} onStop={nothing} /></span>
    </span>
  );
}
