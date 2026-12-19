'use client';

/**
 * Dev harness: every jersey on the full-body avatar with moving arms (the auction's paddle arm down, the other hanging,
 * and both raised), cropped to the shoulders, to check the shirt's shoulder line and the sleeves. `?pose=down|bid|out|chin`
 * shows one pose only. Guarded by NODE_ENV.
 */

import { useEffect, useState } from 'react';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { STAND, type ArmPose, type FullBodyPose } from '@/features/zone-match/zoneMatch.fullBody';
import { JERSEY_PARTS, SKIN_IDS } from '@/lib/avatars/parts';
import { ARMS_BID, ARMS_DOWN } from '@/features/auction2/components/AuctionRoom';
import { ARMS_WATCH } from '@/features/auction2/components/searchFx';

const ARMS_OUT: ArmPose = {
  L: { upper: -70, fore: -80, hand: -85, shape: 'open' },
  R: { upper: 70, fore: 80, hand: 85, shape: 'open' },
};
const POSES: Record<string, ArmPose> = { down: ARMS_DOWN, bid: ARMS_BID, out: ARMS_OUT, chin: ARMS_WATCH };

export default function DevAvatarShouldersPage() {
  const [only, setOnly] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOnly(new URLSearchParams(window.location.search).get('pose'));
  }, []);
  if (process.env.NODE_ENV === 'production') return <div className="p-6 text-white">Dev only</div>;
  const poses = Object.entries(POSES).filter(([name]) => !only || name === only);
  if (only === 'sweep') return <Sweep />;
  return (
    <div className="min-h-dvh bg-black p-4 font-poppins text-white">
      <h1 className="mb-3 text-lg font-bold uppercase">Shoulders on every jersey ({JERSEY_PARTS.length})</h1>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
        {JERSEY_PARTS.map((part, index) => (
          <div key={part.id} className="rounded-xl bg-white/5 p-2">
            <p className="mb-1 truncate text-[11px] text-white/70">{part.id}</p>
            <div className="flex gap-1">
              {poses.map(([name, arms]) => {
                const pose: FullBodyPose = { ...STAND, arms };
                return (
                  <div key={name} className="relative h-[150px] flex-1 overflow-hidden rounded-md bg-brand-green-darkest">
                    <AvatarFullBody
                      customization={{ skin: SKIN_IDS[index % SKIN_IDS.length], jersey: part.id, hair: 'hair_boy_basic' }}
                      pose={pose}
                      movingArms
                      className={`absolute left-1/2 -translate-x-1/2 ${poses.length > 1 ? 'top-[-62px] w-[150px]' : 'top-[-105px] w-[250px]'}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const SWEEP_ANGLES = [-20, 0, 30, 45, 55, 65, 75, 90, 135, 175];
const SWEEP_JERSEYS = ['jersey_blue', 'jersey_porto', 'jersey_milan', 'jersey_germany_retro', 'jersey_celtic', 'jersey_croatia'];

/** `?pose=sweep`: the right (paddle) arm swept from down to up, left arm mirrored, to judge the sleeve mid-motion. */
function Sweep() {
  return (
    <div className="min-h-dvh bg-black p-4 font-poppins text-white">
      {SWEEP_JERSEYS.map((jersey, index) => (
        <div key={jersey} className="mb-2 flex gap-1">
          {SWEEP_ANGLES.map((deg) => {
            const arms: ArmPose = {
              L: { upper: -deg, fore: -deg - 10, hand: -deg - 10, shape: 'open' },
              R: { upper: deg, fore: deg + 10, hand: deg + 10, shape: 'open' },
            };
            return (
              <div key={deg} className="relative h-[150px] w-[130px] overflow-hidden rounded-md bg-brand-green-darkest">
                <span className="absolute left-1 top-1 z-10 text-[10px] text-white/60">{deg}°</span>
                <AvatarFullBody
                  customization={{ skin: SKIN_IDS[index % SKIN_IDS.length], jersey, hair: 'hair_boy_basic' }}
                  pose={{ ...STAND, arms }}
                  movingArms
                  className="absolute left-1/2 top-[-30px] w-[150px] -translate-x-1/2"
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
