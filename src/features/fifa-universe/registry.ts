// FIFA / FC Universe — the collection of card-database prototypes on /demos.
// Hub copy is bilingual; in-game copy is English-only for now (prototypes).
import type { DemoModeCard } from '@/features/demos/demoModes';

type Text = { en: string; ka: string; es?: string; tr?: string };

export interface FifaModeMeta extends DemoModeCard {
  duration: Text;
  format: Text;
  /** Player shown on the hub card art (name as in the dataset). */
  artPlayer: string;
  /** Edition of the art card. */
  artEdition: string;
}

const SOLO: Text = { en: 'Single-player', ka: 'სოლო', es: 'Un jugador', tr: 'Tek oyunculu' };
const RIVAL: Text = { en: '1v1 vs rival', ka: '1v1 მეტოქესთან', es: '1 contra 1 contra rival', tr: '1v1 rakibe karşı' };
const SHORT: Text = { en: '1–2 min', ka: '1–2 წთ', es: '1–2 min', tr: '1–2 dk' };
const MEDIUM: Text = { en: '2–3 min', ka: '2–3 წთ', es: '2–3 min', tr: '2–3 dk' };
const LONG: Text = { en: '3–5 min', ka: '3–5 წთ', es: '3–5 min', tr: '3–5 dk' };
const ENDLESS: Text = { en: 'Endless', ka: 'უსასრულო', es: 'Sin fin', tr: 'Sonsuz' };

export const FIFA_MODES: FifaModeMeta[] = [
  {
    slug: 'fifa-higher-lower',
    title: 'Higher or Lower',
    description: 'Will the next season\'s rating be higher, the same or lower? One miss ends the run.',
    group: 'featured', duration: ENDLESS, format: SOLO, artPlayer: 'Lionel Messi', artEdition: 'FIFA18',
  },
  {
    slug: 'fifa-stat-battle',
    title: 'Stat Battle',
    description: 'A hand of five cards, five categories — play the right card at the right time. Best of 5.',
    group: 'featured', duration: MEDIUM, format: RIVAL, artPlayer: 'Cristiano Ronaldo', artEdition: 'FIFA17',
  },
  {
    slug: 'fifa-card-detective',
    title: 'Card Detective',
    description: 'Everything hidden, 100 clue coins — identify the card using the least information.',
    group: 'featured', duration: MEDIUM, format: SOLO, artPlayer: 'Mohamed Salah', artEdition: 'FIFA21',
    // Plays the daily-challenge build (deal reel + on-card clues) with a demo session.
    dailyType: 'cardDetective',
  },
  {
    slug: 'fifa-evolution',
    title: 'FIFA Evolution',
    description: 'A career slides in card by card with its OVR curve, faces hidden — recognise the shape and buzz.',
    group: 'featured', duration: MEDIUM, format: SOLO, artPlayer: 'Kevin De Bruyne', artEdition: 'FIFA20',
  },
  {
    slug: 'fifa-card-order',
    title: 'Cards in Order',
    description: 'Four cards from one career — tap them into chronological, rating or pace order.',
    group: 'featured', duration: SHORT, format: SOLO, artPlayer: 'Gareth Bale', artEdition: 'FIFA17',
  },
  {
    slug: 'fifa-fake-stat',
    title: 'One Stat Is Fake',
    description: 'A fully revealed card with one doctored attribute — ±10, then ±5, then ±2.',
    group: 'featured', duration: SHORT, format: SOLO, artPlayer: 'Neymar Jr', artEdition: 'FIFA18',
  },
  {
    slug: 'fifa-guess-year',
    title: 'Guess the FIFA Year',
    description: 'Pure nostalgia — club, rating and stats shown, edition hidden. Which FIFA?',
    group: 'featured', duration: SHORT, format: SOLO, artPlayer: 'Eden Hazard', artEdition: 'FIFA15',
  },
  {
    slug: 'fifa-wonderkid',
    title: 'Wonderkid',
    description: 'A modest early card and the rating it grew into — Career Mode nostalgia.',
    group: 'featured', duration: SHORT, format: SOLO, artPlayer: 'Kylian Mbappé', artEdition: 'FIFA18',
  },
  {
    slug: 'fifa-whos-missing',
    title: "Who's Missing?",
    description: 'A club\'s strongest seven from one FIFA, two of them blanked — name them in 30s.',
    group: 'featured', duration: SHORT, format: SOLO, artPlayer: 'Sergio Ramos', artEdition: 'FIFA16',
  },
  {
    slug: 'fifa-best-xi',
    title: 'Build the Best XI',
    description: 'Three choices per position and a 100-coin budget — stars cost more. Beat the rival\'s XI.',
    group: 'featured', duration: MEDIUM, format: RIVAL, artPlayer: 'Robert Lewandowski', artEdition: 'FIFA20',
  },
  {
    slug: 'fifa-draft-battle',
    title: 'Draft Battle',
    description: 'Answer fast for premium picks, draft an XI, then out-think the rival with tactics.',
    group: 'featured', duration: LONG, format: RIVAL, artPlayer: 'Erling Haaland', artEdition: 'FC24',
  },
  {
    slug: 'fifa-survival',
    title: 'FIFA Survival',
    description: 'Three lives, every round type, rising difficulty — the daily retention meta-mode.',
    group: 'featured', duration: ENDLESS, format: SOLO, artPlayer: 'Virgil van Dijk', artEdition: 'FIFA20',
  },
  {
    slug: 'fifa-gauntlet',
    title: 'FIFA Gauntlet',
    description: 'Mario Party × FIFA knowledge — seven random mini-games against a rival.',
    group: 'featured', duration: LONG, format: RIVAL, artPlayer: 'Zlatan Ibrahimović', artEdition: 'FIFA15',
  },
];

export const FIFA_MODE_BY_SLUG = new Map(FIFA_MODES.map((m) => [m.slug, m]));
export const isFifaSlug = (slug: string) => slug.startsWith('fifa-');
