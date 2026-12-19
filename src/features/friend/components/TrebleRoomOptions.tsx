"use client";

import { useEffect, useState } from "react";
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

const same = (a: TrebleRoomOptionValues, b: TrebleRoomOptionValues) => a.length === b.length && a.extras === b.extras;

/**
 * The host picks how long a Football Treble game is and whether the extra rules are on. Like Draft's options: the newest
 * tap shows at once, one change at a time goes to the room, and Ready/Start wait until the room confirms it (3 s without
 * an answer, or a refusal, puts the room's value back).
 */
export function TrebleRoomOptions({ options, canEdit, onChange, onPendingChange, onAbandoned, refusedVersion = 0 }: {
  options: Record<string, unknown> | null;
  canEdit: boolean;
  onChange: (options: Record<string, unknown>) => void;
  onPendingChange?: (pending: boolean) => void;
  onAbandoned?: () => void;
  refusedVersion?: number;
}) {
  const { t, locale } = useLocale();
  const copy = boardCopy(locale);
  const server = readTrebleOptions(options);
  const [q, setQ] = useState<{ want: TrebleRoomOptionValues | null; inFlight: TrebleRoomOptionValues | null }>({ want: null, inFlight: null });
  const [seenRefusal, setSeenRefusal] = useState(refusedVersion);
  let next = q;
  if ((!canEdit || refusedVersion !== seenRefusal) && (next.want || next.inFlight)) next = { want: null, inFlight: null };
  if (next.inFlight && same(next.inFlight, server)) next = { ...next, inFlight: null };
  if (!next.inFlight && next.want) next = same(next.want, server) ? { want: null, inFlight: null } : { ...next, inFlight: next.want };
  if (refusedVersion !== seenRefusal) setSeenRefusal(refusedVersion);
  if (next !== q) setQ(next);
  const pending = next.want !== null || next.inFlight !== null;
  const current = next.want ?? server;
  useEffect(() => { if (q.inFlight) onChange({ ...q.inFlight }); }, [q.inFlight]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onPendingChange?.(pending); }, [pending, onPendingChange]);
  useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
  useEffect(() => {
    if (!q.inFlight) return;
    const timer = setTimeout(() => { setQ({ want: null, inFlight: null }); onAbandoned?.(); }, 3_000);
    return () => clearTimeout(timer);
  }, [q.inFlight, onAbandoned]);
  const set = (patch: Partial<TrebleRoomOptionValues>) => {
    if (!canEdit) return;
    setQ((prev) => ({ ...prev, want: { ...(prev.want ?? server), ...patch } }));
  };
  return (
    <div className="mt-1 flex w-full flex-col gap-2 text-left">
      <fieldset disabled={!canEdit} className="min-w-0">
        <legend className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-white/55">{copy.lengthTitle}</legend>
        <div className="flex flex-wrap gap-1.5">
          {GAME_LENGTHS.map((length) => {
            const selected = current.length === length;
            return (
              <button key={length} type="button" aria-pressed={selected} data-treble-length={length}
                onClick={() => !selected && set({ length })} className={chip(selected, canEdit)}>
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
                onClick={() => !selected && set({ extras })} className={chip(selected, canEdit)}>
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
