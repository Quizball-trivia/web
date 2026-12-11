'use client';

/**
 * The prototype's side panel: your items (celebration, ball, tifo, kit) changing the stage live — items you own in the
 * Season 3 locker are marked — and the stage's quality tier with a frame-rate readout.
 */

import type { ReactNode } from 'react';
import { Gauge, Play, RotateCcw, X } from 'lucide-react';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { BALL_ITEMS, CELEBRATION_ITEMS, RARITY_COLOR, TIFO_ITEMS, useLocker, type CosmeticItem, type CosmeticKind } from '@/features/play-redesign/helplines/locker';
import { ballImage, type BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { MATCHDAY_MIX } from '@/features/zone-match/zoneMatch.tifos';
import { useFpsReading, type FpsMeter, type StageTier, type StageTierChoice } from '@/features/stage/stageTier';
import { cn } from '@/lib/utils';
import { TTT_LOOKS } from './ttt3d.fixtures';
import { useLocale } from '@/contexts/LocaleContext';
import { CARD_ANIMATIONS, CARD_ANIMATION_NAME_KEY } from '@/features/card-animations/catalog';
import { DEFAULT_CELEBRATIONS, TRICK_OF } from '@/features/locker-games/shuffle';

export interface TttItems {
  celebration: string;
  ball: BallStyle;
  tifo: string;
  look: string;
}

/**
 * What you have bought (owner 12-08): none of a kind plays the default set; otherwise each game picks at random from
 * these — the win's celebration, the tifo, and the claim kicks (card animations that have a kick).
 */
export interface TttOwned {
  celebrations: string[];
  tifos: string[];
  cards: string[];
  balls: string[];
}

/** This game's picks, shown under each kind. */
export interface TttPicks {
  celebration: string;
  tifo: string | null;
  kicks: string;
  ball: string;
}

const TIFOS = TIFO_ITEMS.filter((t) => t.id !== MATCHDAY_MIX);
const SOLD_CELEBRATIONS = CELEBRATION_ITEMS.filter((c) => !(DEFAULT_CELEBRATIONS as readonly string[]).includes(c.id));
const SOLD_CARDS = CARD_ANIMATIONS.filter((c) => c.rarity !== 'free');
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/** A bought-or-not chip (several can be on). */
function OwnChip({ label, on, onToggle, note, dot }: { label: string; on: boolean; onToggle: () => void; note?: string; dot?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      className={cn('flex min-w-0 items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs font-semibold transition-colors', on ? 'border-brand-yellow bg-brand-yellow/15 text-white' : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10')}
    >
      {dot && <span className="block size-2 shrink-0 rounded-full" style={{ background: dot }} />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {note && <span className="shrink-0 text-[9px] font-bold uppercase text-white/45">{note}</span>}
    </button>
  );
}

/** The game's pick for a kind, and whether it comes from the default set. */
function PickLine({ text, fromDefaults }: { text: string; fromDefaults: boolean }) {
  return (
    <p className="text-[11px] font-semibold text-white/75">
      This game: <span className="font-extrabold text-white">{text}</span>
      <span className="text-white/50">{fromDefaults ? ' · default set (nothing bought)' : ' · random from what you bought'}</span>
    </p>
  );
}
const CHOICES: StageTierChoice[] = ['auto', 'high', 'medium', 'low', '2d'];

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-extrabold uppercase tracking-wide text-brand-slate-light">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function ItemButton({ item, active, owned, onPick, art }: { item: CosmeticItem; active: boolean; owned: boolean; onPick: () => void; art?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className={cn('flex min-w-0 items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs font-semibold text-white transition-colors', active ? 'border-white bg-white/15' : 'border-white/10 bg-white/5 hover:bg-white/10')}
    >
      {art ?? <span className="block size-2 shrink-0 rounded-full" style={{ background: RARITY_COLOR[item.rarity] }} />}
      <span className="min-w-0 flex-1 truncate">{item.name}</span>
      {owned && <span className="shrink-0 rounded bg-brand-green/80 px-1 text-[9px] font-black uppercase">own</span>}
    </button>
  );
}

/** Its own leaf: the readout re-renders twice a second, nothing else does. */
export function QualityReadout({ tier, choice, meter, stepped, dpr }: { tier: StageTier | null; choice: StageTierChoice; meter: FpsMeter | null; stepped: number; dpr: number }) {
  const reading = useFpsReading(meter);
  return (
    <span className="tabular-nums" data-ttt-fps={reading.page} data-ttt-drawn={reading.drawn} data-ttt-frame-ms={reading.frameMs} data-ttt-tier={tier ?? ''}>
      {(tier ?? '…').toUpperCase()}
      {choice === 'auto' ? ' (auto)' : ''} · {reading.page} fps{tier !== '2d' ? ` · 3D ${reading.drawn}/s · ${reading.frameMs} ms` : ''}
      {stepped > 0 ? ` · stepped ×${stepped}` : ''} · dpr {dpr.toFixed(2)}
    </span>
  );
}

export function Ttt3DLockerPanel({
  items,
  onItems,
  choice,
  onChoice,
  tier,
  meter,
  stepped,
  dpr,
  onPlayCelebration,
  onReplayEntrance,
  onClose,
  phone,
  owned,
  onOwned,
  picks,
}: {
  /** The shuffle lab: what you bought replaces the single picks for celebration and tifo. */
  owned?: TttOwned;
  onOwned?: (next: TttOwned) => void;
  picks?: TttPicks;
  items: TttItems;
  onItems: (next: TttItems) => void;
  choice: StageTierChoice;
  onChoice: (c: StageTierChoice) => void;
  tier: StageTier | null;
  meter: FpsMeter | null;
  stepped: number;
  dpr: number;
  onPlayCelebration: () => void;
  onReplayEntrance: () => void;
  onClose: () => void;
  phone: boolean;
}) {
  const locker = useLocker();
  const { t } = useLocale();
  const owns = (kind: CosmeticKind, id: string) => locker.owns(kind, id);
  const shuffle = owned && onOwned ? { owned, onOwned } : null;
  return (
    <aside
      className={cn(
        'absolute z-30 flex flex-col gap-4 overflow-y-auto border-white/10 bg-surface-page/92 p-4 font-poppins shadow-[0_0_40px_rgba(0,0,0,0.5)] backdrop-blur-md',
        phone ? 'inset-x-0 bottom-0 max-h-[62dvh] rounded-t-3xl border-t' : 'bottom-0 right-0 top-0 w-[320px] border-l',
      )}
      aria-label="Your items and quality"
      data-ttt-panel
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black uppercase text-white">Your locker in 3D</h2>
        <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>

      <Section title="Quality">
        <div className="grid grid-cols-5 gap-1" role="radiogroup" aria-label="Quality tier">
          {CHOICES.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={choice === c} onClick={() => onChoice(c)} className={cn('rounded-lg py-1.5 text-[11px] font-extrabold uppercase', choice === c ? 'bg-brand-blue text-white' : 'bg-white/10 text-white/80 hover:bg-white/15')}>
              {c}
            </button>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/80">
          <Gauge className="size-3.5 shrink-0" />
          <QualityReadout tier={tier} choice={choice} meter={meter} stepped={stepped} dpr={dpr} />
        </p>
      </Section>

      {!shuffle && (
        <>
      <Section
        title="Celebration"
        action={
          <button type="button" onClick={onPlayCelebration} className="flex items-center gap-1 rounded-full bg-brand-green px-2.5 py-1 text-[11px] font-extrabold uppercase text-white">
            <Play className="size-3" /> Play it
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-1.5">
          {CELEBRATION_ITEMS.map((item) => (
            <ItemButton key={item.id} item={item} active={items.celebration === item.id} owned={owns('celebration', item.id)} onPick={() => onItems({ ...items, celebration: item.id })} />
          ))}
        </div>
      </Section>

        </>
      )}

      {shuffle && picks && (
        <>
          <Section
            title="Celebrations you bought"
            action={
              <button type="button" onClick={onPlayCelebration} className="flex items-center gap-1 rounded-full bg-brand-green px-2.5 py-1 text-[11px] font-extrabold uppercase text-white">
                <Play className="size-3" /> Play it
              </button>
            }
          >
            <PickLine text={CELEBRATION_ITEMS.find((c) => c.id === picks.celebration)?.name ?? picks.celebration} fromDefaults={shuffle.owned.celebrations.length === 0} />
            <div className="grid grid-cols-2 gap-1.5">
              {SOLD_CELEBRATIONS.map((item) => (
                <OwnChip key={item.id} label={item.name} dot={RARITY_COLOR[item.rarity]} on={shuffle.owned.celebrations.includes(item.id)} onToggle={() => shuffle.onOwned({ ...shuffle.owned, celebrations: toggle(shuffle.owned.celebrations, item.id) })} />
              ))}
            </div>
          </Section>
          <Section title="Card animations you bought (your kicks)">
            <PickLine text={picks.kicks} fromDefaults={!shuffle.owned.cards.some((id) => TRICK_OF[id])} />
            <div className="grid grid-cols-2 gap-1.5">
              {SOLD_CARDS.map((card) => (
                <OwnChip key={card.id} label={t(CARD_ANIMATION_NAME_KEY[card.id])} note={TRICK_OF[card.id] ? undefined : 'card only'} on={shuffle.owned.cards.includes(card.id)} onToggle={() => shuffle.onOwned({ ...shuffle.owned, cards: toggle(shuffle.owned.cards, card.id) })} />
              ))}
            </div>
          </Section>
          <Section
            title="Tifos you bought"
            action={
              <button type="button" onClick={onReplayEntrance} className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-extrabold uppercase text-white">
                <RotateCcw className="size-3" /> Walk-on
              </button>
            }
          >
            <PickLine text={TIFO_ITEMS.find((x) => x.id === picks.tifo)?.name ?? 'Matchday Mix'} fromDefaults={shuffle.owned.tifos.length === 0} />
            <div className="grid grid-cols-2 gap-1.5">
              {TIFOS.map((item) => (
                <OwnChip key={item.id} label={item.name} dot={RARITY_COLOR[item.rarity]} on={shuffle.owned.tifos.includes(item.id)} onToggle={() => shuffle.onOwned({ ...shuffle.owned, tifos: toggle(shuffle.owned.tifos, item.id) })} />
              ))}
            </div>
          </Section>
        </>
      )}

      {shuffle && picks && (
        <Section title="Balls you bought (land in your squares)">
          <PickLine text={BALL_ITEMS.find((b) => b.id === picks.ball)?.name ?? picks.ball} fromDefaults={shuffle.owned.balls.length === 0} />
          <div className="grid grid-cols-2 gap-1.5">
            {BALL_ITEMS.filter((b) => b.rarity !== 'free').map((item) => (
              <OwnChip key={item.id} label={item.name} dot={RARITY_COLOR[item.rarity]} on={shuffle.owned.balls.includes(item.id)} onToggle={() => shuffle.onOwned({ ...shuffle.owned, balls: toggle(shuffle.owned.balls, item.id) })} />
            ))}
          </div>
        </Section>
      )}

      {!shuffle && <Section title="Ball (lands in your squares)">
        <div className="grid grid-cols-2 gap-1.5">
          {BALL_ITEMS.map((item) => (
            <ItemButton
              key={item.id}
              item={item}
              active={items.ball === item.id}
              owned={owns('ball', item.id)}
              onPick={() => onItems({ ...items, ball: item.id })}
              // eslint-disable-next-line @next/next/no-img-element -- tiny local art
              art={<img src={ballImage(item.id)} alt="" className="size-5 shrink-0" />}
            />
          ))}
        </div>
      </Section>}

      {!shuffle && (
        <>
      <Section
        title="Tifo (walk-on and your win)"
        action={
          <button type="button" onClick={onReplayEntrance} className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-extrabold uppercase text-white">
            <RotateCcw className="size-3" /> Walk-on
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-1.5">
          {TIFOS.map((item) => (
            <ItemButton key={item.id} item={item} active={items.tifo === item.id} owned={owns('tifo', item.id)} onPick={() => onItems({ ...items, tifo: item.id })} />
          ))}
        </div>
      </Section>

        </>
      )}

      <Section title="Kit (your figure and your stands)">
        <div className="grid grid-cols-3 gap-1.5">
          {TTT_LOOKS.map((l) => (
            <button key={l.id} type="button" aria-pressed={items.look === l.id} onClick={() => onItems({ ...items, look: l.id })} className={cn('flex flex-col items-center gap-1 rounded-lg border p-1.5 text-[10px] font-semibold text-white', items.look === l.id ? 'border-white bg-white/15' : 'border-white/10 bg-white/5 hover:bg-white/10')}>
              <AvatarDisplay customization={l.look} size="sm" className="size-10" />
              <span className="truncate">{l.name}</span>
            </button>
          ))}
        </div>
      </Section>
    </aside>
  );
}
