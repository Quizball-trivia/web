'use client';

import { ShowdownScreen } from '@/components/ShowdownScreen';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useSeatLoadout } from './seatLoadout';
import { ShowdownV2 } from './ShowdownV2';

type Props = React.ComponentProps<typeof ShowdownScreen>;

const EMPTY_LOOK = {};

/** The Quiz Match versus screen: Season 3 shows the one showdown every 1v1 has (design F), without ranks. */
export function QuizMatchShowdown(props: Props) {
  if (!SEASON_3_ENABLED) return <ShowdownScreen {...props} />;
  return <SeasonThree {...props} />;
}

/** Each player in their own ball (the one the match names, else your own equipped one), as on the v1 screen. */
function SeasonThree({ renderCharacter: _drop, ...props }: Props) {
  void _drop;
  const gear = useMyLoadout(EMPTY_LOOK);
  const you = useSeatLoadout({ customization: props.playerInfo?.avatarCustomization, ball: props.playerInfo?.ballId ?? gear.ball });
  const them = useSeatLoadout({ customization: props.opponentInfo?.avatarCustomization, ball: props.opponentInfo?.ballId });
  return <ShowdownV2 {...props} design="f" rankless playerLoadout={you} opponentLoadout={them} />;
}
