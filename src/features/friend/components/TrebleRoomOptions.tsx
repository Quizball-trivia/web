"use client";

import { boardCopy } from "@/features/football-board/board.copy";
import { GAME_LENGTHS, type GameLength } from "@/features/football-board/board.rules";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";

export interface TrebleRoomOptionValues {
  length: GameLength;
  extras: boolean;
}

export function readTrebleOptions(raw: Record<string, unknown> | null | undefined): TrebleRoomOptionValues {
  return { length: GAME_LENGTHS.find((l) => l === raw?.length) ?? "normal", extras: raw?.extras === true };
}

const chip = (selected: boolean, enabled: boolean) => cn(
  "min-h-9 rounded-full px-3 text-xs font-bold transition-colors disabled:cursor-not-allowed",
  selected ? "bg-brand-blue text-white" : "bg-white/[0.07] text-white/75",
  enabled && !selected && "hover:bg-white/[0.12]",
  !enabled && !selected && "opacity-45",
);

/** The host picks how long a Football Treble game is and whether the extra rules are on. */
export function TrebleRoomOptions({ options, canEdit, onChange }: {
  options: Record<string, unknown> | null;
  canEdit: boolean;
  onChange: (options: Record<string, unknown>) => void;
}) {
  const { t, locale } = useLocale();
  const copy = boardCopy(locale);
  const current = readTrebleOptions(options);
  return (
    <div className="mt-1 flex w-full flex-col gap-2 text-left">
      <fieldset disabled={!canEdit} className="min-w-0">
        <legend className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-white/55">{copy.lengthTitle}</legend>
        <div className="flex flex-wrap gap-1.5">
          {GAME_LENGTHS.map((length) => {
            const selected = current.length === length;
            return (
              <button key={length} type="button" aria-pressed={selected} data-treble-length={length}
                onClick={() => canEdit && !selected && onChange({ length, extras: current.extras })} className={chip(selected, canEdit)}>
                {copy.lengths[length]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset disabled={!canEdit} className="min-w-0">
        <legend className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-white/55">{copy.rulesTitle}</legend>
        <div className="flex flex-wrap gap-1.5" data-treble-extras={current.extras ? "on" : "off"}>
          {[false, true].map((extras) => {
            const selected = current.extras === extras;
            return (
              <button key={String(extras)} type="button" aria-pressed={selected} data-treble-rules={extras ? "extras" : "standard"}
                onClick={() => canEdit && !selected && onChange({ length: current.length, extras })} className={chip(selected, canEdit)}>
                {extras ? copy.extrasName : copy.standardName}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11px] text-white/50">{copy.extrasHelp}</p>
      </fieldset>
      {!canEdit && <p className="text-[11px] text-white/50">{t("friend.roomOptionsHostOnly")}</p>}
    </div>
  );
}
