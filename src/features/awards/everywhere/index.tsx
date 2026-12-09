'use client';

/**
 * Frames on every screen (/dev/awards?tab=everywhere&frame=…): pick any frame and see it at once on each surface that
 * draws a card frame: the showdown (wide and phone), the profile card, a leaderboard row, an in-game seat, a friends
 * row, the locker tile and the unlock card. Invented player and content only.
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, Lock, Play as PlayIcon } from 'lucide-react';
import { FixedLocaleProvider } from '@/contexts/LocaleContext';
import { FRAME_WINDOW } from '@/features/awards/art/completion';
import { HonourCard } from '@/features/awards/card/HonourCard';
import { tierLabel } from '@/features/flair/catalog';
import { ShowdownV2 } from '@/features/showdown/ShowdownV2';
import { MARKS_IN_WINDOW, type ShowdownLoadout } from '@/features/showdown/loadout';
import { RarityDot } from '@/features/store/rarity';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { ClothFrameFace, unlockCard } from '../ceremony/faces';
import { useYou, type You } from '../ceremony/figure';
import { COMPLETION_ART } from '../profile/completion';
import { DEFAULT_FRAME, FRAME_CHOICES, FrameArt, FramedYou, GROUP_NAME, awardOf, choiceById, clothArt, clothOf, isB, rarityOf, refOf, sourceOf, type FrameChoice, type FrameGroup } from '../moments/frames';
import { MomentPlayer, type Play } from '../moments/player';
import { Scaled } from '../moments/scaled';

const OPP_LOOK = { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_short_twists' } as AvatarCustomization;
const OTHERS = [
  { nick: 'ZORVIK_11', look: OPP_LOOK, frame: 'tier:GOAT', rp: 9410 },
  { nick: 'LUMA_77', look: { skin: 'skin_female_light', jersey: 'jersey_blue', hair: 'hair_long_straight' } as AvatarCustomization, frame: 'tier:World-Class', rp: 6120 },
];
const RP = 2840;
const GROUPS: FrameGroup[] = ['cloth', 'tier', 'results', 'wl', 'road', 'store'];

/** The showdown's side for this frame (as the showdown lab builds it: the frame worn, cloth frames as an override). */
function loadoutOf(c: FrameChoice, nick: string): ShowdownLoadout {
  const cloth = clothOf(c);
  const a = !!cloth && !isB(c);
  return {
    frame: refOf(c, nick),
    frameOverride: cloth ? clothArt(c, { backdrop: !a }) : undefined,
    frameId: cloth ?? undefined,
    sceneWindow: a ? FRAME_WINDOW[COMPLETION_ART[cloth]] : undefined,
    marksInWindow: a && MARKS_IN_WINDOW.has(cloth),
    stadium: 'floodlit',
    night: true,
    stance: 'crossed',
    badgeCount: 48,
  };
}

export function EverywhereTab() {
  const q = useSearchParams();
  const [id, setId] = useState(() => choiceById(q.get('frame'))?.id ?? DEFAULT_FRAME);
  const [variant, setVariant] = useState<'a' | 'b'>(() => (q.get('variant') === 'b' ? 'b' : 'a'));
  const [play, setPlay] = useState<{ n: number; play: Play } | null>(null);
  const you = useYou();
  const base = choiceById(id)!;
  const c = useMemo(() => (base.group === 'cloth' ? { ...base, variant } : base), [base, variant]);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'everywhere');
    url.searchParams.set('frame', id);
    if (base.group === 'cloth' && variant === 'b') url.searchParams.set('variant', 'b');
    else url.searchParams.delete('variant');
    window.history.replaceState(null, '', url);
  }, [id, variant, base.group]);
  const pickPair = useCallback((frame: string, v: 'a' | 'b') => {
    setId(frame);
    setVariant(v);
  }, []);
  const unlock = useMemo(
    () => unlockCard({ key: `frame:${c.id}`, name: c.name, slot: 'frame', rarity: rarityOf(c), how: sourceOf(c).how, kicker: `New frame · ${c.name}`, face: <UnlockFace c={c} you={you} /> }),
    [c, you],
  );
  const playUnlock = () => setPlay({ n: Date.now(), play: { kind: 'queue', queue: [unlock] } });
  const close = useCallback(() => setPlay(null), []);

  return (
    <FixedLocaleProvider locale="en">
      <div className="mx-auto max-w-[1180px] px-4 pb-16 pt-4 md:px-6" data-everywhere={c.id}>
        <Picker value={id} onPick={setId} you={you} variant={variant} />
        <ClothPairs value={c} onPick={pickPair} you={you} />
        <Header c={c} you={you} onPlay={playUnlock} variant={variant} onVariant={setVariant} />
        <div className="mt-6 space-y-6">
          <Surface title="Showdown · wide" where="Before every match against another player, on tablets and desktops (design A, your half)">
            <Scaled w={1280} h={720} maxH={560}>
              <ShowdownFor c={c} you={you} vertical={false} />
            </Scaled>
          </Surface>
          <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
            <Surface title="Showdown · phone" where="The same VS intro on a phone, 390 × 844">
              <Scaled w={390} h={844} maxH={600} className="rounded-[28px] border border-white/15">
                <ShowdownFor c={c} you={you} vertical />
              </Scaled>
            </Surface>
            <div className="grid content-start gap-6 sm:grid-cols-2">
              <Surface title="Profile card" where="Top of your profile, and what others see when they open it">
                <ProfileCard c={c} you={you} />
              </Surface>
              <Surface title="Unlock card" where="The shared unlock moment the day you get it (tap Play)">
                <UnlockPreview c={c} you={you} onPlay={playUnlock} />
              </Surface>
              <Surface title="Leaderboard row" where="Every leaderboard: game ranks, season races, friends board">
                <Leaderboard c={c} you={you} />
              </Surface>
              <Surface title="In-game seat" where="The match HUD at the top of every 1v1 game">
                <Seat c={c} you={you} />
              </Surface>
              <Surface title="Friends · search row" where="Friends list, search results and challenge invites">
                <FriendRow c={c} you={you} />
              </Surface>
              <Surface title="Locker · store tile" where="Locker frame picker (owned) and the store (locked: how to get it)">
                <LockerTiles c={c} you={you} />
              </Surface>
            </div>
          </div>
        </div>
      </div>
      {play && <MomentPlayer key={play.n} play={play.play} onClose={close} />}
    </FixedLocaleProvider>
  );
}

/* ── picker and header ───────────────────────────────────────────────── */

function Picker({ value, onPick, you, variant }: { value: string; onPick: (id: string) => void; you: You; variant: 'a' | 'b' }) {
  return (
    <div className="space-y-2" data-frame-picker>
      {GROUPS.map((g) => (
        <div key={g}>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">{GROUP_NAME[g]}</p>
          <div className="-mx-1 flex gap-0.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
            {FRAME_CHOICES.filter((c) => c.group === g).map((c) => (
              <button key={c.id} type="button" onClick={() => onPick(c.id)} aria-pressed={c.id === value} title={c.name}
                className={cn('flex shrink-0 flex-col items-center gap-1 rounded-[10px] p-1 transition-colors', c.id === value ? 'bg-white/[0.14]' : 'hover:bg-white/[0.06]')}
                style={c.id === value ? { boxShadow: 'inset 0 0 0 1.5px #FFE500' } : undefined} data-frame-choice={c.id}>
                <span className="relative block aspect-[200/320] w-[36px]"><FrameArt c={c.group === 'cloth' ? { ...c, variant } : c} nick={you.nick} /></span>
                <span className="w-[56px] truncate text-center text-[8.5px] font-bold uppercase leading-none text-white/60">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The six cloth frames, A (current) next to B (bolder), to pick per frame. */
function ClothPairs({ value, onPick, you }: { value: FrameChoice; onPick: (id: string, v: 'a' | 'b') => void; you: You }) {
  return (
    <section className="mt-3 rounded-[16px] bg-white/[0.035] p-3" data-cloth-pairs>
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Cloth frames · A current vs B bolder (pick per frame)</p>
      <div className="-mx-1 mt-2 flex gap-3 overflow-x-auto px-1 pb-1">
        {FRAME_CHOICES.filter((f) => f.group === 'cloth').map((f) => (
          <div key={f.id} className="shrink-0">
            <p className="mb-1 text-center text-[9.5px] font-extrabold uppercase text-white/70">{f.name}</p>
            <div className="flex gap-1">
              {(['a', 'b'] as const).map((v) => {
                const on = value.id === f.id && (value.variant ?? 'a') === v;
                return (
                  <button key={v} type="button" onClick={() => onPick(f.id, v)} aria-pressed={on} aria-label={`${f.name} ${v.toUpperCase()}`}
                    className={cn('flex flex-col items-center gap-0.5 rounded-[8px] p-1', on ? 'bg-white/[0.14]' : 'hover:bg-white/[0.06]')}
                    style={on ? { boxShadow: 'inset 0 0 0 1.5px #FFE500' } : undefined} data-cloth-pair={`${f.id}:${v}`}>
                    <FramedYou c={{ ...f, variant: v }} look={you.look} nick={you.nick} width={44} />
                    <span className="text-[9px] font-black text-white/60">{v.toUpperCase()}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Header({ c, you, onPlay, variant, onVariant }: { c: FrameChoice; you: You; onPlay: () => void; variant: 'a' | 'b'; onVariant: (v: 'a' | 'b') => void }) {
  const src = sourceOf(c);
  const award = awardOf(c);
  return (
    <section className="mt-4 flex items-center gap-4 rounded-[16px] bg-white/[0.05] p-4" data-frame-header={c.group}>
      <FramedYou c={c} look={you.look} nick={you.nick} width={84} />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">{GROUP_NAME[c.group]}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <h1 className="text-[20px] font-extrabold uppercase leading-tight">{c.name} frame</h1>
          {c.group === 'cloth' && (
            <span className="inline-flex rounded-full bg-white/10 p-0.5" role="group" aria-label="Variant" data-variant-toggle>
              {(['a', 'b'] as const).map((v) => (
                <button key={v} type="button" onClick={() => onVariant(v)} aria-pressed={variant === v} className={cn('rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase', variant === v ? 'bg-white text-[#0E1B3D]' : 'text-white/70')} data-variant={v}>
                  {v === 'a' ? 'A · current' : 'B · bolder'}
                </button>
              ))}
            </span>
          )}
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-bold text-[#F1CB70]">
          <RarityDot rarity={rarityOf(c)} inline />
          {src.how}
        </p>
        {src.lines.map((l) => <p key={l} className="mt-0.5 text-[12px] leading-snug text-white/60">{l}</p>)}
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button type="button" onClick={onPlay} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-yellow px-4 text-[11px] font-bold uppercase tracking-wide text-[#0E1B3D]" data-play-frame-unlock>
            <PlayIcon className="size-3.5" strokeWidth={2.5} /> Play unlock
          </button>
          {award?.when === 'season' && <a href="?tab=rewards" className="inline-flex h-9 items-center rounded-full bg-white/10 px-4 text-[11px] font-bold uppercase tracking-wide hover:bg-white/15">All season rewards</a>}
        </div>
      </div>
    </section>
  );
}

function Surface({ title, where, children }: { title: string; where: string; children: ReactNode }) {
  return (
    <section className="min-w-0" data-surface={title}>
      <h2 className="text-[12px] font-extrabold uppercase tracking-[0.12em]">{title}</h2>
      <p className="mb-2 mt-0.5 text-[11px] leading-snug text-white/50">{where}</p>
      {children}
    </section>
  );
}

/* ── surfaces ────────────────────────────────────────────────────────── */

const noop = () => undefined;

function ShowdownFor({ c, you, vertical }: { c: FrameChoice; you: You; vertical: boolean }) {
  const loadout = useMemo(() => loadoutOf(c, you.nick), [c, you.nick]);
  const tier = c.group === 'tier' ? c.tier : 'Legend';
  return (
    <ShowdownV2
      key={`${c.id}-${c.variant ?? 'a'}-${vertical}`}
      wrapperClassName="h-full"
      design="a"
      variant={vertical ? 'vertical' : 'horizontal'}
      playerUsername={you.nick}
      playerAvatar="avatar-1"
      opponentUsername="ZORVIK_11"
      opponentAvatar="avatar-2"
      matchType="ranked"
      onComplete={noop}
      playerInfo={{ username: you.nick, avatar: 'avatar-1', avatarCustomization: you.look, rankPoints: RP, tier, countryCode: 'AR', recentForm: ['W', 'W', 'L'], pingMs: 62 }}
      opponentInfo={{ username: 'ZORVIK_11', avatar: 'avatar-2', avatarCustomization: OPP_LOOK, rankPoints: 9410, tier: 'GOAT', countryCode: 'GE', recentForm: ['W', 'L', 'W'], pingMs: 71 }}
      playerLoadout={loadout}
      opponentLoadout={{ stadium: 'tbilisi', night: true, stance: 'landing' }}
      gameMode="Quiz Match · Ranked"
    />
  );
}

function ProfileCard({ c, you }: { c: FrameChoice; you: You }) {
  const cloth = clothOf(c);
  return (
    <div className="flex items-center gap-4 rounded-[16px] bg-white/[0.035] p-3">
      <HonourCard frame={refOf(c, you.nick)} frameOverride={cloth ? clothArt(c) : undefined} look={you.look} tierLabel={tierLabel(c.group === 'tier' ? c.tier : 'Legend')} rpLabel={`${RP}RP`} country="AR" className="w-[120px] md:w-[140px]" />
      <div className="min-w-0">
        <p className="truncate text-[22px] font-extrabold uppercase leading-none">{you.nick}</p>
        <p className="mt-1.5 text-[11px] font-semibold text-white/55">Argentina · Atlético Aurora</p>
      </div>
    </div>
  );
}

function Leaderboard({ c, you }: { c: FrameChoice; you: You }) {
  const rows = [
    { rank: 1, nick: OTHERS[0]!.nick, look: OTHERS[0]!.look, choice: choiceById(OTHERS[0]!.frame)!, rp: OTHERS[0]!.rp, me: false },
    { rank: 2, nick: you.nick, look: you.look, choice: c, rp: RP, me: true },
    { rank: 3, nick: OTHERS[1]!.nick, look: OTHERS[1]!.look, choice: choiceById(OTHERS[1]!.frame)!, rp: 2790, me: false },
  ];
  return (
    <ol className="overflow-hidden rounded-[14px] bg-white/[0.035]">
      {rows.map((r) => (
        <li key={r.rank} className={cn('flex items-center gap-3 px-3 py-2', r.me && 'bg-white/[0.07]')} data-leader-row={r.me ? 'you' : r.rank}>
          <span className="w-5 text-center text-[13px] font-extrabold tabular-nums text-white/70">{r.rank}</span>
          <FramedYou c={r.choice} look={r.look} nick={r.nick} width={40} />
          <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{r.nick}</span>
          <span className="text-[12px] font-extrabold tabular-nums text-brand-yellow">{r.rp.toLocaleString('en')} RP</span>
        </li>
      ))}
    </ol>
  );
}

function Seat({ c, you }: { c: FrameChoice; you: You }) {
  const opp = choiceById(OTHERS[0]!.frame)!;
  return (
    <div className="rounded-[14px] bg-[#0B1530] p-2.5">
      <div className="flex items-center gap-2">
        <FramedYou c={c} look={you.look} nick={you.nick} width={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-extrabold uppercase">{you.nick}</p>
          <p className="text-[10px] font-bold uppercase text-white/45">Legend</p>
        </div>
        <div className="text-center">
          <p className="text-[20px] font-extrabold tabular-nums leading-none">3 – 1</p>
          <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">Q 5 / 10</p>
        </div>
        <div className="min-w-0 flex-1 text-right">
          <p className="truncate text-[12px] font-extrabold uppercase">{OTHERS[0]!.nick}</p>
          <p className="text-[10px] font-bold uppercase text-white/45">GOAT</p>
        </div>
        <span className="-scale-x-100"><FramedYou c={opp} look={OPP_LOOK} nick={OTHERS[0]!.nick} width={44} /></span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[62%] rounded-full bg-brand-yellow" /></div>
    </div>
  );
}

function FriendRow({ c, you }: { c: FrameChoice; you: You }) {
  const other = choiceById(OTHERS[1]!.frame)!;
  const rows = [
    { nick: you.nick, look: you.look, choice: c, status: 'Online · in Darts 501', me: true },
    { nick: OTHERS[1]!.nick, look: OTHERS[1]!.look, choice: other, status: 'Last seen 2 h ago', me: false },
  ];
  return (
    <ul className="divide-y divide-white/[0.06] rounded-[14px] bg-white/[0.035]">
      {rows.map((r) => (
        <li key={r.nick} className="flex items-center gap-3 px-3 py-2">
          <FramedYou c={r.choice} look={r.look} nick={r.nick} width={36} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-bold">{r.nick}</span>
            <span className={cn('block truncate text-[11px] font-semibold', r.me ? 'text-[#7BE08F]' : 'text-white/45')}>{r.status}</span>
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-[10.5px] font-bold uppercase">{r.me ? 'Challenge' : 'Add'}</span>
        </li>
      ))}
    </ul>
  );
}

function LockerTiles({ c, you }: { c: FrameChoice; you: You }) {
  const src = sourceOf(c);
  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="flex flex-col items-center gap-1.5 rounded-[14px] bg-white/[0.06] p-2.5" data-locker-tile="owned">
        <FramedYou c={c} look={you.look} nick={you.nick} width={72} />
        <p className="w-full truncate text-center text-[11px] font-bold">{c.name}</p>
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase text-[#0E1B3D]"><Check className="size-3" />Equipped</span>
      </div>
      <div className="flex flex-col items-center gap-1.5 rounded-[14px] bg-white/[0.025] p-2.5" data-locker-tile="locked">
        <span className="relative" style={{ filter: 'grayscale(1)', opacity: 0.5 }}>
          <FramedYou c={c} look={you.look} nick={you.nick} width={72} />
        </span>
        <p className="w-full truncate text-center text-[11px] font-bold text-white/60">{c.name}</p>
        <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/70"><Lock className="size-3 shrink-0" /><span className="truncate">{src.how}</span></span>
      </div>
    </div>
  );
}

/** The unlock card's face: the frame with your figure, fitted to the card. */
function UnlockFace({ c, you }: { c: FrameChoice; you: You }) {
  const cloth = clothOf(c);
  const [w, setW] = useState(0);
  if (cloth && !isB(c)) return <ClothFrameFace award={cloth} you={you} />;
  return (
    <div
      className="flex size-full items-center justify-center"
      ref={(el) => {
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setW(Math.floor(Math.min(e!.contentRect.width, (e!.contentRect.height * 200) / 320))));
        ro.observe(el);
        return () => ro.disconnect();
      }}
    >
      {w > 0 && <FramedYou c={c} look={you.look} nick={you.nick} width={w} />}
    </div>
  );
}

/** A still of the unlock card, face up (the shared moment's card: navy, ringed in the rarity colour). */
function UnlockPreview({ c, you, onPlay }: { c: FrameChoice; you: You; onPlay: () => void }) {
  return (
    <div className="flex items-center gap-4 rounded-[16px] bg-white/[0.035] p-3">
      <div className="relative aspect-[3/4] w-[120px] shrink-0 overflow-hidden rounded-[14px] bg-white/[0.04] ring-2 ring-white/25">
        <div className="absolute inset-[9%]"><UnlockFace c={c} you={you} /></div>
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">New frame</p>
        <p className="text-[15px] font-extrabold uppercase leading-tight">{c.name}</p>
        <button type="button" onClick={onPlay} className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[10.5px] font-bold uppercase text-[#0E1B3D]"><PlayIcon className="size-3" strokeWidth={2.5} />Play</button>
      </div>
    </div>
  );
}
