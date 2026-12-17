'use client';

/**
 * Dev: every game of /dev/five on its 3D stage, with the tools to set off each of its moves by hand — a shot at any
 * point of the game's set (in, big, off it, the finisher), the stage's moments and the callouts — for either seat.
 */

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, ChevronLeft, ChevronRight, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import type { LabItems, LabShooter, LabTarget, StageLabSink } from '@/features/stage/lab/stageLab';
import { KICK_KINDS, type KickKind } from '@/features/stage/kicks';
import { devPicks, useDevPicks, type DevPicks } from '@/features/stage/myLoadout';
import { BALLS, CELEBRATIONS, ENTRANCES } from '@/features/locker-games/items';
import type { CosmeticItem } from '@/features/play-redesign/helplines/locker';
import { StageLabContext } from '@/features/stage/lab/stageLab';
import type { CalloutWord } from '@/features/stage/set/Callout';
import type { ShowHitKind } from '@/features/stage/set/show';
import type { StageCue } from '@/features/stage/stageCue';
import type { StageTierChoice } from '@/features/stage/stageTier';
import { KICK_LAND_MS } from '@/features/stage/stageTiming';
import { cn } from '@/lib/utils';
import { FIVE_GAMES, FiveGame, labOptions } from './fiveGames';
import { labTargets } from './labTargets';

const PAGES = ['shots', 'moments', 'setup'] as const;
const TIERS: StageTierChoice[] = ['auto', 'high', 'medium', 'low', '2d'];
const CHIP = 'h-8 rounded-full bg-white/10 px-2.5 text-[11px] font-bold text-white hover:bg-white/20 disabled:opacity-35 disabled:hover:bg-white/10';
const ON = 'bg-brand-yellow text-black hover:bg-brand-yellow';
const SHOTS: Array<{ kind: ShowHitKind; label: string }> = [{ kind: 'in', label: 'Hit' }, { kind: 'big', label: 'Big hit' }, { kind: 'off', label: 'Off it' }, { kind: 'win', label: 'Finisher' }];

export function GameLab() {
  const q = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const { locale } = useLocale();
  const game = FIVE_GAMES.some((g) => g.id === q.get('game')) ? q.get('game')! : 'darts';
  const auto = q.get('auto') === '1';
  const tier = (TIERS.includes(q.get('tier') as StageTierChoice) ? q.get('tier') : 'auto') as StageTierChoice;
  const lang = q.get('lang') ?? locale;
  const [run, setRun] = useState(0);
  const go = useCallback((change: Record<string, string | null>) => {
    const next = new URLSearchParams(q.toString());
    for (const [k, v] of Object.entries(change)) if (v === null) next.delete(k); else next.set(k, v);
    router.replace(`${path}?${next}`);
  }, [q, router, path]);

  const [stage, setStage] = useState<{ cue: StageCue; seats: number } | null>(null);
  const [shooter, setShooter] = useState<LabShooter | null>(null);
  const [rival, setRival] = useState<LabItems>({});
  const sink = useMemo<StageLabSink>(() => ({
    rival,
    stage: (cue, seats) => { const mine = { cue, seats }; setStage(mine); return () => setStage((cur) => (cur === mine ? null : cur)); },
    shooter: (s) => { setShooter(s); return () => setShooter((cur) => (cur === s ? null : cur)); },
  }), [rival]);

  return (
    <StageLabContext.Provider value={sink}>
      <div key={`${game}-${auto}-${tier}-${run}`} className="contents">
        <FiveGame game={game} demo={auto ? '1' : null} tier={tier} locale={lang} />
      </div>
      <Tools game={game} auto={auto} tier={tier} stage={stage} shooter={shooter} go={go} restart={() => setRun((r) => r + 1)} rival={rival} setRival={setRival} />
    </StageLabContext.Provider>
  );
}

function Tools({ game, auto, tier, stage, shooter, go, restart, rival, setRival }: { game: string; auto: boolean; tier: StageTierChoice; stage: { cue: StageCue; seats: number } | null; shooter: LabShooter | null; go: (c: Record<string, string | null>) => void; restart: () => void; rival: LabItems; setRival: (items: LabItems) => void }) {
  const [open, setOpen] = useState(true);
  const [right, setRight] = useState(false);
  const [page, setPage] = useState<(typeof PAGES)[number]>('shots');
  const [seat, setSeat] = useState(0);
  const [aim, setAim] = useState(0);
  const index = FIVE_GAMES.findIndex((g) => g.id === game);
  const options = labOptions(game);
  const pick = (step: number) => go({ game: FIVE_GAMES[(index + step + FIVE_GAMES.length) % FIVE_GAMES.length].id });
  const targets: readonly LabTarget[] = shooter?.targets ?? labTargets(game);
  const target = targets[Math.min(aim, targets.length - 1)];
  const seats = stage?.seats ?? 0;
  const who = Math.min(seat, Math.max(0, seats - 1));
  const cue = stage?.cue;
  const tone: CalloutWord['tone'] = who === 0 ? 'you' : 'rival';
  const [kick, setKick] = useState<KickKind | null>(null);
  const shoot = (kind: ShowHitKind, at: LabTarget = target, by = who) => shooter?.shoot(by, at, kind, kick ?? undefined);
  const mine = useDevPicks();
  const items: LabItems = who === 0 ? { ball: mine.ball, celebration: mine.celebration, tifo: mine.tifo } : rival;
  const setItem = (slot: keyof LabItems, id: string) => (who === 0 ? devPicks.set({ [slot]: id || undefined } as DevPicks) : setRival({ ...rival, [slot]: id || undefined }));
  // A rally belongs to the stage it started on: a new game, a restart or leaving drops what is left of it.
  const rallyTimers = useRef<number[]>([]);
  const stopRally = () => { rallyTimers.current.forEach((id) => window.clearTimeout(id)); rallyTimers.current = []; };
  useEffect(() => () => { rallyTimers.current.forEach((id) => window.clearTimeout(id)); rallyTimers.current = []; }, [shooter]);
  const rally = () => {
    if (!shooter) return;
    const plays: Array<[number, ShowHitKind]> = [[0, 'in'], [1, 'in'], [0, 'off'], [1, 'big'], [0, 'big'], [1, 'off'], [0, 'win']];
    // One seat kicks again only after its last ball has landed (a full kick takes KICK_LAND_MS).
    const gap = seats < 2 ? KICK_LAND_MS + 300 : 1_700;
    stopRally();
    rallyTimers.current = plays.map(([by, kind], i) => window.setTimeout(() => shooter.shoot(Math.min(by, seats - 1), targets[(i * 3 + 1) % targets.length], kind, kick ?? undefined), i * gap));
  };
  const [, redraw] = useState(0);
  const holding = cue?.props.get(who) === 'trophy';

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={cn('fixed z-[70] max-sm:bottom-3 sm:top-3 flex h-10 items-center gap-2 rounded-full bg-black/80 px-4 text-xs font-bold text-white shadow-lg backdrop-blur', right ? 'right-3' : 'left-3')}>
        <SlidersHorizontal className="size-4" /> Lab tools
      </button>
    );
  }
  return (
    <div className={cn('fixed z-[70] max-sm:bottom-3 sm:top-3 flex max-h-[calc(100dvh-24px)] max-sm:max-h-[45dvh] w-[316px] max-w-[calc(100vw-24px)] flex-col gap-2 overflow-y-auto rounded-2xl bg-black/80 p-2.5 text-white shadow-2xl backdrop-blur', right ? 'right-3' : 'left-3')}>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Previous game" onClick={() => pick(-1)} className={cn(CHIP, 'px-2')}><ChevronLeft className="size-4" /></button>
        <select value={game} onChange={(e) => go({ game: e.target.value })} className="h-8 min-w-0 flex-1 rounded-full bg-white/10 px-2 text-xs font-bold text-white">
          {FIVE_GAMES.map((g) => <option key={g.id} value={g.id} className="text-black">{g.name}</option>)}
        </select>
        <button type="button" aria-label="Next game" onClick={() => pick(1)} className={cn(CHIP, 'px-2')}><ChevronRight className="size-4" /></button>
        <button type="button" aria-label="Move the tools to the other side" onClick={() => setRight(!right)} className={cn(CHIP, 'px-2')}><ArrowLeftRight className="size-4" /></button>
        <button type="button" aria-label="Hide tools" onClick={() => setOpen(false)} className={cn(CHIP, 'px-2')}><X className="size-4" /></button>
      </div>
      <div className="flex items-center gap-1">
        {PAGES.map((p) => <button key={p} type="button" onClick={() => setPage(p)} className={cn(CHIP, 'capitalize', page === p && ON)}>{p}</button>)}
        <span className="mx-1 h-5 w-px bg-white/20" />
        <button type="button" disabled={!stage} onClick={() => setSeat(0)} className={cn(CHIP, stage && who === 0 && 'bg-brand-green hover:bg-brand-green')}>You</button>
        <button type="button" disabled={seats < 2} onClick={() => setSeat(1)} className={cn(CHIP, stage && who === 1 && 'bg-brand-cyan text-black hover:bg-brand-cyan')}>Rival</button>
      </div>

      {page === 'setup' && (
        <>
          <Row label="Game">
            {options.auto && <button type="button" onClick={() => go({ auto: auto ? null : '1' })} className={cn(CHIP, auto && ON)}>{auto ? 'Plays itself' : 'You play'}</button>}
            <button type="button" onClick={restart} className={cn(CHIP, 'inline-flex items-center gap-1')}><RotateCcw className="size-3" /> Restart</button>
          </Row>
          {options.tier && (
            <Row label="Quality">
              {TIERS.map((t) => <button key={t} type="button" onClick={() => go({ tier: t === 'auto' ? null : t })} className={cn(CHIP, tier === t && ON)}>{t}</button>)}
            </Row>
          )}
          <Row label={who === 0 ? 'Your items (this browser; blank = equipped)' : 'Rival items (blank = their own)'}>
            <ItemPick label="Ball" value={items.ball} list={BALLS} onPick={(id) => setItem('ball', id)} />
            <ItemPick label="Celebration" value={items.celebration} list={CELEBRATIONS} onPick={(id) => setItem('celebration', id)} />
            <ItemPick label="Tifo" value={items.tifo} list={ENTRANCES} onPick={(id) => setItem('tifo', id)} />
          </Row>
        </>
      )}
      {page !== 'setup' && !stage && <p className="text-[11px] text-white/60">Waiting for the stage… (press the game&apos;s Start first, if it has one; some screens have no 3D stage)</p>}
      {page === 'shots' && stage && (
        shooter ? (
          <>
            <Row label="Aim">
              {targets.map((t, i) => <button key={t.label} type="button" onClick={() => setAim(i)} className={cn(CHIP, target === t && ON)}>{t.label}</button>)}
            </Row>
            <Row label="Style (big hit, finisher, wall)">
              <button type="button" onClick={() => setKick(null)} className={cn(CHIP, kick === null && ON)}>Mixed</button>
              {KICK_KINDS.map((k) => <button key={k} type="button" onClick={() => setKick(k)} className={cn(CHIP, 'capitalize', kick === k && ON)}>{k}</button>)}
            </Row>
            <Row label="Shoot">
              {SHOTS.map((s) => <button key={s.kind} type="button" onClick={() => shoot(s.kind)} className={CHIP}>{s.label}</button>)}
              <button type="button" onClick={rally} className={CHIP}>Rally ×7</button>
            </Row>
          </>
        ) : <p className="text-[11px] text-white/60">No show set on screen (it needs two seats and the set view). Moments still play.</p>
      )}
      {page === 'moments' && stage && (
        <>
          <Row label="Moments">
            <button type="button" onClick={() => cue?.onIntro()} className={CHIP}>Walk-on</button>
            <button type="button" onClick={() => cue?.onTurn(who)} className={CHIP}>Their turn</button>
            <button type="button" onClick={() => cue?.onTurn(null)} className={CHIP}>No turn</button>
            <button type="button" onClick={() => cue?.onCorrect(who)} className={CHIP}>Correct</button>
            <button type="button" onClick={() => cue?.onMiss(who)} className={CHIP}>Miss</button>
            <button type="button" onClick={() => cue?.onScore(who)} className={CHIP}>Score</button>
            <button type="button" onClick={() => cue?.onCelebrate(who)} className={CHIP}>Celebrate</button>
            <button type="button" onClick={() => cue?.onWin(who)} className={CHIP}>Wins</button>
            <button type="button" onClick={() => cue?.onWin(null)} className={CHIP}>Draw</button>
            <button type="button" onClick={() => { cue?.setProp(who, holding ? null : 'trophy'); redraw((n) => n + 1); }} className={cn(CHIP, holding && ON)}>Trophy</button>
            <button type="button" onClick={() => { stopRally(); cue?.onReset(); }} className={CHIP}>Reset</button>
          </Row>
          {shooter?.say && (
            <Row label="Callout">
              {['+10', '180!', 'Bust', 'Checkout!'].map((w) => <button key={w} type="button" onClick={() => shooter.say?.(w, tone)} className={CHIP}>{w}</button>)}
              <button type="button" onClick={() => shooter.say?.('Champion!', 'gold')} className={CHIP}>Champion!</button>
            </Row>
          )}
        </>
      )}
    </div>
  );
}

function ItemPick({ label, value, list, onPick }: { label: string; value: string | undefined; list: readonly CosmeticItem[]; onPick: (id: string) => void }) {
  return (
    <label className="flex w-full items-center gap-2 text-[11px] font-bold">
      <span className="w-20 text-white/60">{label}</span>
      <select value={value ?? ''} onChange={(e) => onPick(e.target.value)} className="h-8 min-w-0 flex-1 rounded-full bg-white/10 px-2 text-white">
        <option value="" className="text-black">—</option>
        {list.map((i) => <option key={i.id} value={i.id} className="text-black">{i.name}</option>)}
      </select>
    </label>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-white/50">{label}</p>
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  );
}
