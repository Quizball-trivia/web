/**
 * The code of the games, most opened first: a page that waits in HQ (`?spare=1`) fetches it in the background, so that
 * opening a game only has to draw it. One at a time, and none while somebody waits for the game they opened.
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

let begun = false;

/** `quietFrom`: from when on nobody waits for a game (`performance.now()`), Infinity while somebody does. In a game it goes on in the moments that are free. */
export async function loadAhead(quietFrom: () => number): Promise<void> {
  if (begun) return;
  begun = true;
  for (const code of CODE) {
    while (performance.now() < quietFrom()) await new Promise((r) => setTimeout(r, 200));
    if (quietFrom() > 0) await new Promise<void>((r) => (window.requestIdleCallback ? window.requestIdleCallback(() => r()) : setTimeout(r, 200)));
    await code().catch(() => undefined);
  }
}
