'use client';

import { ballImage, useBallSkin } from './zoneMatch.ballSkin';

/** A football for the avatar to play with (CardCutout positions and spins it): your ball skin, else the drawn classic. */
export function BallArt() {
  const skin = useBallSkin();
  if (skin !== 'classic') {
    // eslint-disable-next-line @next/next/no-img-element -- a small static sprite, positioned and spun by its parent.
    return <img src={ballImage(skin)} alt="" draggable={false} className="size-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]" aria-hidden />;
  }
  return (
    <svg viewBox="-50 -50 100 100" className="size-full overflow-visible drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]" aria-hidden>
      <circle r={46} fill="#F6F7F9" stroke="#1B1D22" strokeWidth={4} />
      <polygon points="0,-16 15,-5 9,13 -9,13 -15,-5" fill="#1B1D22" />
      {[0, 72, 144, 216, 288].map((a) => (
        <polygon key={a} points="-9,-45 9,-45 13,-33 0,-26 -13,-33" fill="#1B1D22" transform={`rotate(${a})`} />
      ))}
    </svg>
  );
}
