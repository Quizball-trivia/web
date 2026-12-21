"use client";

import { SEASON_3_ENABLED } from "@/lib/config";
import { ModeSelectionScreen, type ModeSelectionScreenProps } from "@/features/play/ModeSelectionScreen";
import { Season3Play } from "@/features/play/season3/Season3Play";

/** The Play screen body: the Season 3 page behind its flag, today's mode screen otherwise. */
export function PlayModeScreen(props: ModeSelectionScreenProps) {
  return SEASON_3_ENABLED ? <Season3Play {...props} /> : <ModeSelectionScreen {...props} />;
}
