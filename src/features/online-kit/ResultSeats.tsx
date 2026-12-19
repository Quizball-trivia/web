"use client";

import { DuelAvatar } from "@/features/duel/DuelAvatar";
import { SeatFlairAvatar, SeatFlairTitle } from "@/features/flair/SeatFlair";
import type { WordSeat } from "@/features/wordgames/party";
import { poppins } from "@/features/wordgames/ui";
import { SEASON_3_ENABLED } from "@/lib/config";

/** Season 3, on a 1v1 result: who played, each in their frame with their earned title (nothing with the flag off). */
export function ResultSeats({ seats, me, rival, youLabel }: { seats: readonly WordSeat[]; me: number; rival: number; youLabel: string }) {
  if (!SEASON_3_ENABLED) return null;
  return (
    <div dir="ltr" className="mx-auto mt-4 grid max-w-xs grid-cols-2 gap-3" data-duel-result-seats>
      {[me, rival].map((seat) => seats[seat] && (
        <div key={seat} className="flex min-w-0 flex-col items-center gap-1">
          <SeatFlairAvatar customization={seats[seat].avatar} flair={seats[seat].flair} width={46} fallback={<DuelAvatar customization={seats[seat].avatar} size="md" />} />
          <span dir="auto" className="w-full truncate text-center text-xs font-black" style={poppins}>{seat === me ? youLabel : seats[seat].name}</span>
          <SeatFlairTitle flair={seats[seat].flair} className="justify-center rounded-full bg-black/55 px-2 py-[3px]" />
        </div>
      ))}
    </div>
  );
}
