/**
 * The Road's three ball designs (art/roadBallDesign): L2 Floodlight, L15 Comet, L40 Laurel. Keyed by the item id the
 * server equips (`road-ball`, `road-ball-live`, `season3-road`); no React or three.js here, so the match's ball
 * registry (zone-match/zoneMatch.ballSkin) can read it.
 */

export type RoadBallLook = "floodlight" | "comet" | "laurel";

export const ROAD_BALL_LOOK_BY_ITEM_ID: Readonly<Record<string, RoadBallLook>> = {
  "road-ball": "floodlight",
  "road-ball-live": "comet",
  "season3-road": "laurel",
};

/** A Road ball's still picture (rendered from its 3D canvas on /dev/season-road?capture=1). */
export const roadBallImage = (look: RoadBallLook) => `/assets/season-road/ball-${look}.png`;
