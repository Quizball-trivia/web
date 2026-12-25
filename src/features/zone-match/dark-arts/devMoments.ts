/** Dev pages: `?art=all`, or the celebrations to play by id (`?art=moneyrain,caught`), for every seat on the page. */

import { useSyncExternalStore } from 'react';
import { MOMENTS, MOMENT_IDS, type SeatMoments } from './moments';

let cached: { search: string; moments: SeatMoments | undefined } = { search: '', moments: undefined };

function read(): SeatMoments | undefined {
  const { search } = window.location;
  if (cached.search !== search) {
    const wanted = new URLSearchParams(search).get('art')?.split(',');
    cached = { search, moments: wanted && Object.fromEntries(MOMENT_IDS.map((moment) => [moment, MOMENTS[moment].filter((id) => wanted[0] === 'all' || wanted.includes(id))])) };
  }
  return cached.moments;
}

const never = () => () => {};
export const useDevMoments = (): SeatMoments | undefined => useSyncExternalStore(never, read, () => undefined);
