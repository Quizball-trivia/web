import { PublicGameScreen } from '@/features/marketing/PublicGameScreen';
import { Season3GameScreen, SEASON3_LANDING_MODES } from '@/features/marketing/Season3GameScreen';
import { useParams } from './navigation';
export default function Landing() {
  const { game, locale } = useParams();
  const Screen = SEASON3_LANDING_MODES.has(game.modeId) ? Season3GameScreen : PublicGameScreen;
  return <Screen game={game} locale={locale} />;
}
