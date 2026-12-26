"use client";

import { useMemo, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { useGroundKit } from "@/features/stadium/ground/load";
import { initialTier } from "@/features/stage/stageTier";
import { useWebGL } from "@/features/zone-match/zoneMatch3d.webgl";
import { cn } from "@/lib/utils";
import type { MessageKey } from "@/lib/i18n/messages";
import type { HomeStadiumId } from "./catalog";
import { SceneGuard } from "./SceneGuard";
import { StadiumPhoto } from "./StadiumPhoto";
import { detailForTier } from "./themes";

const VIEWS = [
  ["match", "store.stadiumViewPitch"],
  ["seat", "store.stadiumViewStands"],
  ["tunnel", "store.stadiumViewTunnel"],
] as const satisfies readonly (readonly [string, MessageKey])[];

/**
 * A stadium before you buy it: the 3D ground you will play in, from the pitch, the stands or the tunnel. Its picture is
 * there at once and stays on a device that would not draw the ground in a match either.
 */
export function StadiumTour({ id, name, partyAt = 0 }: { id: HomeStadiumId; name: string; /** performance.now() when it became yours: the crowd celebrates. */ partyAt?: number }) {
  const { t } = useLocale();
  const webgl = useWebGL();
  const drawn = useMemo(() => webgl !== false && detailForTier(initialTier()) !== "colors", [webgl]);
  const [failed, setFailed] = useState(false);
  const kit = useGroundKit(drawn && !failed ? id : null);
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("match");
  const [painted, setPainted] = useState(false);
  return (
    <div className="flex w-full flex-col items-center gap-3" data-stadium-preview={id} data-stadium-live={(painted && !failed) || undefined}>
      <div className="relative aspect-[16/11] w-full overflow-hidden rounded-[16px] bg-surface-page">
        <StadiumPhoto id={id} size="wide" title={name} />
        {kit && (
          <SceneGuard onFail={() => setFailed(true)} className={cn("absolute inset-0 cursor-grab transition-opacity duration-300 active:cursor-grabbing", !painted && "pointer-events-none opacity-0")}>
            <div className="h-full w-full rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white" tabIndex={painted ? 0 : -1} role="group" aria-label={`${name}: ${t("store.stadiumLook")}`} data-look-round>
              <kit.Tour kit={kit} view={view} partyAt={partyAt} onPainted={() => setPainted(true)} />
            </div>
          </SceneGuard>
        )}
      </div>
      {kit && (
        <div className={cn("flex flex-wrap items-center justify-center gap-1.5", !painted && "invisible")} role="group" aria-label={name}>
          {VIEWS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} data-stadium-view={v}
              className={cn("min-h-10 rounded-full px-4 text-[13px] font-semibold transition-colors", view === v ? "bg-white text-surface-page" : "bg-white/[0.08] text-white/80 hover:bg-white/15 hover:text-white")}>
              {t(label)}
            </button>
          ))}
        </div>
      )}
      {kit && <p className={cn("text-[13px] font-medium text-white/60", !painted && "invisible")}>{t("store.stadiumLook")}</p>}
    </div>
  );
}
