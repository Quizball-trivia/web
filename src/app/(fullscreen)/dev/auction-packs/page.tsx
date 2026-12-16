'use client';

/**
 * Dev harness for Auction packs: the room's pack grid as the host and as a friend, the buy sheets and the opening.
 * Packs come from the local server (`/auction/friendly-options`); while it sells none yet, every pack but All-Stars is
 * shown at $0.99 with a $4.99 bundle. The opening's cards are invented players. Guarded by NODE_ENV.
 */

import { useMemo, useState } from 'react';
import { useAuctionFriendlyOptions, type AuctionFriendlyOptions } from '@/lib/queries/auctionFriendly.queries';
import { AuctionPacksPanel } from '@/features/auction-packs/AuctionPacksPanel';
import { PackSheet, type SheetTarget } from '@/features/auction-packs/PackSheet';
import { PackOpening, type OpeningPack } from '@/features/auction-packs/PackOpening';
import { bundleWorthIt, packInPlay, packTitle } from '@/features/auction-packs/packs';
import type { Auction2Footballer } from '@/features/auction2/types';
import { useLocale } from '@/contexts/LocaleContext';

const INVENTED: Auction2Footballer[] = [
  { id: 'i1', name: 'Tavo Brennick', positionGroup: 'FWD', position: 'ST', imageUrl: null, currentClub: null, nationality: null, league: null, version: 'prime', rating: 91 },
  { id: 'i2', name: 'Oskar Velamund', positionGroup: 'MID', position: 'CAM', imageUrl: null, currentClub: null, nationality: null, league: null, version: 'today', rating: 87 },
  { id: 'i3', name: 'Ruel Ashdown', positionGroup: 'DEF', position: 'CB', imageUrl: null, currentClub: null, nationality: null, league: null, version: 'today', rating: 84 },
  { id: 'i4', name: 'Iker Moravell', positionGroup: 'MID', position: 'CM', imageUrl: null, currentClub: null, nationality: null, league: null, version: 'prime', rating: 82 },
  { id: 'i5', name: 'Benno Strake', positionGroup: 'GK', position: 'GK', imageUrl: null, currentClub: null, nationality: null, league: null, version: 'today', rating: 79 },
];

/** The server's packs, with prices filled in while the server sells none. */
function withDemoPrices(catalog: AuctionFriendlyOptions | undefined): AuctionFriendlyOptions | null {
  if (!catalog || catalog.packs.length === 0) return null;
  if (catalog.packs.some((pack) => pack.paid)) return catalog;
  const packs = catalog.packs.map((pack) => pack.slug === 'all-stars' ? pack : { ...pack, paid: true, priceCents: 99, productSlug: `auction_pack_${pack.slug}` });
  return { ...catalog, packs, bundle: { productSlug: 'auction_pack_all', priceCents: 499, packs: packs.filter((p) => p.paid).map((p) => p.slug) } };
}

export default function AuctionPacksDevPage() {
  const { locale } = useLocale();
  const options = useAuctionFriendlyOptions(true);
  const catalog = useMemo(() => withDemoPrices(options.data), [options.data]);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [chosen, setChosen] = useState<string | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetTarget | null>(null);
  const [opening, setOpening] = useState<OpeningPack[] | null>(null);
  const [members, setMembers] = useState(3);

  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  if (!catalog) {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white/70">{options.isLoading ? 'Loading packs…' : 'No packs from the local server (is the backend running with Auction 2.0 on?)'}</div>;
  }

  const playing = packInPlay(catalog.packs, chosen, unlocked, members)?.slug ?? null;
  const bundle = bundleWorthIt(catalog.packs, catalog.bundle, unlocked);
  const buy = (productSlug: string) => {
    const slugs = productSlug === catalog.bundle?.productSlug
      ? catalog.bundle.packs.filter((slug) => !unlocked.has(slug))
      : catalog.packs.filter((pack) => pack.productSlug === productSlug).map((pack) => pack.slug);
    setSheet(null);
    setUnlocked((prev) => new Set([...prev, ...slugs]));
    setOpening(slugs.map((slug) => { const pack = catalog.packs.find((p) => p.slug === slug)!; return { slug, title: packTitle(pack, locale), faces: pack.cover }; }));
  };
  const panel = (isHost: boolean) => (
    <AuctionPacksPanel
      packs={catalog.packs}
      bundle={bundle}
      playing={playing}
      unlocked={unlocked}
      isHost={isHost}
      memberCount={members}
      asked={isHost ? null : asked}
      onSelect={setChosen}
      onOpenPack={(slug) => setSheet({ kind: 'pack', slug })}
      onOpenBundle={() => setSheet({ kind: 'bundle' })}
      onAsk={setAsked}
    />
  );

  return (
    <div className="min-h-dvh bg-surface-darkest px-4 py-6 font-poppins text-white">
      <div className="mx-auto mb-5 flex max-w-6xl flex-wrap items-center gap-2 text-sm">
        <b className="mr-auto text-lg">Auction packs (dev)</b>
        <label className="flex items-center gap-2">People in room
          <select value={members} onChange={(e) => setMembers(Number(e.target.value))} className="rounded bg-white/10 px-2 py-1">
            {[2, 3, 4, 5, 6, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <button type="button" className="rounded bg-white/10 px-3 py-1.5" onClick={() => { const pack = catalog.packs.find((p) => p.slug === 'premier-league'); setOpening([{ slug: 'premier-league', title: 'Premier League', faces: pack?.cover }]); }}>Open a pack</button>
        <button type="button" className="rounded bg-white/10 px-3 py-1.5" onClick={() => setOpening(catalog.packs.filter((p) => p.paid).map((p) => ({ slug: p.slug, title: packTitle(p, locale), faces: p.cover })))}>Open the bundle</button>
        <button type="button" className="rounded bg-white/10 px-3 py-1.5" onClick={() => { setUnlocked(new Set()); setChosen(null); setAsked(null); }}>Reset</button>
      </div>
      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
        <div className="rounded-[28px] border border-white/10 bg-surface-page-alt p-4"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-white/50">Host</p>{panel(true)}</div>
        <div className="rounded-[28px] border border-white/10 bg-surface-page-alt p-4"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-white/50">Friend</p>{panel(false)}</div>
      </div>
      <PackSheet target={sheet} packs={catalog.packs} bundle={bundle} unlocked={unlocked} busy={false} onBuy={buy} onClose={() => setSheet(null)} />
      <PackOpening
        packs={opening}
        cards={INVENTED}
        onPlay={() => { if (opening?.[0]) setChosen(opening[0].slug); setOpening(null); }}
        onClose={() => setOpening(null)}
      />
    </div>
  );
}
