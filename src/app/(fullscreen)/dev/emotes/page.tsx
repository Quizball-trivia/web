'use client';

/** Dev harness: every Dark Arts emote on its own, and the tray a player opens in each place. Guarded by NODE_ENV. */

import { EmoteBubble } from '@/features/emotes/EmoteBubble';
import { EmoteTray } from '@/features/emotes/EmoteTray';
import { EMOTES } from '@/features/emotes/emotes';
import { EMOTE_PLACES, type EmotePlace } from '@/features/emotes/places';


const PLACE_NAMES: Record<EmotePlace, string> = {
  auctionBid: 'Auction · bidding', auctionTable: 'Auction · squads, table, team talk', auctionMatch: 'Auction · league match, semi-final, final',
  kickoffStart: 'Kickoff · draft and coin toss', kickoffQuestion: 'Kickoff · question', kickoffGoal: 'Kickoff · you scored', kickoffPenalties: 'Kickoff · penalties',
  gridTheirTurn: 'Tic Tac Toe · rival’s turn', gridMyTurn: 'Tic Tac Toe · your turn', won: 'Kickoff and Tic Tac Toe · you won', lost: 'Kickoff and Tic Tac Toe · you lost or drew',
};

export default function DevEmotesPage() {
  if (process.env.NODE_ENV !== 'development') return <div className="grid min-h-dvh place-items-center bg-surface-page font-poppins text-white">Dev only</div>;
  return (
    <main className="min-h-dvh bg-surface-page p-4 font-poppins text-white sm:p-6">
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-8 pt-14">
        {EMOTES.map((kind) => <EmoteBubble key={kind} kind={kind} size={150} />)}
      </div>
      <div className="mt-14 flex flex-wrap justify-center gap-6">
        {(Object.keys(EMOTE_PLACES) as EmotePlace[]).map((place) => (
          <div key={place} className="w-[320px]">
            <p className="mb-2 text-sm font-semibold">{PLACE_NAMES[place]}</p>
            <EmoteTray owned={EMOTES} place={place} matchId={`dev-${place}`} onSend={() => {}} className="max-h-[400px]" />
          </div>
        ))}
      </div>
    </main>
  );
}
