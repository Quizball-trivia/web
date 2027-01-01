/* eslint-disable @next/next/no-img-element -- Small cut-outs, already at their size. */
import { ART } from "./keeperScene";
import s from "./keeperPoster.module.css";

const THINGS = ["slipper", "watermelon", "ball", "teapot", "cat"] as const;
export function KeeperPoster() {
  return (
    <span className={s.scene} aria-hidden>
      <img src={`${ART}uncle-kick.webp`} alt="" className={s.uncle} />
      <img src={`${ART}granny-kick.webp`} alt="" className={s.granny} />
      <img src={`${ART}kid-kick.webp`} alt="" className={s.kid} />
      {THINGS.map((name) => <img key={name} src={`${ART}${name}.webp`} alt="" className={s[name]} />)}
      <img src={`${ART}glove-open.webp`} alt="" className={s.left} />
      <img src={`${ART}glove-open.webp`} alt="" className={s.right} />
    </span>
  );
}
