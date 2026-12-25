'use client';

/** Dev harness: every Dark Arts emote on its own, played over and over, and the tray a player opens. Guarded by NODE_ENV. */

import { useEffect, useState } from 'react';
import { AvatarEmote } from '@/features/emotes/AvatarEmote';
import { EmoteBubble } from '@/features/emotes/EmoteBubble';
import { EmoteTray } from '@/features/emotes/EmoteTray';
import { EMOTES, EMOTE_LINES, EMOTE_MOVES } from '@/features/emotes/emotes';
import { MOVE_S } from '@/features/emotes/moves';
import type { AvatarCustomization } from '@/types/game';

const ME = { skin: 'skin_male_white', jersey: 'jersey_green' } as AvatarCustomization;
const RIVAL = { skin: 'skin_male_dark', jersey: 'jersey_red' } as AvatarCustomization;

export default function DevEmotesPage() {
  const [round, setRound] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setRound((r) => r + 1), MOVE_S * 1000 + 500);
    return () => window.clearInterval(id);
  }, []);
  if (process.env.NODE_ENV !== 'development') return <div className="grid min-h-dvh place-items-center bg-surface-page font-poppins text-white">Dev only</div>;
  return (
    <main className="min-h-dvh bg-surface-page p-4 font-poppins text-white sm:p-6">
      <div className="flex flex-wrap justify-center gap-6 pt-10">
        {EMOTE_MOVES.map((kind) => <AvatarEmote key={`${kind}${round}`} kind={kind} customization={ME} size={210} color="#1CB0F6" />)}
      </div>
      <div className="flex flex-wrap justify-center gap-6 pt-16">
        {EMOTE_MOVES.map((kind) => <AvatarEmote key={`${kind}${round}`} kind={kind} customization={RIVAL} size={130} color="#FF4B4B" mirror />)}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-8 pt-14">
        {EMOTE_LINES.map((kind) => <EmoteBubble key={kind} kind={kind} customization={ME} size={150} />)}
      </div>
      <div className="mx-auto mt-14 max-w-[320px]"><EmoteTray owned={EMOTES} matchId={`dev-${round}`} customization={ME} onSend={() => {}} /></div>
    </main>
  );
}
