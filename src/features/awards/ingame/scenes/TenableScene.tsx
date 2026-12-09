'use client';

import { FIXTURE_LIST, slotsWith } from '@/features/playground/fixtures/tenable';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { Lives, TenableTower } from '@/features/tenable/TenableTower';
import { SeatCard, TopBar } from '@/features/wordgames/ui';
import { cn } from '@/lib/utils';
import { KEVO, YOU_FALLBACK } from '../fixtures';
import { GOLD, GoatStamp, Reveal } from '../honours';
import { Phone } from '../shared';

const NOOP = () => {};
const SLOTS = slotsWith({ 1: 0, 2: 1, 4: 1, 7: 0, 9: 1 });

export function TenableScene({ on }: { on: boolean }) {
  const { look } = useMyLoadout(YOU_FALLBACK);
  return (
    <Phone height={700} className="bg-surface-page-alt">
      <div className="flex h-full flex-col px-4 pt-3">
        <TopBar wrap brand={['Football', 'Tenable']} exitLabel="Leave" onExit={NOOP} right={<span className="shrink-0 text-[11px] font-black uppercase tracking-wide text-white/55">List 1/3</span>} />
        <div className="mt-3 flex gap-2">
          <SeatCard name="You" avatar={look} tone="you" active={false} score={8} marks={<Lives lives={2} max={2} label="2 lives" small />} />
          <div className="relative flex min-w-0 flex-1">
            <SeatCard name={KEVO.name} avatar={KEVO.look} tone="rival" active score={15} marks={<Lives lives={1} max={2} label="1 life" small />} />
            <Reveal on={on} className="absolute -bottom-5 right-2 z-10">
              <GoatStamp game="Tenable" size="sm" />
            </Reveal>
          </div>
        </div>
        {/* The Golden Board: when a GOAT sits at the table the tower is set in their gold; slots keep the seat colours. */}
        <div className={cn('relative mt-6 rounded-[28px] p-1 transition-colors', on ? '' : 'p-0')} style={on ? { background: GOLD.base } : undefined} data-tenable-board={on ? 'golden' : 'plain'}>
          <div className={cn(on && 'rounded-[24px] bg-surface-page-alt')}>
            <TenableTower list={{ ...FIXTURE_LIST, note: null }} slots={SLOTS} mySeat={0} fresh={null} finder={(seat) => (seat === 1 ? KEVO.look : null)} hiddenLabel="Hidden list" asOfLabel={(d) => `As of ${d}`} dense />
          </div>
          <Reveal on={on} className="absolute -top-3 left-1/2 -translate-x-1/2">
            <span className="whitespace-nowrap rounded-full border-2 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.14em]" style={{ background: '#14213D', borderColor: GOLD.base, color: GOLD.base }}>
              Golden Board · {KEVO.name}
            </span>
          </Reveal>
        </div>
        <p className="mt-3 text-sm font-black uppercase" style={{ fontFamily: "'Poppins', sans-serif" }}>{KEVO.name}&rsquo;s turn</p>
      </div>
    </Phone>
  );
}
