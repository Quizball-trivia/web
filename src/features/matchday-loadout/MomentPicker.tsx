"use client";

/** The avatar editor's Celebrations tab, below the goal ones: one for every other moment of a ranked game you own any for. */

import { Check } from "lucide-react";
import { useCallback } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { MOMENT_TIMING, type Moment } from "@/features/zone-match/dark-arts/moments";
import { darkArtName, momentCopy } from "@/features/zone-match/dark-arts/names";
import { MomentTheatre } from "@/features/zone-match/dark-arts/host/MomentTheatre";
import { useSceneKit } from "@/features/zone-match/dark-arts/host/useSceneKit";
import type { AvatarCustomization } from "@/types/game";
import { useMomentSlots } from "./moments";

const PURPLE = "#BA02E8";

export interface MomentTap { moment: Moment; art: string; n: number }

/** The whole scene, played once in the editor's preview: you do it to a player in the rival's colours. */
export function MomentPreview({ tap, customization, onDone }: { tap: MomentTap; customization: AvatarCustomization; onDone: () => void }) {
  const kit = useSceneKit(true);
  const done = useCallback(() => onDone(), [onDone]);
  if (!kit) return null;
  return (
    <MomentTheatre
      key={tap.n}
      kit={kit}
      className="absolute inset-0"
      colors={{ you: ["#1CB0F6", "#FFFFFF"], them: ["#FF4B4B", "#FFFFFF"] }}
      play={{ key: `preview:${tap.n}`, art: tap.art, scorer: { name: "", look: customization, color: "#1CB0F6" }, victim: { name: "", look: null, color: "#FF4B4B" }, dir: 1, ...MOMENT_TIMING[tap.moment] }}
      onDone={done}
    />
  );
}

export function MomentPicker({ onPlay }: { onPlay: (moment: Moment, art: string) => void }) {
  const { locale, t } = useLocale();
  const { slots, equip, saveFailed } = useMomentSlots();
  if (!slots.length) return null;
  const copy = momentCopy(locale);
  return (
    <div className="space-y-4 border-t border-white/10 pt-4" data-moment-picker>
      <p className="font-poppins text-[12px] font-semibold text-white/55">{copy.hint}</p>
      {slots.map(({ moment, owned, pick }) => (
        <fieldset key={moment} className="space-y-2" data-moment={moment}>
          <legend className="mb-2 font-poppins text-[13px] font-bold text-white">{copy.moments[moment]}</legend>
          <div className="flex flex-wrap gap-2">
            {[...(owned.length > 1 ? [null] : []), ...owned].map((art) => {
              const inUse = owned.length === 1 || pick === art;
              return (
                <button
                  key={art ?? "all"}
                  type="button"
                  aria-pressed={inUse}
                  onClick={() => {
                    if (art) onPlay(moment, art);
                    if (!inUse) equip(moment, art);
                  }}
                  className="flex min-h-11 items-center gap-1.5 rounded-xl bg-surface-card px-3 py-2 font-poppins text-[12px] font-bold text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:translate-y-px"
                  style={{ border: `2px solid ${inUse ? PURPLE : "rgba(255,255,255,0.1)"}` }}
                  data-moment-item={art ?? "all"}
                >
                  {inUse && <Check className="size-3.5" style={{ color: "#E27BFF" }} strokeWidth={3} aria-hidden />}
                  {art ? darkArtName(art, locale) ?? art : copy.all}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      {saveFailed && <p className="font-poppins text-[12px] font-semibold text-brand-red" role="alert">{t("profile.avatarPicker.equipFailed")}</p>}
    </div>
  );
}
