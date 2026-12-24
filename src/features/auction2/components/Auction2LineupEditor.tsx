'use client';

import { useMemo, useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { Wand2 } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { arrangeLineup, LINEUP_FORMATIONS, lineupSlots, slotPenalty, type Auction2Position, type LineupFormation, type LineupSlot } from '../positions';
import type { Auction2Footballer, PositionGroup } from '../types';
import { FootballerPhoto, RatingChip, VersionMark } from './Auction2Bits';

/** Top of the pitch first. */
const ROWS: PositionGroup[] = ['FWD', 'MID', 'DEF', 'GK'];
/** Slots that stand off their line, so that a 4-2-3-1 does not look like a 4-5-1: up the pitch is negative. */
const NUDGE: Partial<Record<Auction2Position, string>> = { CAM: '-42%', CDM: '42%', LW: '10%', RW: '10%' };

const shortName = (name: string) => (name.includes(' ') ? name.slice(name.lastIndexOf(' ') + 1) : name);

function Chip({ footballer, slot, lifted = false, picked = false }: { footballer: Auction2Footballer; slot: LineupSlot; lifted?: boolean; picked?: boolean }) {
  const penalty = slotPenalty(footballer, slot.slot, slot.line);
  const played = typeof footballer.rating === 'number' ? footballer.rating - penalty : null;
  const moved = penalty > 0 && Boolean(footballer.position);
  // Where else he plays: every position on his card that the slot tag above does not already name.
  const named: (Auction2Position | null | undefined)[] = moved ? [footballer.position, slot.slot] : [slot.slot];
  const others = [...new Set([footballer.position, ...(footballer.altPositions ?? [])])].filter((position): position is Auction2Position => Boolean(position) && !named.includes(position));
  return (
    <div className={`flex w-16 flex-col items-center ${lifted ? 'scale-110 drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]' : ''}`}>
      <div className="relative">
        <FootballerPhoto footballer={footballer} size={44} className={picked ? 'ring-4 ring-brand-yellow' : penalty > 0 ? 'ring-2 ring-brand-red' : 'ring-2 ring-white/90'} />
        {played !== null && <span className="absolute -bottom-1 -right-2"><RatingChip rating={played} size="sm" /></span>}
        {penalty > 0 && (
          <span className="absolute -right-2.5 -top-1.5 rounded-md bg-brand-red px-1 text-[9px] leading-4 text-white shadow" style={poppins}>−{penalty}</span>
        )}
        <span className="absolute -left-1.5 -top-1"><VersionMark version={footballer.version} /></span>
      </div>
      <span className="mt-1 w-full truncate rounded bg-black/55 px-1 text-center text-[10px] text-white" style={poppins}>{shortName(footballer.name)}</span>
      <span className={`mt-0.5 rounded px-1 text-[8px] uppercase leading-3 text-white ${penalty > 0 ? 'bg-brand-red/90' : 'bg-black/40'}`} style={poppins}>
        {moved ? `${footballer.position} → ${slot.slot}` : slot.slot}
      </span>
      {others.length > 0 && (
        <span className="mt-0.5 flex max-w-full flex-wrap justify-center gap-0.5" data-testid="lineup-alt-positions">
          {others.map((position) => (
            <span key={position} className="rounded border border-white/45 bg-black/25 px-1 text-[8px] uppercase leading-3 text-white/90" style={poppins}>{position}</span>
          ))}
        </span>
      )}
    </div>
  );
}

function Slot({ at, footballer, slot, disabled, picked, dragging, onTap, label }: {
  at: number;
  footballer: Auction2Footballer;
  slot: LineupSlot;
  disabled: boolean;
  picked: boolean;
  dragging: boolean;
  onTap: () => void;
  label: string;
}) {
  const { setNodeRef: dropRef, isOver } = useDroppable({ id: at, disabled });
  const { setNodeRef: dragRef, listeners, attributes } = useDraggable({ id: at, disabled });
  return (
    <div ref={dropRef} className="flex w-[19%] max-w-20 justify-center" style={{ transform: NUDGE[slot.slot] ? `translateY(${NUDGE[slot.slot]})` : undefined }}>
      <button
        ref={dragRef}
        type="button"
        {...listeners}
        {...attributes}
        onClick={onTap}
        disabled={disabled}
        aria-label={label}
        aria-pressed={picked}
        className={`touch-none rounded-xl p-0.5 outline-none transition focus-visible:ring-2 focus-visible:ring-brand-yellow ${disabled ? '' : 'cursor-grab active:cursor-grabbing'} ${isOver && !dragging ? 'bg-brand-yellow/30' : ''} ${dragging ? 'opacity-30' : ''}`}
      >
        <Chip footballer={footballer} slot={slot} picked={picked} />
      </button>
    </div>
  );
}

/**
 * The eleven on the pitch, to be moved around: drag a player onto another to swap them, or tap one and then
 * the other. Any shape, any player in any slot; a slot a player does not play costs him rating points, which
 * the chip shows before the choice is made.
 */
export function Auction2LineupEditor({ formation, order, disabled = false, onChange }: {
  formation: LineupFormation;
  /** One footballer per slot of the shape, goalkeeper first. */
  order: Auction2Footballer[];
  disabled?: boolean;
  onChange: (formation: LineupFormation, order: Auction2Footballer[]) => void;
}) {
  const { t } = useLocale();
  const [picked, setPicked] = useState<number | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const best = useMemo(() => arrangeLineup(order, formation), [order, formation]);
  const bestMoves = best.some((footballer, at) => footballer !== order[at]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }),
  );
  const slots = lineupSlots(formation);

  const swap = (a: number, b: number) => {
    if (a === b) return;
    const next = [...order];
    [next[a], next[b]] = [next[b], next[a]];
    onChange(formation, next);
  };
  const tap = (at: number) => {
    if (disabled) return;
    if (picked === null) setPicked(at);
    else {
      swap(picked, at);
      setPicked(null);
    }
  };
  const onDragStart = (event: DragStartEvent) => {
    setPicked(null);
    setDragged(Number(event.active.id));
  };
  const onDragEnd = (event: DragEndEvent) => {
    setDragged(null);
    if (event.over) swap(Number(event.active.id), Number(event.over.id));
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-center gap-1.5" role="radiogroup" aria-label={t('auction2.lineupFormation')}>
        {LINEUP_FORMATIONS.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={name === formation}
            disabled={disabled}
            onClick={() => { setPicked(null); if (name !== formation) onChange(name, arrangeLineup(order, name)); }}
            className={`rounded-full border px-2.5 py-1 text-[11px] tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow ${name === formation ? 'border-brand-yellow bg-brand-yellow text-black' : 'border-white/20 bg-black/30 text-white/80 hover:border-white/50'} ${disabled ? 'opacity-60' : ''}`}
            style={poppins}
          >
            {name}
          </button>
        ))}
        {/* Only when it would move someone: on a lineup that is already the best one the button did nothing. */}
        {bestMoves && <button
          type="button"
          disabled={disabled}
          onClick={() => { setPicked(null); onChange(formation, best); }}
          className={`flex items-center gap-1 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[11px] text-white/80 transition hover:border-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow ${disabled ? 'opacity-60' : ''}`}
          style={poppins}
        >
          <Wand2 className="size-3" aria-hidden="true" />
          {t('auction2.lineupBest')}
        </button>}
      </div>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragged(null)}>
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl shadow-inner" style={{ backgroundColor: '#2A8334' }} data-testid="lineup-pitch">
          <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(180deg, rgba(255,255,255,0.05) 0 12.5%, transparent 12.5% 25%)' }} />
          <div className="absolute inset-x-0 top-1/2 h-px bg-white/25" />
          <div className="absolute inset-x-[28%] bottom-0 h-[14%] border border-b-0 border-white/25" />
          <div className="absolute inset-x-[28%] top-0 h-[14%] border border-t-0 border-white/25" />
          <div className="absolute inset-0 flex flex-col justify-around py-[3%]">
            {ROWS.map((line) => (
              <div key={line} className="flex items-start justify-around px-[2%]">
                {slots.map((slot, at) => (slot.line !== line || !order[at] ? null : (
                  <Slot
                    key={at}
                    at={at}
                    footballer={order[at]}
                    slot={slot}
                    disabled={disabled}
                    picked={picked === at}
                    dragging={dragged === at}
                    onTap={() => tap(at)}
                    label={t('auction2.lineupSlot', { name: order[at].name, slot: slot.slot })}
                  />
                )))}
              </div>
            ))}
          </div>
        </div>
        <DragOverlay dropAnimation={null}>
          {dragged !== null && order[dragged] ? <Chip footballer={order[dragged]} slot={slots[dragged]} lifted /> : null}
        </DragOverlay>
      </DndContext>
      {!disabled && <p className="text-center text-[11px] text-white/60" style={poppins}>{t('auction2.lineupHint')}</p>}
    </div>
  );
}
