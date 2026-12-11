import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import en from '@/messages/en.json';
import { resolveBattle, type Possession } from '../zoneMatch.rules';
import { buildScript, celebrationClip } from '../zoneMatch3d.director';
import { DEFAULT_CELEBRATIONS } from '@/features/locker-games/shuffle';
import { NO_CARDS } from '../zoneMatch3d.fx';
import { CELEBRATION_LIST } from '../zoneMatch.celebrations';
import { BALL_STYLES, setBallStyle } from '../zoneMatch.ballSkin';
import { bag } from '@/features/play-redesign/helplines/helplineBag';
import { BALL_ITEMS, BUNDLES, CELEBRATION_ITEMS, TIFO_ITEMS, bundlePrice, itemPrice, locker, ownsIn } from '@/features/play-redesign/helplines/locker';
import { MATCHDAY_MIX, TIFOS, tifoScene } from '../zoneMatch.tifos';
import { catalogueOffers, catalogueOffersBundle } from '@/features/play-redesign/helplines/quizMatchItems';
import type { ZoneCatalogue } from '../api/zoneItems';
import { SCENES } from '@/features/stadium/crowd/scenes';

/** The scorer's clip once the celebration is under way (well after the strike). */
const clipAt = (script: ReturnType<typeof buildScript>, side: 'player' | 'opponent', t = 6) => {
  const frame = script.actor(side, t);
  return frame.kind === 'move' ? frame.clip : null;
};

describe('goal celebrations', () => {
  const shot: Possession = { attacker: 'player', zone: 'opponent' };

  it("plays the scorer's own celebration when they have one", () => {
    const script = buildScript(shot, resolveBattle(shot, 'player'), 3, NO_CARDS, { player: 'samba' });
    expect(clipAt(script, 'player')).toBe('celebrate_samba');
  });

  it('plays the free classic jump when equipped', () => {
    expect(celebrationClip(0, 'player', { player: 'classic' })).toBe('celebrate_classic');
  });

  it("takes turns through the free default set for a side without a bought one (owner 12-08)", () => {
    const defaults = DEFAULT_CELEBRATIONS.map((id) => `celebrate_${id}`);
    const theirs: Possession = { attacker: 'opponent', zone: 'opponent' };
    for (const seed of [0, 1, 7]) {
      const script = buildScript(theirs, resolveBattle(theirs, 'opponent'), seed, NO_CARDS, { player: 'samba' });
      expect(clipAt(script, 'opponent')).toBe(defaults[seed % defaults.length]);
    }
    expect(celebrationClip(4, 'player')).toBe(defaults[4 % defaults.length]);
    expect(celebrationClip(4, 'player', { player: 'no-such-move' })).toBe(defaults[4 % defaults.length]);
    // The free classic stands for the whole default set: goals take turns through it.
    expect(celebrationClip(1, 'player', { player: 'classic' })).toBe(defaults[1]);
  });

  it('never plays a sold celebration for free', () => {
    const sold = new Set(CELEBRATION_ITEMS.filter((i) => i.rarity !== 'free').map((i) => `celebrate_${i.id}`));
    for (let seed = 0; seed < 30; seed += 1) expect(sold.has(celebrationClip(seed, 'opponent'))).toBe(false);
  });

  it('the stolen goal celebrates the tackler', () => {
    const own: Possession = { attacker: 'opponent', zone: 'own' };
    const outcome = resolveBattle(own, 'player', { cleanSteal: true });
    expect(outcome.kind === 'goal' && outcome.stolen).toBe(true);
    const script = buildScript(own, outcome, 2, NO_CARDS, { player: 'dab' });
    expect(clipAt(script, 'player', 8)).toBe('celebrate_dab');
  });
});

describe('cosmetics catalogue', () => {
  it('sells only real celebrations and ball designs, no taunts, one free default each', () => {
    const celebrations = new Set([...CELEBRATION_LIST.map((c) => c.id), 'classic']);
    for (const item of CELEBRATION_ITEMS) expect(celebrations.has(item.id)).toBe(true);
    expect(CELEBRATION_ITEMS.map((i) => i.id)).not.toContain('shush');
    expect(CELEBRATION_ITEMS.map((i) => i.id)).not.toContain('folded');
    const designs = new Set(BALL_STYLES.map((b) => b.id));
    for (const item of BALL_ITEMS) expect(designs.has(item.id)).toBe(true);
    expect(CELEBRATION_ITEMS.filter((i) => i.rarity === 'free').map((i) => i.id)).toEqual(['classic']);
    expect(BALL_ITEMS.filter((i) => i.rarity === 'free').map((i) => i.id)).toEqual(['classic']);
    expect(new Set(BALL_ITEMS.map((i) => i.id)).size).toBe(BALL_ITEMS.length);
    for (const bundle of BUNDLES) for (const id of bundle.items) expect(bundle.kind === 'ball' ? BALL_ITEMS.some((i) => i.id === id) : CELEBRATION_ITEMS.some((i) => i.id === id)).toBe(true);
  });

  it('has 2D art and a shop line for every ball and bundle', () => {
    for (const b of BALL_STYLES) expect(existsSync(join(process.cwd(), 'public/assets/balls/toon', `${b.id}.webp`))).toBe(true);
    const ballLines = en.cosmetics.ball as Record<string, string>;
    const bundleLines = en.cosmetics.bundle as Record<string, string>;
    for (const item of BALL_ITEMS) expect(ballLines[item.id]).toBeTruthy();
    for (const bundle of BUNDLES) expect(bundleLines[bundle.id]).toBeTruthy();
  });

  it('names no makers or trade names', () => {
    const banned =
      /adidas|nike|puma|slazenger|telstar|durlast|tango|azteca|etrusco|unico|questra|tricolore|fevernova|teamgeist|jabulani|bulani|brazuca|\brio\b|mechta|rihla|hilm|trionda|tiento|t-model|federale|allen|duplo|superball|swiss|top ?star|crack|challenge|4-star|world ?cup|mundial|uefa|fifa|champions|starball|siu/i;
    for (const item of [...CELEBRATION_ITEMS, ...BALL_ITEMS, ...BUNDLES]) expect(item.name).not.toMatch(banned);
  });
});

describe('shop offers (server catalogue)', () => {
  const entry = (slug: string, price: number) => ({ slug, price });
  const catalogue = (ready: boolean): ZoneCatalogue => ({
    helpline: {},
    pack: {},
    cosmetic: { 'ball:leather': entry('zm_ball_leather', 5000), 'ball:zigzag54': entry('zm_ball_zigzag54', 5000), 'ball:amber66': entry('zm_ball_amber66', 5000) },
    bundle: { vintageClassics: entry('zm_bundle_vintage_classics', 12375) },
    ready,
  });

  it('shows every item while the catalogue loads, then hides off-sale items you do not own', () => {
    expect(catalogueOffers(catalogue(false), 'ball', 'white74', false)).toBe(true);
    expect(catalogueOffers(catalogue(true), 'ball', 'zigzag54', false)).toBe(true);
    expect(catalogueOffers(catalogue(true), 'ball', 'white74', false)).toBe(false);
    expect(catalogueOffers(catalogue(true), 'ball', 'white74', true)).toBe(true);
  });

  it('hides a bundle once loaded if it or any item in it is off sale', () => {
    const vintage = BUNDLES.find((b) => b.id === 'vintageClassics')!;
    expect(catalogueOffersBundle(catalogue(false), vintage)).toBe(true);
    expect(catalogueOffersBundle(catalogue(true), vintage)).toBe(false);
    const all = catalogue(true);
    all.cosmetic['ball:white74'] = entry('zm_ball_white74', 1500);
    expect(catalogueOffersBundle(all, vintage)).toBe(true);
    delete all.bundle.vintageClassics;
    expect(catalogueOffersBundle(all, vintage)).toBe(false);
  });
});

describe('locker (prototype)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    bag.reset();
    locker.reset();
  });

  it('buys with the bag coins, then equips; the ball goes to the ball store', () => {
    const winter = BALL_ITEMS.find((i) => i.id === 'winter')!;
    expect(locker.equip('ball', 'winter')).toBe(false);
    expect(locker.buy('ball', 'winter')).toBe(true);
    expect(JSON.parse(window.localStorage.getItem('qb.proto.helplineBag.v2')!).coins).toBe(5000 - itemPrice(winter));
    expect(locker.buy('ball', 'winter')).toBe(false);
    expect(locker.equip('ball', 'winter')).toBe(true);
    expect(window.localStorage.getItem('zm-ball-style')).toBe('winter');
    setBallStyle('classic');
  });

  it("won't buy what the coins don't cover", () => {
    expect(locker.buy('ball', 'goldfinal06')).toBe(false);
  });

  it('prices a bundle by what you still miss, at the discount', () => {
    const bundle = BUNDLES.find((b) => b.kind === 'celebration')!;
    const full = bundlePrice({ balls: [], celebrations: [], celebration: 'classic', tifos: [], tifo: MATCHDAY_MIX }, bundle);
    expect(full.missing).toBe(bundle.items.length);
    expect(full.price).toBeLessThan(full.worth);
    const partly = bundlePrice({ balls: [], celebrations: [bundle.items[0]], celebration: 'classic', tifos: [], tifo: MATCHDAY_MIX }, bundle);
    expect(partly.price).toBeLessThan(full.price);
    expect(locker.buyBundle(bundle)).toBe(true);
    const after = JSON.parse(window.localStorage.getItem('qb.proto.locker.v1')!);
    for (const id of bundle.items) expect(ownsIn(after, 'celebration', id)).toBe(true);
    expect(locker.buyBundle(bundle)).toBe(false);
  });
});

describe('tifos', () => {
  beforeEach(() => {
    window.localStorage.clear();
    bag.reset();
    locker.reset();
  });

  it('sells existing crowd scenes under neutral names, Matchday Mix free', () => {
    expect(TIFO_ITEMS.filter((i) => i.rarity === 'free').map((i) => i.id)).toEqual([MATCHDAY_MIX]);
    for (const t of TIFOS) {
      if (t.scene) expect(SCENES.some((s) => s.id === t.scene)).toBe(true);
      expect(t.name).not.toMatch(/milan|copenhagen|galatasaray|gala|psg|celtic|lens|dortmund|barca|barcelona|brondby|liverpool|ynwa/i);
    }
    expect(new Set(TIFOS.map((t) => t.id)).size).toBe(TIFOS.length);
  });

  it('plays team tifos in your colours, the others as they are', () => {
    expect(tifoScene('hoops', ['#123456', '#FFFFFF'])!.palette).toEqual(['#123456', '#FFFFFF']);
    expect(tifoScene('devil-reveal', ['#123456', '#FFFFFF'])!.id).toBe('milan-devil');
    expect(tifoScene(MATCHDAY_MIX)).toBeNull();
  });

  it('buys and equips a tifo; Matchday Mix is equipped by default', () => {
    expect(JSON.parse(window.localStorage.getItem('qb.proto.locker.v1') ?? '{}').tifo ?? MATCHDAY_MIX).toBe(MATCHDAY_MIX);
    expect(locker.equip('tifo', 'hoops')).toBe(false);
    expect(locker.buy('tifo', 'hoops')).toBe(true);
    expect(locker.equip('tifo', 'hoops')).toBe(true);
    const saved = JSON.parse(window.localStorage.getItem('qb.proto.locker.v1')!);
    expect(saved.tifo).toBe('hoops');
    expect(ownsIn(saved, 'tifo', 'hoops')).toBe(true);
    expect(ownsIn(saved, 'tifo', 'devil-reveal')).toBe(false);
  });
});
