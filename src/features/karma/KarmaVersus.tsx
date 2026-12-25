"use client";

import { useLocale } from "@/contexts/LocaleContext";
import { KarmaBadge } from "./KarmaParts";
import type { MatchKarma } from "./useMatchKarma";

/** On the 1v1 versus screen: both players' karma, by colour. */
export function KarmaVersus({ karma, you, rival }: { karma: MatchKarma | null; you: string; rival: string }) {
  const { t } = useLocale();
  const them = karma?.state.rivals[0];
  if (!karma || !them) return null;
  const side = (name: string, band: typeof them.band) => <span className="flex min-w-0 items-center gap-1.5"><KarmaBadge band={band} size={18} /><span className="truncate">{name}</span></span>;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+1rem)] z-[75] flex justify-center px-4" data-karma-versus>
      <div className="flex max-w-full items-center gap-3 rounded-full bg-surface-page/85 px-4 py-2 font-poppins text-sm font-semibold text-white shadow-lg">
        {side(you, karma.state.me.band)}
        <span className="shrink-0 text-xs text-white/60">{t("karma.title")}</span>
        {side(rival, them.band)}
      </div>
    </div>
  );
}
