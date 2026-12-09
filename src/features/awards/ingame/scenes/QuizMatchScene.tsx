'use client';

import type { FrameRef } from '@/features/flair/FlairFrame';
import { ShowdownV2 } from '@/features/showdown/ShowdownV2';
import { badgeOf, type ShowdownLoadout } from '@/features/showdown/loadout';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { CHAMP, YOU_FALLBACK } from '../fixtures';
import { Phone } from '../shared';

const noop = () => undefined;

/** Quiz Match kick-off: the shared Showdown v2, you against last season's Golden Ball at their ground. */
export function QuizMatchScene({ on }: { on: boolean }) {
  const { look } = useMyLoadout(YOU_FALLBACK);
  const rivalFrame: FrameRef = on
    ? { kind: 'season', tier: 'GOAT', season: 3, stamp: { top: 'Golden Ball · S3', bottom: CHAMP.name } }
    : { kind: 'store', id: 'frame_club_hoops' };
  const rival: ShowdownLoadout = on
    ? {
        frame: rivalFrame, title: { text: 'Golden Ball S3', seal: 'gold' }, special: 'golden-ball', hold: { trophy: 'golden-ball', metal: 'gold', plate: 'S3', label: 'Golden Ball' },
        badges: ['world_cup.3', 'mastery.3', 'cabinet.3'].map(badgeOf).filter((b) => b !== null), stadium: 'local', ball: 'goldfinal06', boots: 'gold',
      }
    : { frame: rivalFrame, stadium: 'local', ball: 'classicred' };
  const yours: ShowdownLoadout = { frame: { kind: 'store', id: 'frame_club_stripes' }, stadium: 'floodlit', ball: 'classic', badges: ['debut_match.1'].map(badgeOf).filter((b) => b !== null) };
  return (
    <Phone height={720}>
      <ShowdownV2
        key={String(on)}
        variant="vertical"
        wrapperClassName="h-full"
        gameMode="Quiz Match · Ranked"
        matchType="ranked"
        onComplete={noop}
        playerUsername="You"
        playerAvatar="avatar-1"
        playerInfo={{ username: 'You', avatar: 'avatar-1', avatarCustomization: look, tier: 'Key Player', rankPoints: 1720, countryCode: 'GE', recentForm: ['W', 'L', 'W'] }}
        playerLoadout={yours}
        opponentUsername={CHAMP.name}
        opponentAvatar="avatar-2"
        opponentInfo={{ username: CHAMP.name, avatar: 'avatar-2', avatarCustomization: CHAMP.look, tier: CHAMP.tier, rankPoints: CHAMP.rp, countryCode: CHAMP.country, recentForm: ['W', 'W', 'W'] }}
        opponentLoadout={rival}
      />
    </Phone>
  );
}
