/**
 * The code of the games, most opened first: a page that waits in HQ (`?spare=1`) fetches it in the background, so that
 * opening a game only has to draw it. One at a time: whoever opens a game meanwhile should not wait for the others.
 * A game that is missing here still opens, it just loads its code then.
 */
const CODE: Array<() => Promise<unknown>> = [
  () => import("@/features/stage/StageScene"),
  () => import("@/features/five-demo/TttDemo"),
  () => import("@/features/football-grid/stage/GoalWallScene"),
  () => import("@/features/five-demo/RivalDemos"),
  () => import("./SkyShotLocal"),
  () => import("@/features/sky-shot/SkyShotScene"),
  () => import("@/features/zone-match/ZoneMatchPrototype"),
  () => import("@/features/zone-match/ZoneMatch3DScene"),
  () => import("./Versus"),
  () => import("./AuctionLocal"),
  () => import("@/features/auction2/components/AuctionRoomScene"),
  () => import("@/features/five-demo/DartsDemo"),
  () => import("@/features/darts501/D501Scene"),
  () => import("@/features/five-demo/CluesDemo"),
  () => import("@/features/five-demo/BothDemo"),
  () => import("./localGames"),
  () => import("./WordDailiesLocal"),
  () => import("./UltimoLocal"),
  () => import("./MinutoLocal"),
  () => import("./BuscaminasLocal"),
  () => import("./PistasLocal"),
  () => import("./GuessTheGoalLocal"),
  () => import("./PartyQuizLocal"),
  () => import("@/features/demos/DemoModeView"),
  () => import("@/features/five-demo/GridDailyDemo"),
  () => import("@/features/live-show/LiveShowSim"),
  () => import("@/features/zone-match/storyboard/QuizMatchStoryboard"),
  () => import("@/features/football-grid/FootballGridDevPreview"),
];

export async function loadAhead(stopped: () => boolean): Promise<void> {
  for (const code of CODE) {
    if (stopped()) return;
    await code().catch(() => undefined);
  }
}
